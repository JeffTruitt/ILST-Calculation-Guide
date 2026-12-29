> **Start with `HANDOFF.md`.** It has the current state and next tasks. This file is the original build brief: its goal and design rules still hold, but the repo is now `JeffTruitt/ILST-Calculation-Guide`, and the Snowflake schemas are `APP_ILST_GOLD` / `APP_ILST_DATA` (see `HANDOFF.md`).

# Build brief: ILST Calculation Guide

Paste this file into Claude Code (or keep it at the repo root as `CLAUDE.md`) and ask it to build the app.

## Goal

Build a static web app, the **ILST Calculation Guide**, in a new GitHub repo `JeffTruitt/ilst-calc-guide`, served by GitHub Pages (like `JeffTruitt/ILST-Wireframe`).

The guide explains each ILST calculation and shows the user where to find it and how to test it in four places:
1. the ILST application (inputs and results),
2. Snowflake (with copy-ready SQL),
3. the Excel worked example (inputs),
4. the Excel worked example (results).

**It is a guide, not a comparison tool.** It stores no bank's results and needs no backend. Numbers appear only as labelled examples. The SQL is parameterised, so users see their own results in Snowflake, and the guide works for any environment and any bank's data.

First build: **Securities › Haircut: valuation** only. Every other assumption table appears in the navigation, marked as coming later.

## What's in this zip

| Folder | What it is |
|---|---|
| `design/` | The approved design: one `.dc.html` file per page or shared piece, plus `assets/img/` screenshots. These are design files from Claude's design canvas, not production code. Use them for layout, copy and styling, and rebuild them as plain HTML/CSS/JS. `canvas.json` is just the canvas layout. |
| `content/` | The content as data: `securities-haircut.json` (the six steps), `queries.json` (the Snowflake query library), `assumption-tables.json` (every assumption table by instrument type, for the navigation and filter). |
| `design-system/tokens/` | Console design tokens (colors, type, spacing, fonts). Use these values. |
| `source-data/` | The Excel worked example, the ILST data dictionary and the Demo Acme upload CSVs, for reference. |

## Pages (see `design/`)

- **Step pages 1–6** for each calculation (`Main.dc.html` = step 1, then `Step2Input` … `Step6ExcelResults`):
  1. **What it is**: a plain-language paragraph first, then a flow diagram, the formula, eligibility rules, one labelled example and key terms.
  2. **Input in ILST**: the navigation path, then a real screenshot with numbered markers and a legend table.
  3. **Result in ILST**: the result screens, column meanings and what to check. Screenshot spots are empty until dev screenshots arrive (`screenshot: null` in the JSON).
  4. **Snowflake**: an annotated role/warehouse/database screenshot, then the calculation's queries from the query library (filtered to its group).
  5. **Excel inputs** and 6. **Excel results**: real images of the workbook ranges, each with sheet/range and an explanation.
- **Snowflake queries** page (`SnowflakeQueries.dc.html`): every query in the library, with search.

## Shared pieces (on every page)

- **Left navigation** (`GuideNav.dc.html`):
  - a **Snowflake queries** button at the top;
  - an **Instrument type** filter (default "All instrument types");
  - a flat list of assumption table names: no instrument type headings and no table codes;
  - choosing an instrument type filters the list to that type's tables;
  - in "All", a table shared by several types shows once;
  - an instrument type's note (e.g. LIQ-839 for Loans) shows only when that type is selected;
  - tables with a guide link to it; the others are greyed out.
- **Step tabs** (`StepTabs.dc.html`), plus Previous/Next links.
- **How to test it** panel (`TestRail.dc.html`): a numbered checklist and "If something doesn't tie" tips, from `howToTest` and `ifNoTie`.
- **Query list** (`QueryLibrary.dc.html`):
  - grouped rows, each with a title and purpose;
  - a quick **Copy** button on every row, which copies without opening and shows "Copied";
  - clicking a row opens it to show the SQL, Copy SQL and Open Snowflake;
  - optional search across title, purpose, group and SQL text, with an "x of y queries" count and a no-match message.

## Build notes

- Generate pages from the JSON in `content/` so that adding a calculation means adding one content file plus its images.
- Draw screenshot markers as absolutely positioned circles over the image, using `x` and `y` as percentages of the image's width and height.
- Look and feel: Console design system, i.e. Source Sans 3; navy `#1a2942` and steel `#4682b4` on a `#f0f2f5` canvas, with white cards (8px radius) and tables defined by rules. Use no emoji.
- Make it work at phone width: the navigation stacks above the content, and tables and SQL scroll sideways in their own box.
- **Assumption queries (standing rule):** every assumption (A) query in `queries.json` takes the scenario and version as typed **names** in its `params` CTE: `scenario_name` (e.g. 'Idiosyncratic') and `version_name` (e.g. 'Version 3'), default NULL = all. Never ask the user for an ID or number. The SQL resolves the names itself: `SCENARIONUM` through `APP_ILST_DATA.PROJECT_SCENARIO`, `VERSION_ID` through `APP_ILST_DATA.SETUP_VERSION` ('Version ' || VERSION_NUMBER, as ILST's version picker shows it). `version_name` and `scenario_name` are the first two columns of every A query. See Conventions in `HANDOFF.md`.
- **Field meanings, eligibility and classifications (standing rule):** check the ILST data dictionary first, `C:\Users\JeffTruitt\MDs from Jess 11.26.2026\04-data-architecture\Data Dictionaries\ILST_Data_Dictionary_v1.0.html`, including Appendix A (`#appendix-a`: collateral class codes and their HQLA levels). Use it before the chart of accounts, design docs or inference, and cite it. Buffer eligibility, for example, comes from each instrument's collateral class (a code ending in -Q is HQLA) plus the four position flags, not from the account.
- Copy uses `navigator.clipboard.writeText`.
- The Open Snowflake link goes to the workspace URL in `securities-haircut.json` (it can't pre-fill SQL).

## Open items

- **Table names:** Snowflake schema and table names are placeholders: `<ILST_SCHEMA>`, `<ASSUMPTION_TABLE>`, `<RESULT_TABLE>`, `<WALK_PLAN_TABLE>`. Run the "Find the ILST tables in this database" query (Setup group) in dev and replace them. Column names in queries B, C and "Total haircut per walk row" are guesses and need checking.
- **Step 3 screenshots:** dev screenshots of Results › Monetization and Results › Liquidity walk.
- **Missing table codes:** none given yet for Cash › Other inflow, Securities › FHLB collateral haircut and Securities › Prepayment speed.
- **Repo visibility:** whether the GitHub Pages site is public or private to Empyrean.
