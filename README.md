# ILST Calculation Guide

A static guide that explains each ILST calculation and shows where to find and test it in four places: the ILST application, Snowflake (copy-ready SQL), and the Excel worked example (inputs and results).

It is a guide, not a comparison tool. It stores no bank's results and needs no backend. The SQL is parameterised, so anyone can see their own results in Snowflake for any environment.

Two pages so far: **Securities**, organised by account (tab Positions, then one tab per input assumption that changes securities results: Haircut: valuation, Collateral haircut, Monetization plan, Capacity, Repo Lines Left, Buffer eligibility, then Results: every result the run produces from the securities), and the assumption guide **Securities › Haircut: valuation**. The navigation lists only pages that exist.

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
| `content/queries.json` | The Snowflake query library (24 queries). Queries are lettered A, B, C… within their group; a group whose queries set `category` shows them under P · Positions, A · Assumptions and R · Results (from `categories`), labelled P1, A1, R1…; a query with its own `label` (S1 to S5, R4 to R7 on the Securities page) uses that. |
| `content/securities.json` | The Securities page: a list of `tabs`, every tab with the same four typed `parts` (see below). Adding a tab is a JSON edit only. |
| `content/tables.json` | The **Tables used** section at the bottom of the Snowflake queries page and each Snowflake step: every table and view the queries read, grouped, with what one row is, its key columns, how the guide uses it, and a copyable `SELECT * … LIMIT 100` query. |
| `content/securities-haircut.json` | The six steps for Securities › Haircut: valuation, plus step 7, Trace one account (`steps.trace`). |
| `assets/img/` | Screenshots used by the content files: `ilst-*` from ILST, `xl-*` rendered from the Excel worked example. |
| `design-reference/`, `design-system/` | The approved design and Console tokens, for reference only. |
| `source-data/` | Excel worked example, data dictionary and Demo Acme upload CSVs, for reference. |
| `HANDOFF.md` | Current state, environments and next tasks. Read first. |
| `CLAUDE.md` | The original build brief. |

The step or tab bar stays visible under the frozen header as the page scrolls (`position: sticky`; header and bar heights in the `--top-h` and `--tabs-h` CSS variables, measured by `js/app.js`).

Routes are hash-based: `#<calc-id>--<step>` (steps: `what`, `input`, `result`, `snowflake`, `excel-inputs`, `excel-results`, and `trace` when the content has `steps.trace`), `#<page-id>--<tab>` for a page with `tabs` (`#securities--positions`) and `#queries`.

## Add a calculation

1. Add `content/<id>.json`, following `securities-haircut.json`.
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

Any part may set `title` to override the heading and `link` (`href`, `text`). A part without `type` is the older free-form part (`text`, `set`, `table`, `after`, `queries`, optional `icon`), still used by the Haircut page's Trace one account step.

The icons are defined once, in `ICONS` in `js/app.js`: `empyrean` (where to see it in ILST), `excel`, `snowflake`, `assumption` (the marker on an assumption tab) and `results` (a small bar chart, the marker on a results tab). The Haircut page uses the same three on its ILST, Snowflake and Excel steps (tabs, page heading and section headings) and on its trace parts.

Screenshot markers use `x` and `y` as percentages of the image's width and height. A step 3 screen with `"screenshot": null` shows a "Screenshot coming" placeholder.

## Open items

- **Step 3 screenshots:** Results › Monetization and Results › Liquidity walk are not in the ILST dev build yet (checked 29 Dec 2026).
- **Missing table codes:** Cash › Other inflow, Securities › FHLB collateral haircut, Securities › Prepayment speed.
