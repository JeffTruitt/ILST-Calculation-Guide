# ILST Calculation Guide

A static guide that explains each ILST calculation and shows where to find and test it in four places: the ILST application, Snowflake (copy-ready SQL), and the Excel worked example (inputs and results).

It is a guide, not a comparison tool. It stores no bank's results and needs no backend. The SQL is parameterised, so anyone can see their own results in Snowflake for any environment.

Pages so far: **Securities**, the first product group page (tab Positions, then one tab per input assumption that changes securities results: Haircut: valuation, Collateral haircut, Monetization plan, Capacity, Repo Lines Left, Buffer eligibility, then Results: every result the run produces from the securities), the **Dictionary** and the **Snowflake queries** page. The other product groups follow the same layout (see **Product group pages**). The navigation lists only pages that exist. The separate Haircut: valuation guide was removed on 29 Dec 2026; its old links (`#securities-haircut--…`) open Securities › Haircut: valuation.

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
| `content/pages.json` | The product group pages, in nav order, under `pagesLabel` ("By product group"). See **Product group pages** below. |
| `content/assumption-tables.json` | The rest of the left navigation: `reference` (the Dictionary) and the assumption tables that have a guide, by instrument type, with the filter (hidden when no table is listed). |
| `content/queries.json` | The Snowflake query library (22 queries; product group pages add theirs in `content/queries/<key>.json`). Queries are lettered A, B, C… within their group; a group whose queries set `category` shows them under P · Positions, A · Assumptions and R · Results (from `categories`), labelled P1, A1, R1…; a query with its own `label` (S1 to S5, R4 to R7 on the Securities page) uses that. |
| `content/securities.json` | The Securities page: a list of `tabs`, every tab with the same four typed `parts` (see below). Adding a tab is a JSON edit only. |
| `content/tables.json` | The **Tables used** section at the bottom of the Snowflake queries page and each Snowflake step: every table and view the queries read, grouped, with what one row is, its key columns, how the guide uses it, and a copyable `SELECT * … LIMIT 100` query. |
| `assets/img/` | Screenshots used by the content files: `ilst-*` from ILST, `xl-*` rendered from the Excel worked example. |
| `design-reference/`, `design-system/` | The approved design and Console tokens, for reference only. |
| `source-data/` | Excel worked example, data dictionary and Demo Acme upload CSVs, for reference. |
| `HANDOFF.md` | Current state, environments and next tasks. Read first. |
| `CLAUDE.md` | The original build brief. |

The step or tab bar stays visible under the frozen header as the page scrolls (`position: sticky`; header and bar heights in the `--top-h` and `--tabs-h` CSS variables, measured by `js/app.js`).

