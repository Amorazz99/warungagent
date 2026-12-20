// WarungAgent browser runtime (original implementation for this entry).
// Loads agent-manifest.json + the published .network.json, runs the front agent
// in the visitor's browser, offers site actions as website_* tools, and calls
// the visitor's own LLM router (BYOK). Without a key it falls back to a small
// grounded intent parser so the site still answers from its own data.
import { ACTION_CATALOG } from "../site-actions.js";
import { formatIDR } from "../data.js";

const MAX_STEPS = 12;

export async function loadNetwork(base = ".") {
  const manifest = await (await fetch(`${base}/agent-manifest.json`)).json();
  const entry = manifest.networks[0];
  const network = await (await fetch(new URL(entry.hocon, new URL(base + "/", location.href)))).json();
  const front = network.tools.find((t) => t.name === entry.front_man);
  if (!front) throw new Error("Front agent not found in network definition");
  return { manifest, entry, network, front };
}

export class Runtime {
  constructor({ actions, network, front, confirmIrreversible, onEvent = () => {} }) {
    this.actions = actions; this.network = network; this.front = front;
    this.confirmIrreversible = confirmIrreversible; this.onEvent = onEvent;
    this.history = [];
  }
  toolSchemas() {
    const allowed = new Set(this.front.tools.filter((t) => t.startsWith("website_")).map((t) => t.slice(8)));
    // Specialist tools are reachable through delegation in the full runtime;
    // the front agent here also gets order placement via order_desk's catalog entry.
    allowed.add("place_demo_order");
    return ACTION_CATALOG.filter((a) => allowed.has(a.name)).map((a) => ({
      type: "function",
      function: { name: `website_${a.name}`, description: a.description, parameters: a.parameters },
    }));
  }
  async dispatch(name, args) {
    const actionName = name.replace(/^website_/, "");
    const meta = ACTION_CATALOG.find((a) => a.name === actionName);
    if (!meta || !this.actions[actionName]) return { ok: false, reason: `Unknown tool ${name}` };
    if (meta.effect === "irreversible") {
      const check = this.actions.check_demo_order({ pickupTime: args.pickupTime });
      if (!check.ok) return check;
      const approved = await this.confirmIrreversible({ action: actionName, args, review: check });
      if (!approved) return { ok: false, reason: "Visitor declined the confirmation dialog. Nothing was ordered." };
      args = { ...args, expectedCartVersion: check.cartVersion };
    }
    this.onEvent({ type: "tool", name, args });
    return this.actions[actionName](args || {});
  }
  async chatWithLLM(message, { baseUrl, model, apiKey }) {
    const system = this.front.instructions;
    const messages = [{ role: "system", content: system }, ...this.history, { role: "user", content: message }];
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages, tools: this.toolSchemas(), temperature: 0.2 }),
      });
      if (!res.ok) throw new Error(`LLM router error ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const data = await res.json();
      const msg = data.choices?.[0]?.message;
      if (!msg) throw new Error("Empty LLM response");
      messages.push(msg);
      if (!msg.tool_calls?.length) {
        this.history.push({ role: "user", content: message }, { role: "assistant", content: msg.content || "" });
        return msg.content || "";
      }
      for (const call of msg.tool_calls) {
        let args = {}; try { args = JSON.parse(call.function.arguments || "{}"); } catch { /* keep {} */ }
        const result = await this.dispatch(call.function.name, args);
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
      }
    }
    return "Maaf, langkahnya terlalu banyak. Coba pertanyaan yang lebih sederhana. / Too many steps, please simplify.";
  }
  // Grounded offline fallback (no key): answers only from site actions.
  async chatOffline(message) {
    const s = message.toLowerCase();
    const a = this.actions;
    const list = (items) => items.map((m) => `- ${m.name} — ${formatIDR(m.price)}${m.stock > 0 ? ` (stok ${m.stock})` : " (habis)"}`).join("\n");
    if (/(pedas|spicy)/.test(s)) { const r = a.get_menu({ spicyOnly: true }); return "Yang pedas:\n" + list(r.items); }
    if (/(menu|makanan|drink|minuman|apa saja|what.*have)/.test(s)) { const r = a.get_menu({}); return "Menu Warung Bu Sari:\n" + list(r.items); }
    if (/(buka|jam|open|hour)/.test(s)) { const r = a.get_opening_hours(); return `Jam buka (${r.openingHours.timezone}):\n` + Object.entries(r.openingHours).filter(([k]) => k !== "timezone").map(([k, v]) => `- ${k}: ${v}`).join("\n"); }
    if (/(antar|deliver|kartu|card|bayar|pay|reservasi|book)/.test(s))
      return "Maaf, situs demo ini tidak bisa antar, menerima pembayaran, atau reservasi. Pesanan demo untuk diambil sendiri bisa lewat chat ini. / This demo site cannot deliver, take payment, or reserve tables.";
    const orderMatch = s.match(/(?:pesan|order|beli|add|tambah)\s+(?:(\d+)\s+)?(.+)/);
    if (orderMatch) {
      const qty = orderMatch[1] ? parseInt(orderMatch[1]) : 1;
      const rest = orderMatch[2].replace(/,?\s*(ambil|pickup|nama saya|my name).*/i, "").trim();
      const r = a.add_to_cart({ item: rest, qty });
      if (!r.ok) return r.reason;
      return `Ditambahkan: ${qty} x ${r.added.name}. Total keranjang ${r.totalFormatted}. Ketik "checkout nama <nama>" untuk pesanan demo.`;
    }
    if (/(keranjang|cart|total)/.test(s)) { const r = a.get_cart(); return r.cart.length ? r.cart.map((l) => `- ${l.qty} x ${l.name} = ${formatIDR(l.subtotal)}`).join("\n") + `\nTotal: ${r.totalFormatted}` : "Keranjang kosong."; }
    const checkout = s.match(/checkout\s+nama\s+(.+)/) || s.match(/checkout\s+(.+)/);
    if (checkout) {
      const r = await this.dispatch("website_place_demo_order", { customerName: checkout[1].trim() });
      return r.ok ? `Pesanan demo ${r.orderId} untuk ${r.customerName}, total ${r.totalFormatted}. ${r.note}` : r.reason;
    }
    const stockQ = a.check_stock({ item: s.replace(/^(apakah|is|ada|stok|harga|berapa)\s+/g, "").replace(/\?$/, "").trim() });
    if (stockQ.ok) return `${stockQ.name}: ${stockQ.priceFormatted}, stok ${stockQ.stock}${stockQ.available ? "" : " (habis)"}.`;
    return "Saya bisa bantu soal menu, stok, jam buka, dan pesanan demo. Contoh: \"Yang pedas apa saja?\" atau \"Pesan 2 nasi bungkus ayam\". Untuk jawaban AI penuh, isi kunci LLM Anda di ⚙ AI model settings.";
  }
  async chat(message, settings) {
    if (settings?.apiKey) return this.chatWithLLM(message, settings);
    return this.chatOffline(message);
  }
}
