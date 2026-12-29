# ILST Calculation Guide

A static guide that explains each ILST calculation and shows where to find and test it in four places: the ILST application, Snowflake (copy-ready SQL), and the Excel worked example (inputs and results).

It is a guide, not a comparison tool. It stores no bank's results and needs no backend. The SQL is parameterised, so anyone can see their own results in Snowflake for any environment.

Two pages so far: **Securities**, organised by account in numbered parts (tab Positions), and the assumption guide **Securities › Haircut: valuation**. The navigation lists only pages that exist; material moves from Haircut: valuation into Securities a tab at a time.

## Run it locally

The pages load their content with `fetch`, so serve the folder rather than opening `index.html` from disk:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## How it is built

| Path | What it is |
|---|---|
| `index.html`, `css/guide.css`, `js/app.js` | The whole app. Plain HTML, CSS and JS, no build step. |
| `content/assumption-tables.json` | The left navigation: `pages` (pages organised by account, under `pagesLabel`) and the assumption tables that have a guide, by instrument type, with the filter. |
| `content/queries.json` | The Snowflake query library (16 queries). Queries are lettered A, B, C… within their group; a group whose queries set `category` shows them under P · Positions, A · Assumptions and R · Results (from `categories`), labelled P1, A1, R1…; a query with its own `label` (S1) uses that. |
| `content/securities.json` | The Securities page: a list of `tabs`, each with numbered `parts` (text, table, query list) drawn like the Trace one account step. Adding a tab is a JSON edit only. |
| `content/tables.json` | The **Tables used** section at the bottom of the Snowflake queries page and each Snowflake step: every table and view the queries read, grouped, with what one row is, its key columns, how the guide uses it, and a copyable `SELECT * … LIMIT 100` query. |
| `content/securities-haircut.json` | The six steps for Securities › Haircut: valuation, plus step 7, Trace one account (`steps.trace`). |
| `assets/img/` | Screenshots used by the content files. |
| `design-reference/`, `design-system/` | The approved design and Console tokens, for reference only. |
| `source-data/` | Excel worked example, data dictionary and Demo Acme upload CSVs, for reference. |
| `HANDOFF.md` | Current state, environments and next tasks. Read first. |
| `CLAUDE.md` | The original build brief. |

Routes are hash-based: `#<calc-id>--<step>` (steps: `what`, `input`, `result`, `snowflake`, `excel-inputs`, `excel-results`, and `trace` when the content has `steps.trace`), `#<page-id>--<tab>` for a page with `tabs` (`#securities--positions`) and `#queries`.

## Add a calculation

1. Add `content/<id>.json`, following `securities-haircut.json`.
2. Put its images in `assets/img/`.
3. In `content/assumption-tables.json`, add its table (under its instrument type) with `"guide": "<id>"`.
4. Add its queries to `content/queries.json` with a matching `group`.
5. Add any table or view those queries read that isn't yet in `content/tables.json`.

To add a tab to the Securities page, add an entry to `tabs` in `content/securities.json` (`key`, `label`, `subtitle`, optional `intro`, then `parts` and `notes`) and any new queries to `queries.json`.

Screenshot markers use `x` and `y` as percentages of the image's width and height. A step 3 screen with `"screenshot": null` shows a "Screenshot coming" placeholder.

## Open items

- **Step 3 screenshots:** Results › Monetization and Results › Liquidity walk are not in the ILST dev build yet (checked 29 Dec 2026).
- **Missing table codes:** Cash › Other inflow, Securities › FHLB collateral haircut, Securities › Prepayment speed.
