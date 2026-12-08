# TerraLedger - Smart Farm & Agri-Supply Operations Platform

A fully client-side web app (no server, no build step, no dependencies).

## Run
- Easiest: double-click `index.html` (works from file://).
- Or serve the folder: `python3 -m http.server 8000` then open http://localhost:8000

## What is inside
- 49 modules in 8 groups: Land & Farms, Crops & Production, People & Equipment, Supply Chain,
  Market & Sales, Compliance & Risk, Finance, Livestock.
- Every module: searchable / sortable / filterable / paginated table, create, edit, view, delete,
  bulk delete, CSV export + import, form validation, related-record links, analytics page.
- Dashboard with KPIs and SVG charts, Report Builder (group-by + measure), Global Search across all
  modules, Settings (theme, density, backup/restore, reset), light and dark themes, responsive layout.
- All changes persist in your browser (localStorage) as an overlay over the seed data.

## Layout
- `index.html`         app shell
- `core/`              hand-written runtime: utils, store, charts, ui, app (router)
- `assets/css/`        theme
- `modules/*.js`       GENERATED module configs, validators, formatters, aggregators
- `data/*.data.js`     GENERATED deterministic seed data (lazy-loaded per module)
- `tools/`             generator (`gen.js`), build script and headless test (`test.py`)

## Regenerate
`bash tools/build.sh <outdir> <scale>`  (needs Node 18+). Scale multiplies seed record counts.
