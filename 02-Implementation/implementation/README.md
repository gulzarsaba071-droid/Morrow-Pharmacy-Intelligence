# Morrow — Pharmacy Intelligence

A pharmacy inventory web app: medicine catalogue, batch-level stock, purchases, sales & returns,
suppliers, demand forecasting, expiry monitoring, reports, and a role-based team/audit trail.
Built in plain **HTML + CSS + JavaScript** from the Figma designs (colours, layout and type unchanged).

**Live site:** https://YOUR-USERNAME.github.io/YOUR-REPO/  *(replace after enabling GitHub Pages)*

## How to run
Just open `index.html` in a browser. No install, no build step. All data is stored in the browser (localStorage).

### Demo accounts (password for all: `morrow123`)
| Email | Role | Access |
|---|---|---|
| saba@pharmacy.com | Manager | everything |
| affan@pharmacy.com | Owner | everything |
| khan@pharmacy.com | Sales staff | record sales, add batches/medicines; no delete, no Team page |

## What makes it different
- **Command palette (`Ctrl + K`)** – jump to any page or search medicines, batches and suppliers instantly.
- **Real forecasting engine** – 7-day moving average + 14-day trend from recorded sales; flags shortages by comparing stock cover with supplier lead time.
- **FEFO stock logic** – a sale takes stock from the batch that expires first; expired/quarantined stock is never saleable.
- **Automatic audit trail** – every action is logged with the signed-in user.
- **Role-based access**, **Undo on delete**, **CSV export**, live-computed KPIs and count-up animations.

## Architecture (3-tier, client side)
| Tier | Files |
|---|---|
| Presentation | `index.html`, `app.html`, `css/*.css`, `js/ui.js`, `js/charts.js`, `js/views/*` |
| Logic | `js/auth.js`, `js/inventory.js`, `js/forecast.js`, `js/audit.js`, `js/router.js`, `js/palette.js` |
| Data | `js/storage.js` (localStorage), `js/data.js` (seed data) |

## Deploy on GitHub Pages
1. Push this folder to a GitHub repository.
2. Settings → Pages → Source: *Deploy from a branch* → `main` / root.
3. Paste the resulting URL at the top of this README.

## Reset data
Settings → *Reset demo data*, or clear the site's localStorage.
