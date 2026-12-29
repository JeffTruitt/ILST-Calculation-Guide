# Handoff to Cursor: ILST Calculation Guide

Written 29 Dec 2026 at the end of the first Claude session. Read this first, then `README.md`. `CLAUDE.md` is the original build brief: its goal and design rules still hold, but its repo name and Snowflake placeholders are out of date (see below).

## Where things stand

- **Repo:** `JeffTruitt/ILST-Calculation-Guide`, branch `main`. Static site: `index.html`, `css/guide.css`, `js/app.js`, content in `content/*.json`. No build step.
- **Live site:** GitHub Pages from `main` / root, at https://jefftruitt.github.io/ILST-Calculation-Guide/ (turn Pages on in Settings › Pages if it isn't yet).
- **Run locally:** `python3 -m http.server 8000` from the repo root, then open http://localhost:8000. Pages fetch their JSON, so opening `index.html` from disk won't work.
- **Securities page** (29 Dec 2026, Jeff: "I like the Trace one account format better. Let's reformat."): `content/securities.json`, organised by account in the Trace one account format. It is a list of `tabs`, each with numbered `parts` (`text`, `set`, `table`, `after`, `queries`) and `notes`, drawn by the same renderer as `steps.trace` (`partsBody` in `js/app.js`), so a new tab is a JSON edit only. Tab 1, **Positions** (`#securities--positions`): what a security is (a leaf in REF_SACCOUNTSETUP with PRODUCTGROUPID = 2; Assumption Library › Chart of accounts › Accounts, Product Group column; Excel Data Input!A74:I101), the four Demo Acme Securities leaves (12100 SEC_UST_AFS, 12200 SEC_AGY_MBS, 12300 SEC_MUNI_IG, 12400 SEC_CORP_BBB, setup version 1103), and query **S1** `sec-positions` (group `Securities`, `label` "S1"): every position on a Securities leaf at the as-of date in params (`TO_DATE('2026-09-30')`, project 401's), 7 rows for project 401. PRODUCTGROUPID = 2 is also set on the seven heading accounts above the leaves, so S1 joins `VW_SETUP_LEAF` to keep leaves only. The plan is to move Haircut: valuation material into Securities a tab at a time.
- **Navigation** (29 Dec 2026): only pages that exist. `content/assumption-tables.json` has `pages` (shown under `pagesLabel`, "By account": Securities) and one assumption table, Securities › Haircut: valuation. The other assumption tables (greyed-out "guide coming later" entries) were removed; add a table back with `"guide"` when its guide is written.
- **Built:** Securities › Haircut: valuation, all six steps plus step 7, Trace one account; the Securities page (tab Positions); the Snowflake queries page; left navigation with instrument filter; how-to-test panel; query list with search and copy; phone layout; Excel workbook download links on steps 5 and 6.
- **Tables used** (29 Dec 2026): the Snowflake queries page and each calculation's Snowflake step end with every table and view the queries read (23, in four groups: Project and run, Chart of accounts and assumptions, Positions, Results), each with what one row is, its key columns, how the guide uses it, and a copyable `SELECT * FROM EDP__DEMOACME__DEV.<schema>.<table> LIMIT 100;` query. Content is `content/tables.json`; columns confirmed from `INFORMATION_SCHEMA.COLUMNS`. When a new query reads another table, add it there and run its stored SQL before pushing. `RES_SUMMARY` and `RES_LEAF_DAILY` are listed though no query reads them yet; the guide names them as the check figure and the route for other assumptions.
- **Routes:** plain hashes, `#securities--positions` (one route per tab in `content/securities.json`), `#securities-haircut--what` … `--excel-results`, `--trace` (shown only when the content has `steps.trace`), and `#queries`. An empty hash opens `#securities-haircut--what`. Keep them plain (`#name`, no slashes) so they also work in Claude's artifact preview.

## Source of truth for explanations

Jess's ILST knowledge base: `C:\Users\JeffTruitt\MDs from Jess 11.26.2026`. Every explanation in the guide should trace to it. The haircut content came from:

| Document | Used for |
|---|---|
| `06-assumptions/monetization-walk.md` | § 3 building blocks, § 9 results, § 10 rules, § 11 regulatory basis |
| `06-assumptions/mvp-assumption-catalog.md` | § 2.1 tables and inheritance, M3, § 4.2 Securities |
| `05-application-architecture/results-and-reporting.md` | Result set (`RES_SUMMARY`, `RES_BUFFER`, `RES_WALK_DAILY`) |
| `04-data-architecture/ilst-field-guide.md` | `LongShortIndicator`, `SettlementIndicator` |
| `ILST-Snowflake-Databases.md` | DemoAcme DEV schemas and objects (inventoried 15 Dec 2026) |

Each content file lists its sources in `sources`; the guide shows them at the bottom of step 1.

## Environments

| | |
|---|---|
| ILST dev app | https://ilst.dev.empyreancloudqa.dev/ |
| Project with results | Projects › **ILST answer-key run 17 Dec** (project 401, Bank A, as of 09/30/2026, run `c7281bd1…`). Results at `/workspace/projects/401/results` |
| Snowflake | Account `eha18763` (east-us-2.azure), role `EDP_ILST_ROLE`, warehouse `EDP_APP_ILST_WH`, database `EDP__DEMOACME__DEV` |
| Snowflake CLI | `snow sql -c edp-ilst-sso -q "…"` (Microsoft SSO via the local `snow` connection profile). A large result (such as the 1,096-row account trace) is downloaded from Azure blob storage, which fails certificate checks behind the corporate proxy; set `REQUESTS_CA_BUNDLE` for that run to a PEM of the machine's Windows trusted roots |
| Excel answer key | `source-data/ilst-mvp-worked-example.xlsx` (also in the knowledge base at `06-assumptions/examples/`) |

## Next tasks, in order

### 1. Confirm Snowflake names and fix the SQL (`content/queries.json`): done 29 Dec 2026

Confirmed in DemoAcme DEV and the queries rewritten. The haircut queries are now in three categories, set by `category` on each query and named in `categories` in `queries.json`: **P · Positions** (records before any calculation), **A · Assumptions** (where the entered haircuts are saved) and **R · Results** (what the run wrote). They're labelled P1, A1, R1… by order within their category, and `howToTest` refers to P1, A1 and R1. P is now one query, P1: every position on a leaf ILST_HAIRCUT can apply to (product groups 2 and 9, from `REF_ASSUMPTION_PRODUCT_GROUP`), across the four gold position views with a market value, one row per instrument (changed 29 Dec 2026 at Jeff's request: "we need to see individual instruments in that query as well as the counterparty"). Columns: `ACCOUNT_NUM`, `ACCOUNT_TITLE`, `LEAF`, `PRODUCT_GROUP`, `BUFFER_BASIS` (the two accounts above the leaf, e.g. 'HQLA Level 2A'; in Demo Acme a leaf under HQLA is buffer-eligible), `SEC_ID`, `CUSIP`, `COLLATERAL_CLASS`, `COUNTERPARTY`, `COUNTERPARTY_TYPE`, `MARKET_VALUE`, the four flags `TREASURY_CONTROL`, `UNENCUMBERED`, `SETTLEMENT_INDICATOR`, `LONG_SHORT_INDICATOR`, then `IN_BUFFER` ('Y' when the leaf is buffer-eligible and the position is under treasury control, unencumbered, settled and long) and `EXCLUDED_REASON` (every test failed, e.g. 'Encumbered (Derivative VM, pledged to ISDA001)', 'Leaf not buffer-eligible (Non-HQLA Corporate)'), and `SOURCE` (the position view). P1 has no version or scenario name columns. The 'Y' rows add up to `RES_BUFFER.INVENTORY` per leaf (Treasuries 1,000,000,000, agency MBS 800,000,000 of 900,000,000, munis 200,000,000). P1 alone also takes a `counterparty` filter (typed value, NULL = all). **Two counterparties, not to be conflated:** `COUNTERPARTY` on a position view is the bank's own field; on INVESTMENTS it is the issuer (ILST data dictionary: the obligor, not the trade counterparty; used for the issuer-concentration check, Reg YY § 252.35(b)(3)(v); blank for Treasury, agency and GSE securities, as on SEC002 and SEC006; the munis carry 'ISSUER-MUNI-TX', the BBB bond 'ISSUER-CORP-BBB'). The counterparty assumptions are entered by is the repo counterparty on a walk row, `MON_PLAN_ROW.COUNTERPARTYCODE` (BNY_MELLON row 24, JPMORGAN_CHASE_BANK row 25), with line left per counterparty in `PROJECT_REPO_LINE`. No `LOOKUP_DATA` table is keyed by counterparty (D1 is a leaf, D2 the scenario, D3 a time key; `ILST_HAIRCUT_CHANNEL` is keyed by `ROWID`), and walk rows draw on the leaf's pooled inventory, so a position's own counterparty doesn't pick its walk row or haircut. Every query's `params` CTE carries the same optional filters, `product_group`, `leaf`, `account_num` and `sec_id` (NULL = all), where they fit the query's rows. Product group names aren't stored in Snowflake; the queries decode the numbers with the names from ILST's Chart of accounts. The A queries take a scenario name and a version name (see Conventions) and show both as their first two columns. R is now one query, R1 **Excel Output Compare**: the run's day-0 buffer from `RES_BUFFER` laid out exactly like the Excel buffer table, Securities!A31:F36 (same rows and order, headings, $M to one decimal, haircut as a percent, cash and total rows), with an `EXCEL_CELL` column naming the Excel row. For Idiosyncratic every value ties (980.0, 760.0, 160.0, 500.0, total 2,400.0). Two cosmetic differences: Demo Acme's account sets `QUOTED_IDENTIFIERS_IGNORE_CASE`, so Snowflake shows the headings in capitals, and the Excel's Buffer basis for the muni leaf adds a citation, "(§ 249.20(c)(3))", that the chart of accounts doesn't hold. R2 **Account trace: raw daily walk rows (RES_WALK_ROW_DAILY)** (id `hc-r-trace`, changed 29 Dec 2026 at Jeff's request: "I want to see what is in the raw tables") returns only the rows the run stored for one account (leaf 'SEC_AGY_MBS' by default), filtered by `day_from` (default 1) and `day_to`: no date spine, no carry-forward, no leaf-total rows and no derived columns. Columns: `version_name`, `scenario_name`, then labels `ACCOUNT_NUM`, `ACCOUNT_TITLE` (account setup) and `CHANNEL`, `VENUE` (`MON_PLAN_ROW`), then every stored column by its real name (`BATCH_ID`, `JOB_ID`, `SCENARIO`, `ROWID`, `LEAF`, `PRIORITY`, `DAY`, `INVENTORY`, `CAPACITY_OPEN`, `HAIRCUT`, `MODE_A_USED`, `MODE_A_CASH`, `MODE_B_USED`, `MODE_B_CASH`), then `SOURCE_TABLE` = 'RES_WALK_ROW_DAILY'. Values are cumulative to date and written on business days only (250 of 365 days for the securities leaves, 230 for the CAP_ leaves, which have no rows on days 2–32); a missing day means no row was written, not zero. The walk row's `HAIRCUT` is the total rate (valuation + collateral) and the haircut's cost to date is `MODE_A_USED − MODE_A_CASH`. Check: with leaf NULL and `day_to` 30, that difference on each SEC_ walk row at its last stored day (day 30) adds up to `RES_SUMMARY.HAIRCUT_LOSSES_30` (119,000,000 = valuation 100,000,000 + collateral 19,000,000). Mode B is NULL on every row in Demo Acme. The day-0 buffer is a separate query, R3 **Raw day-0 buffer (RES_BUFFER)** (id `hc-r-day0`), which shows `RES_BUFFER`'s own row for the account (`BATCH_ID`, `JOB_ID`, `PROJECT_ID`, `SCENARIO`, `LEAF`, `KIND`, `INVENTORY`, `HAIRCUT`, `BUFFER_VALUE`), with the same name and label columns first. `RES_LEAF_DAILY` splits other leaves' flows by PRODUCT, LINE and FLOW_CLASS (no securities rows); it is the route for tracing other assumptions. All sixteen queries (the fifteen above plus S1 on the Securities page) return rows for project 401 (the two data checks return none when the data is clean). What the data model turned out to be:

| What | Where |
|---|---|
| Positions | `APP_ILST_GOLD.VW_ILST_INVESTMENT_POSITION_FACT`. Column names have underscores: `AS_OF_DATE`, `LOAD_ID`, `SEC_ID`, `MKT_VAL`, `ILST_ACCOUNT_NUM` (numeric account), `UNENCUMBERED`, `TREASURY_CONTROL`, `SETTLEMENT_INDICATOR`, `LONG_SHORT_INDICATOR`, `PLEDGED_TO_FUNDING_ID`, `ENCUMBRANCE_TYPE`, `COLLATERAL_CLASS` |
| Leaf mnemonic | `APP_ILST_DATA.REF_SACCOUNTSETUP` (`ACCOUNTNUM` → `MNEMONIC`, per `VERSION_ID`) |
| Project | `APP_ILST_DATA.PROJECT` (`AS_OF_DATE`, `POSITION_RUN_ID` = the view's `LOAD_ID`, `SETUP_VERSION_ID`); scenario names in `PROJECT_SCENARIO` (`SCENARIO_NUM`, `SCENARIO_NAME`); runs in `PROJECT_RUN` (`BATCH_ID`, `STATUS`, `FINISHED_AT`) |
| Haircut tables | `APP_ILST_DATA.VW_SETUP_LOOKUP_DATA` (`VERSION_ID`, `MNEMONIC` = `ILST_HAIRCUT` / `ILST_HAIRCUT_CHANNEL`, `ACCOUNTMNEMONIC`, `SCENARIONUM`, `ROWID`, `RESULT`), a decoded view over `LOOKUP_DATA` |
| Walk plan | `APP_ILST_DATA.MON_PLAN_ROW` (`VERSION_ID`, `ROWID`, `SCENARIONUM`, `ACCOUNTMNEMONIC`, `CHANNEL`, `VENUE`, `COUNTERPARTYCODE`, `PRIORITY`) |
| Positions the run read | `APP_ILST_DATA.RUN_POSITION` (`BATCH_ID`, `SOURCE_VIEW` = `VW_INVESTMENTS`, `ACCOUNT_NUM` as text, `SEC_ID`, `MARKET_VALUE`, `UNENCUMBERED`, `TREASURY_CONTROL`) |
| Walk results | `APP_ILST_DATA.RES_WALK_ROW_DAILY` (`ROWID`, `LEAF`, `DAY`, `HAIRCUT` total, `MODE_A_USED`, `MODE_A_CASH`; each day holds the position to date), `VW_RUN_WALK_COLLATERAL` (the collateral haircut the run used), `RES_SUMMARY` (`BUFFER`, `NET_OUTFLOWS_30`, `BUFFER_SURPLUS`, `HAIRCUT_LOSSES_30`) |
| Day-0 buffer | `APP_ILST_DATA.RES_BUFFER` (`BATCH_ID`, `PROJECT_ID`, `SCENARIO` number, `LEAF`, `KIND`, `INVENTORY`, `HAIRCUT`, `BUFFER_VALUE`). No as-of date or day column; filter by the run |

Results are keyed by project, scenario number and run, so the queries now take a project number instead of an as-of date and derive the rest. They use a `params` CTE rather than `SET` variables, which Snowsight drops.

The original brief for this task, kept for reference:

The queries use the schemas from the 15 Dec inventory, but column names and the assumption and result tables are unconfirmed. Run:

```powershell
snow sql -c edp-ilst-sso -q "SELECT table_schema, table_name, table_type, row_count FROM EDP__DEMOACME__DEV.INFORMATION_SCHEMA.TABLES WHERE table_schema IN ('APP_ILST_DATA','APP_ILST_GOLD') ORDER BY 1,2;"
snow sql -c edp-ilst-sso -q "SELECT table_name, column_name, data_type FROM EDP__DEMOACME__DEV.INFORMATION_SCHEMA.COLUMNS WHERE table_schema IN ('APP_ILST_DATA','APP_ILST_GOLD') AND (table_name LIKE 'VW_ILST_INVESTMENT%' OR table_name LIKE 'LOOKUP%' OR table_name LIKE 'MON_PLAN%' OR table_name LIKE 'RES_%' OR table_name LIKE '%RESULT%') ORDER BY table_name, ordinal_position;"
```

Then:
- Check the column names used against `APP_ILST_GOLD.VW_ILST_INVESTMENT_POSITION_FACT`: `ASOFDATE`, `MKTVAL`, `ILSTACCOUNTNUM`, `UNENCUMBERED`, `TREASURYCONTROL`, `SETTLEMENTINDICATOR`, `LONGSHORTINDICATOR`, `SECID`, `PLEDGEDTOFUNDINGID`, `ENCUMBRANCETYPE`, `COLLATERALCLASS`. The upload CSV (`source-data/INVESTMENTS.csv`) uses these names; the view may differ.
- Replace the placeholders `<ASSUMPTION_TABLE>` (where `ILST_HAIRCUT` and `ILST_HAIRCUT_CHANNEL` values live; the 15 Dec note lists `LOOKUP_SETUP` / `LOOKUP_DATA`), `<WALK_PLAN_TABLE>` (likely `MON_PLAN_ROW`) and `<RESULT_TABLE>` (the day-0 buffer by leaf; the design calls it `RES_BUFFER`).
- Remove them from `placeholders` in `queries.json` and update `steps.snowflake.placeholderNote` in `content/securities-haircut.json`.
- Run every query in group "Securities › Haircut" against project 401's as-of date (2026-09-30) and a scenario, and make sure each returns rows.
- Tie query C (buffer recalculated) to the Excel `Securities!E32:E36` for the same scenario: Idiosyncratic should give Treasuries $980M, agency MBS $760M, munis $160M, plus $500M cash = $2,400M (Excel is $M, Snowflake dollars).

Queries are lettered A, B, C… by their order within a group, and the how-to-test steps refer to "query A" and "query C". Keep the order, or update `howToTest`.

### 2. Confirm the Reg YY buffer check tile

Step 3 marker 4 points at the "Reg YY buffer check (30 days)" tile on Results › Overview. It's unclear whether it shows the day-0 buffer or its surplus over the 30-day net need (Market-wide shows $895.2M). Check against `RES_SUMMARY` or the dev team, then fix the marker text and the paragraph in `steps.ilstResult.screens[0]`.

Lead from task 1: for run `c7281bd1`, `RES_SUMMARY` Market-wide has `BUFFER` 2,346,000,000, `NET_OUTFLOWS_30` 1,450,835,636 and `BUFFER_SURPLUS` 895,164,364, so $895.2M looks like the surplus (buffer less 30-day net need), not the buffer. Confirm with dev before changing the text.

### 3. Step 3 screenshots (waiting on dev)

Results › Monetization and Results › Liquidity walk aren't in the dev build yet (checked 29 Dec). When they ship, save screenshots to `assets/img/`, set `screenshot` on those screens and add `markers` (x and y as % of the image).

### 4. Next calculations

Add one content file per assumption table, following `content/securities-haircut.json`, then add the table to `content/assumption-tables.json` under its instrument type with `"guide": "<id>"` and add its queries to `queries.json` with a matching `group`. Missing table codes still to get: Cash › Other inflow, Securities › FHLB collateral haircut, Securities › Prepayment speed.

## Conventions

- Console design system: Source Sans 3; navy `#1a2942`, steel `#4682b4`, canvas `#f0f2f5`; white cards, 8px radius; tables defined by rules; no emoji. Tokens are in `design-system/tokens/`, the approved design in `design-reference/`.
- Call the product **Console** in anything written, never Explorer.
- Numbers appear only as labelled examples; the guide stores no bank's results.
- All page text comes from `content/*.json`; `js/app.js` should stay generic.
- Every query in `queries.json` must run as copied: real Demo Acme dev values at the top (role, warehouse, database, project 401, Idiosyncratic), no `<PLACEHOLDER>`s and no `SET` variables. Before pushing, run each query's stored SQL unchanged with `snow sql -c edp-ilst-sso -f …`.
- Standard `params` filters: `product_group`, `leaf`, `account_num` and `sec_id`, default NULL (= all), one-line comment each, applied as `(p.x IS NULL OR col = p.x)`. Same layout and order in every query; leave out any that don't fit the query's rows. P1 adds `counterparty` after `sec_id` (the position's own counterparty field, typed as stored).
- **Every assumption (A) query, now and in future:** the user types a scenario **name** (`scenario_name`, e.g. 'Idiosyncratic') and a version **name** (`version_name`, e.g. 'Version 3') at the top, in the `params` CTE: names, never IDs or numbers. Both default to NULL (= all). The SQL resolves them itself: scenario name to `SCENARIONUM` through `APP_ILST_DATA.PROJECT_SCENARIO` for the project, and version name to `VERSION_ID` through `APP_ILST_DATA.SETUP_VERSION`. Snowflake stores no version name, so it's built as `'Version ' || VERSION_NUMBER`, the label in ILST's version picker; a draft without a number is `'Draft ' || VERSION_ID`. Every A query shows `version_name` and `scenario_name` as its first two columns.
- **Account trace, a fixed layout for every assumption page:** `steps.trace` in the content file, with `parts` in this order: 1 Starting point (the P query for the account), 2 Assumptions applied (the A queries, with scenario and version), 3 Daily walk (the trace query, saying what drives each column), 4 Excel tie-out (R1 plus the workbook cells). Each part can have `text`, `set`, `table`, `after` and `queries` (ids); `notes` follow. `set` is the "Set in params" box: `{ "where": "…", "paste": "Copy this and paste it over everything above {next} in {label}.", "legend": "Set for this trace:", "values": [{ "name": "leaf", "value": "'SEC_AGY_MBS'", "note": "…" }], "queries": [optional ids; default the part's queries] }`, where `value` is exactly the SQL literal as typed in the params CTE (quotes kept, `NULL`, `401`). For each query, `js/app.js` (`paramsTop`) builds one copyable block from the stored SQL in `queries.json` at render time: the query's whole top section (comment, `USE` lines, the full `WITH params AS ( … ),` CTE through its closing `),`), identical to the stored text except that the value on each `<value> AS <name>` line named in `values` is replaced (alignment and comments kept). Every params line stays, so the paste replaces the top cleanly; the changed lines are highlighted on the page only, not marked in the SQL. `{label}` becomes the query label (P1, A1…) and `{next}` the CTE after params (`ctx AS (`, `vers AS (`). One Copy button per block; the values and notes list below as the legend. A name the query's params don't have is skipped with a console warning. With no values the block is byte-identical to the stored top section (checked for all eleven queries with a params CTE). `js/app.js` adds the step only when the content has it.
- Check phone width (about 390px): the nav collapses, tables and SQL scroll in their own box.

## Also in the repo

- A preview of the same site exists as a private Claude artifact. It isn't updated automatically; GitHub Pages is the real environment now.
