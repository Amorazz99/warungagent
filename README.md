# WarungAgent — an open agentic website for Indonesian warungs

WarungAgent turns a small Indonesian food stall (*warung*) into an **open agentic
website**: a static page that publishes its own agent network as JSON, runs that
network in the visitor's browser with the visitor's own LLM key (BYOK), answers
only from the warung's real data, and can be called by other agent websites.

Built for the **Open Agentic Web Challenge** (Cognizant / Devpost, deadline
11 January 2027). Demo warung: *Warung Bu Sari*, Sumedang — fictional, demo data,
demo orders only, no payment.

## Why

Millions of Indonesian warungs and micro-businesses have no website at all, let
alone an agent. WarungAgent is a one-folder template an owner can copy: edit
`data.js` (menu, prices, stock, hours), publish the folder on free static
hosting, and the warung becomes discoverable and callable by people *and* by
other agents — "what's spicy?", "is tahu sumedang in stock?", "order 2 nasi
bungkus for pickup at 12" — in Bahasa Indonesia or English.

## How it follows the MVP specification

- **Published network (Tenet One):** `warung_agent.network.json` (resolved JSON
  form of `warung_agent.hocon`) describes three agents — `warung_assistant`
  (front), `menu_keeper` (verifies menu/stock facts), `order_desk` (demo
  orders) — with instructions, tool lists and deny-by-default private-context
  rules (`allow.to_downstream.sly_data: []`).
- **Manifest & discovery:** `agent-manifest.json` (network, front agent, router
  metadata, peer policy, action catalog), `links.json`,
  `.well-known/agent-card.json`.
- **Browser runtime (Tenet Two):** `runtime/agentic-runtime.js` loads the
  manifest and network, exposes the site's own operations as `website_*` tools
  (`get_menu`, `check_stock`, `get_opening_hours`, `add_to_cart`, `get_cart`,
  `clear_cart`, `place_demo_order`), enforces a confirmation dialog before the
  irreversible demo order, and caps execution at 12 steps.
- **Pluggable inference (Tenet Three):** BYOK settings panel (router base URL,
  model, key kept in the tab's sessionStorage only). Default router is Otari;
  any OpenAI-compatible CORS router works. The key is sent only to the chosen
  router — never to this site or a peer site.
- **Cross-site calls:** `bridge/action-bridge.html` shares only read actions
  (menu, stock, hours) with other agent websites via origin-checked
  postMessage. Writes stay on the warung's own page.
- **Grounded fallback:** without a key, a small intent parser answers menu,
  stock, hours and demo orders from the same site actions, and honestly
  declines delivery/payment/reservations. The page also works if the
  assistant fails to boot.

## Run locally

```shell
python3 -m http.server 8080 --directory .
# open http://localhost:8080
node --test tests/actions.test.mjs
```

Try: "Yang pedas apa saja?", "Pesan 2 nasi bungkus ayam", "checkout nama Amonk",
"Can you deliver to my house?" (it must decline).

## Layout

| File | Purpose |
|---|---|
| `index.html`, `styles.css`, `app.js` | Page, menu/cart UI, assistant mount |
| `data.js` | The warung's data — the only file an owner edits |
| `site-actions.js` | Site operations + action catalog (effect classes) |
| `runtime/agentic-runtime.js` | Browser runtime: network loading, tool dispatch, BYOK loop, offline fallback |
| `warung_agent.hocon` / `.network.json` | Agent network, authoring + published forms |
| `agent-manifest.json`, `links.json`, `agent-mcp.json` | Discovery metadata |
| `bridge/` | Cross-site read-action bridge |
| `tests/` | Node tests for actions, network/manifest agreement, runtime |

## Status

Framework build (20 Dec 2026): site, network, runtime, bridge and tests work
locally. Not yet published. See `HOSTING.md` for the free static hosting plan
and `DEMO_VIDEO_SCRIPT.md` for the <2 minute demo video script.
