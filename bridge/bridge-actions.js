// Actions shared with other agent websites through the bridge.
// Read-only on purpose: menu, stock and hours are public page data.
// Writes (cart, demo order) stay on the warung's own page.
import { createActions } from "../site-actions.js";
const actions = createActions();
export const SHARED_ACTIONS = {
  get_menu: { effect: "read", callerOrigins: ["*"], handler: (args) => actions.get_menu(args) },
  check_stock: { effect: "read", callerOrigins: ["*"], handler: (args) => actions.check_stock(args) },
  get_opening_hours: { effect: "read", callerOrigins: ["*"], handler: () => actions.get_opening_hours() },
};
