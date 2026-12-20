import { createActions } from "./site-actions.js";
import { formatIDR } from "./data.js";
import { loadNetwork, Runtime } from "./runtime/agentic-runtime.js";

const actions = createActions();
const $ = (id) => document.getElementById(id);

function renderMenu() {
  $("menu").innerHTML = actions.get_menu({}).items.map((m) => `
    <article class="card">
      <h3>${m.name} ${"🌶".repeat(m.spicy)}</h3>
      <p>${m.description}</p>
      <p><strong>${formatIDR(m.price)}</strong> · ${m.stock > 0 ? `stok ${m.stock}` : "<em>habis</em>"}</p>
      <button data-add="${m.id}" ${m.stock === 0 ? "disabled" : ""}>+ Keranjang</button>
    </article>`).join("");
  document.querySelectorAll("[data-add]").forEach((b) => b.onclick = () => { actions.add_to_cart({ item: b.dataset.add, qty: 1 }); renderCart(); });
}
function renderCart() {
  const r = actions.get_cart();
  $("cart").innerHTML = r.cart.length
    ? r.cart.map((l) => `<div>${l.qty} × ${l.name} = ${formatIDR(l.subtotal)}</div>`).join("") + `<strong>Total: ${r.totalFormatted}</strong>`
    : "Keranjang kosong.";
}
function bubble(text, who) {
  const div = document.createElement("div");
  div.className = `bubble ${who}`; div.textContent = text;
  $("chat").appendChild(div); div.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function confirmIrreversible({ review, args }) {
  return new Promise((resolve) => {
    $("confirm-details").textContent =
      review.cart.map((l) => `${l.qty} × ${l.name} = ${formatIDR(l.subtotal)}`).join("\n") +
      `\nTotal: ${review.totalFormatted}\nNama: ${args.customerName || "-"}\nAmbil: ${review.pickupTime}`;
    const dlg = $("confirm-dialog"); dlg.showModal();
    $("confirm-yes").onclick = () => { dlg.close(); resolve(true); };
    $("confirm-no").onclick = () => { dlg.close(); resolve(false); };
  });
}

const settings = () => ({
  baseUrl: sessionStorage.getItem("wa-base") || $("set-base").value,
  model: sessionStorage.getItem("wa-model") || $("set-model").value,
  apiKey: sessionStorage.getItem("wa-key") || "",
});
$("set-save").onclick = () => {
  sessionStorage.setItem("wa-base", $("set-base").value);
  sessionStorage.setItem("wa-model", $("set-model").value);
  sessionStorage.setItem("wa-key", $("set-key").value.trim());
  bubble("Settings saved for this tab. Ask me anything.", "agent");
};
$("set-clear").onclick = () => { sessionStorage.removeItem("wa-key"); $("set-key").value = ""; };

let runtime = null;
try {
  const { network, front, entry } = await loadNetwork(".");
  runtime = new Runtime({ actions, network, front, confirmIrreversible });
  $("samples").innerHTML = entry.sample_queries.map((q) => `<button class="chip">${q}</button>`).join("");
  document.querySelectorAll(".chip").forEach((c) => c.onclick = () => { $("chat-input").value = c.textContent; $("chat-form").requestSubmit(); });
  bubble("Halo! Saya asisten Warung Bu Sari. Tanya menu, stok, jam buka, atau pesan demo. / Ask me about the menu, stock, hours, or place a demo order.", "agent");
} catch (e) {
  bubble("Assistant failed to load (" + e.message + "). The menu and cart above still work.", "agent");
}
$("chat-form").onsubmit = async (ev) => {
  ev.preventDefault();
  const text = $("chat-input").value.trim(); if (!text || !runtime) return;
  $("chat-input").value = ""; bubble(text, "user");
  try { bubble(await runtime.chat(text, settings()), "agent"); }
  catch (e) { bubble("Error: " + e.message, "agent"); }
  renderCart();
};
renderMenu(); renderCart();