Routes are hash-based: `#<page-key>--<tab>` for a product group page (`#securities--positions`; an empty hash opens the first page's first tab), `#dictionary` and `#queries`. `redirects` in `content/pages.json` maps an old hash, or the page part before `--`, to a new one (`"securities-haircut": "securities--haircut"`). An assumption guide in the older step layout would use `#<calc-id>--<step>` (`what`, `input`, `result`, `snowflake`, `excel-inputs`, `excel-results`, `trace`); `js/app.js` still supports it, but no page uses it now.

## Product group pages

One page per ILST product group, each built like the Securities page. `content/pages.json` lists them in nav order: `{ "pagesLabel", "pages": [{ "key", "label", "file", "productGroupId" }] }`.

| Key | Product group | Page file | Query fragment | Table fragment |
|---|---|---|---|---|
| `securities` | 2 | `content/securities.json` | `content/queries/securities.json` | `content/tables/securities.json` |
| `cash` | 1 | `content/cash.json` | `content/queries/cash.json` | `content/tables/cash.json` |
| `loans` | 3 | `content/loans.json` | … same pattern | … |
| `unfunded-commitments` | 4 | `content/unfunded-commitments.json` | | |
| `non-maturity-deposits` | 5 | `content/non-maturity-deposits.json` | | |
| `time-deposits` | 6 | `content/time-deposits.json` | | |
| `secured-funding` | 7 | `content/secured-funding.json` | | |
| `unsecured-funding` | 8 | `content/unsecured-funding.json` | | |
| `contingent-capacity` | 9 | `content/contingent-capacity.json` | | |
| `derivatives` | 10 | `content/derivatives.json` | | |
| `other-known-flows` | 11 | `content/other-known-flows.json` | | |
| `secured-lending` | 12 | `content/secured-lending.json` | | |

- **Only pages whose file loads appear in the nav**, in `pages.json` order; a missing file (404) is skipped, so a page goes live by adding its file, with no edit to `pages.json`, `js/app.js` or any other shared file.
- **Page file:** the same shape as `content/securities.json` (`name`, `title`, `stepWord`, `tabs[]`, each tab with `summary` and the four typed parts). `id` is set from the key. `name` is the display title in the nav and the header and overrides the `pages.json` label; `title` is the eyebrow above the tab heading (both default to the label).
- **Route:** `#<key>--<tabkey>` (e.g. `#cash--positions`); the first tab is the default.
- **Query fragment** `content/queries/<key>.json`: `{ "queries": [ … ] }`, entries shaped like `content/queries.json` entries. Ids start with the page key, then `p`, `a` or `r`: `cash-p-positions`, `cash-a-runoff`, `cash-r-summary`. Set `label` on every query: `P1` for the positions query, `A1`, `A2`… for assumptions, `R1`, `R2`… for results. Set `group` to the page's name (e.g. `"Cash"`); the queries page groups by it. Fragments are appended after `queries.json` in `pages.json` order; a duplicate id is warned in the console and the first one kept. Optional.
- **Table fragment** `content/tables/<key>.json`: `{ "tables": [ … ] }`, entries shaped like a table in `content/tables.json` (`name`, `schema`, `kind`, `row`, `columns`, `use`, `sql`) plus optional `group`, the name of a `tables.json` group (e.g. `"Positions"`, `"Results"`; an unknown name makes a new group, described by `groupText`; no `group` puts it in a group named after the page). A table already listed keeps its existing entry. Optional.
- Any page's snowflake parts may cite any merged query id (`query`, `queries`) or table name (`tables`).

```json
{
  "queries": [
    { "id": "cash-p-positions", "group": "Cash", "label": "P1", "title": "Cash positions", "purpose": "…", "sql": "-- P1 …" }
  ]
}
```

- **Pending screenshot:** an ILST view not yet captured uses the `ilst` part's `pending` placeholder plus a `capture` object for the capture worker: `"pending": { "path": ["Project", "Step 1 - Data"], "text": "…" }, "capture": { "menuPath": ["Project", "Step 1 - Data", "By chart"], "what": "the Cash leaves with their balances", "crop": "the chart table only" }`. `capture` is not drawn.
- **Excel screenshots:** render through the PDF route, `%TEMP%\ilst\xlpdf.ps1` (see `HANDOFF.md`), holding the lock file `%TEMP%\ilst\excel.lock` while Excel is in use.

## Add a calculation

New work goes into product group pages (above). The older one-page-per-assumption-table layout is still supported:

1. Add `content/<id>.json` with `steps` (`what`, `ilstInput`, `ilstResult`, `snowflake`, `excelInput`, `excelResult`, optional `trace`); the removed `securities-haircut.json` in git history is the example.
2. Put its images in `assets/img/`.
3. In `content/assumption-tables.json`, add its table (under its instrument type) with `"guide": "<id>"`.
4. Add its queries to `content/queries.json` with a matching `group`.
5. Add any table or view those queries read that isn't yet in `content/tables.json`.

To add a tab to the Securities page, add an entry to `tabs` in `content/securities.json` and any new queries to `queries.json` and tables to `tables.json`. A tab is `key`, `label`, `title`, `subtitle`, `summary` (optional: two or three plain sentences for a client reader, shown as a lead paragraph under the title and subtitle), `kind` (`"position"`, `"assumption"` or `"results"`; an assumption tab gets the assumption marker, a results tab the results marker), `parts` and `notes`. Every tab has the same four parts, in this order, each with a `type`:

| `type` | Heading (icon) | Fields |
|---|---|---|
| `explain` | What it is and how it affects results | `text` or `paras`, `formula`, `table`, `listTitle`, `list`, `after`, `example` (the evidence it changes results) |
| `ilst` | Where to see it in ILST (Empyrean mark) | `path`, `text`, `shots` (`src`, `alt`, `caption`, `markers`), or `pending` (`path`, `text`) for a "Screenshot pending" placeholder; `paras`, `table`, `after` and `link` when ILST doesn't show the thing at all (Buffer eligibility: a table of the screens checked, then where to look instead) |
| `excel` | Where to see it in Excel (Excel logo) | `text`, `items` (`[{ "image", "alt", "caption", "cells": [{ "cell": "Sheet!A1:B2", "holds": "…" }] }]`: one screenshot each, beside a table of only the cells it shows, confirmed with openpyxl and `verify_xlpairs.py`), `notPictured` (cells no screenshot shows, in a final table) |
| `snowflake` | Where to see it in Snowflake (snowflake) | `text`, `query` (one query id) or `queries` (a list, as on Results), `table`, `after` (the default row count), `tables` (names from `tables.json`, each shown with its copyable `LIMIT 100` query) |

Any part may set `title` to override the heading and `link` (`href`, `text`). A part without `type` is the older free-form part (`text`, `set`, `table`, `after`, `queries`, optional `icon`), used by a step layout's Trace one account step.

The icons are defined once, in `ICONS` in `js/app.js`: `empyrean` (where to see it in ILST), `excel`, `snowflake`, `assumption` (the marker on an assumption tab) and `results` (a small bar chart, the marker on a results tab).

Screenshot markers use `x` and `y` as percentages of the image's width and height. A step 3 screen with `"screenshot": null` shows a "Screenshot coming" placeholder.

## Open items

- **ILST screens not built yet:** Results › Monetization and Results › Liquidity walk are not in the ILST dev build yet (checked 29 Dec 2026).
- **Missing table codes:** Cash › Other inflow, Securities › FHLB collateral haircut, Securities › Prepayment speed.
