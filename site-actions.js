// Site actions: the warung's own operations, exposed to agents as website_* tools.
// Pure and testable: page buttons and the agent runtime call the same methods.
// Every action returns {ok:true,...} or {ok:false, reason} and never throws for bad input.
import { WARUNG, formatIDR } from "./data.js";

export function createActions(warung = WARUNG) {
  const cart = new Map(); // id -> qty
  let cartVersion = 0;
  const byId = (id) => warung.menu.find((m) => m.id === id);
  const findItem = (q) => {
    if (!q) return null;
    const s = String(q).toLowerCase();
    return byId(s) || warung.menu.find((m) => m.name.toLowerCase().includes(s) || s.includes(m.name.toLowerCase())) || null;
  };
  const cartLines = () => [...cart.entries()].map(([id, qty]) => {
    const m = byId(id); return { id, name: m.name, qty, unitPrice: m.price, subtotal: m.price * qty };
  });
  const cartTotal = () => cartLines().reduce((a, l) => a + l.subtotal, 0);

  const actions = {
    get_menu({ category, spicyOnly, availableOnly } = {}) {
      let items = warung.menu;
      if (category) items = items.filter((m) => m.category === category);
      if (spicyOnly) items = items.filter((m) => m.spicy >= 2);
      if (availableOnly) items = items.filter((m) => m.stock > 0);
      return { ok: true, warung: warung.name, currency: warung.currency,
        items: items.map((m) => ({ ...m, priceFormatted: formatIDR(m.price), available: m.stock > 0 })) };
    },
    check_stock({ item } = {}) {
      const m = findItem(item);
      if (!m) return { ok: false, reason: `Item not found: ${item}. Ask get_menu for the list.` };
      return { ok: true, id: m.id, name: m.name, stock: m.stock, available: m.stock > 0, price: m.price, priceFormatted: formatIDR(m.price) };
    },
    get_opening_hours() {
      return { ok: true, warung: warung.name, location: warung.location, openingHours: warung.openingHours };
    },
    add_to_cart({ item, qty = 1 } = {}) {
      const m = findItem(item);
      if (!m) return { ok: false, reason: `Item not found: ${item}.` };
      qty = Math.floor(Number(qty));
      if (!Number.isFinite(qty) || qty < 1 || qty > 50) return { ok: false, reason: "Quantity must be 1-50." };
      const already = cart.get(m.id) || 0;
      if (already + qty > m.stock) return { ok: false, reason: `Only ${m.stock} x ${m.name} in stock (${already} already in cart).` };
      cart.set(m.id, already + qty); cartVersion++;
      return { ok: true, added: { id: m.id, name: m.name, qty }, cart: cartLines(), total: cartTotal(), totalFormatted: formatIDR(cartTotal()), cartVersion };
    },
    get_cart() {
      return { ok: true, cart: cartLines(), total: cartTotal(), totalFormatted: formatIDR(cartTotal()), cartVersion };
    },
    clear_cart() { cart.clear(); cartVersion++; return { ok: true, cart: [], total: 0, cartVersion }; },
    // Read-only pre-check for the irreversible demo order (confirmation dialog uses this).
    check_demo_order({ pickupTime } = {}) {
      if (cart.size === 0) return { ok: false, reason: "Cart is empty. Add items first." };
      for (const l of cartLines()) if (l.qty > byId(l.id).stock) return { ok: false, reason: `Not enough stock for ${l.name}.` };
      return { ok: true, cart: cartLines(), total: cartTotal(), totalFormatted: formatIDR(cartTotal()), pickupTime: pickupTime || "as soon as possible", cartVersion };
    },
    place_demo_order({ customerName, pickupTime, expectedCartVersion } = {}) {
      if (!customerName) return { ok: false, reason: "Customer name is required." };
      if (expectedCartVersion !== undefined && expectedCartVersion !== cartVersion)
        return { ok: false, reason: "Cart changed since review. Please review again." };
      const check = actions.check_demo_order({ pickupTime });
      if (!check.ok) return check;
      const orderId = "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      const result = { ok: true, demo: true, orderId, customerName, pickupTime: check.pickupTime,
        items: check.cart, total: check.total, totalFormatted: check.totalFormatted,
        note: "Demo order only. Nothing was charged and no real order was sent." };
      cart.clear(); cartVersion++;
      return result;
    },
  };
  return actions;
}

// Catalog metadata: effect classes drive confirmation dialogs in the runtime.
export const ACTION_CATALOG = [
  { name: "get_menu", effect: "read", description: "List menu items with price, stock, spiciness. Optional filters: category, spicyOnly, availableOnly.",
    parameters: { type: "object", properties: { category: { type: "string" }, spicyOnly: { type: "boolean" }, availableOnly: { type: "boolean" } } } },
  { name: "check_stock", effect: "read", description: "Check stock and price of one item by id or name.",
    parameters: { type: "object", properties: { item: { type: "string" } }, required: ["item"] } },
  { name: "get_opening_hours", effect: "read", description: "Opening hours and location.", parameters: { type: "object", properties: {} } },
  { name: "add_to_cart", effect: "write", description: "Add an item to the visitor's cart.",
    parameters: { type: "object", properties: { item: { type: "string" }, qty: { type: "integer", minimum: 1, maximum: 50 } }, required: ["item"] } },
  { name: "get_cart", effect: "read", description: "Current cart lines and total.", parameters: { type: "object", properties: {} } },
  { name: "clear_cart", effect: "write", description: "Empty the cart.", parameters: { type: "object", properties: {} } },
  { name: "place_demo_order", effect: "irreversible", description: "Place a DEMO pickup order (no payment, no real order). Requires visitor confirmation in the runtime dialog.",
    parameters: { type: "object", properties: { customerName: { type: "string" }, pickupTime: { type: "string" } }, required: ["customerName"] } },
];
