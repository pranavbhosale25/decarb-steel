# Configurable CCS: changes and local use

## Short change summary

- Sheet 1, Blast Furnace: added editable capture electricity and non-electric operating cost, defaulting to 390 kWh/tCO2 and $12.90/tCO2 captured. Replaces the constants in C30 and D31; updates capture cost and Scope 2 calculations.
- Sheet 2, Direct Reduction: added the same shared controls for NG-DRI capture with both pellet grades. Replaces the constants in C23/C87 and D24/D88; changes flow through the downstream CCS pathways.
- Sheet 6, Production Cost: added the existing BF capture-rate, BF off-gas-share and DRI capture-rate controls to the process page. Clarified operating costs versus capital sizing; capital, maintenance and labour formulas remain unchanged.
- Main inputs: added a Carbon capture group under Advanced inputs and moved the existing DRI capture-rate control into it. Both new assumptions are shared across BF and DRI capture.
- Scenario files and validation: included both new inputs in import/export, retained defaults for older scenarios, and added handling for invalid CCS values.
- Tooltips: added all relevant workbook locations, corrected Production Cost sheet references, and fixed clipping on desktop and mobile.
- Verification and proposals: retained default results, passed all 546 web tests including 32 new CCS tests, and documented sensitivity analysis and custom-pellet proposals. Those proposed features and Python support for the new CCS inputs are not implemented in this branch.

## Branch and comparison baseline

Branch: `feature/configurable-ccs`, based on GitHub `main` at `68f9671`.

The supplied GitHub repository contained only its license. Commit `c24fe43` imports the existing local web, Python, specification and workshop files without changing the model. Compare subsequent commits with `c24fe43` to review the CCS changes independently of that import. The original project remains outside this checkout.

## Implemented changes

| Area | Existing local model | CCS branch |
|---|---|---|
| Capture electricity | Fixed 390 kWh/tCO2 captured | Editable, default 390 |
| Non-electric capture operating cost | Fixed $12.90/tCO2 captured | Editable, default $12.90 |
| Input location | Constants embedded in calculations | Advanced inputs > Carbon capture; also sheets 1 and 2 in Process model |
| DRI capture-rate input | Process assumptions > CO2 Capture Rate | Carbon capture > DRI CO2 Capture Rate |
| Workbook tooltips | Single location; Production Cost keys could show the wrong sheet | Multiple source locations for shared CCS assumptions; Production Cost keys show sheet 6 and their actual cells |
| Tooltip placement | Long tooltips could extend below the viewport | Tooltips open above the trigger when needed, with bounded height and scrolling when pinned |
| Scenarios | Existing base and advanced controls | Adds both CCS controls to import/export; older files retain the original defaults |
| Invalid direct CCS values | Not applicable to fixed constants | Rejects negative or non-finite values; the web shows an error instead of losing the page |

The two new assumptions are shared across BF and NG-DRI capture, matching the shared constants in the source. Existing BF and DRI capture rates remain independent. No new pathway or standalone capture-unit model has been introduced.

## Calculation mapping

| Parameter | Scenario key | Original workbook locations | Meaning |
|---|---|---|---|
| Electricity requirement | `CCS_ELECTRICITY` | Sheet 1, Blast Furnace: C30; sheet 2, Direct Reduction: C23 and C87 | Replaces the embedded 390; these cells calculate total capture electricity |
| Non-electric operating cost | `CCS_OPERATING_COST` | Sheet 1: D31; sheet 2: D24 and D88 | Replaces 12.9 in the $/tonne to $/kg conversion |
| BF capture rate | `B37` | Model Inputs & Outputs: B37 | Existing fraction captured from the routed stream |
| BF stream availability | `B38` | Model Inputs & Outputs: B38 | Existing fraction of BF off-gas routed to capture |
| DRI capture rate | `B44` | Model Inputs & Outputs: B44 | Existing DRI-route capture fraction |

For captured mass `M` in kg per unit of process output:

```text
Capture electricity = M / 1000 * electricity requirement
Capture electricity cost = capture electricity * selected electricity price
Capture electricity Scope 2 = capture electricity * selected electricity factor
Non-electric operating cost = M / 1000 * operating cost per tonne
```

The existing downstream quantities scale these values to each pathway's tonne of liquid steel. Nine Exhaustive Results rows respond: 7, 9, 15, 25, 31, 38, 44, 51 and 57. All other rows retain their results.

Changing electricity intensity affects variable cost, production cost and Scope 2. Changing non-electric operating cost affects variable and production costs only. Neither changes captured mass, Scope 1, Scope 3, equipment sizing or capital rates.

Sheet 6 continues to calculate capture capital and maintenance costs from captured mass. Its capture-unit rate, G35, remains the original value. Its existing capture-rate and off-gas sizing controls are now accessible on the process page, with an explanation of the distinction between capital and operating costs. The two new operating inputs should not change capital costs at a fixed capture rate.

## Defaults, validation and compatibility

- Retaining 390 and 12.90 reproduces the complete original default calculation, including intermediates, exactly.
- The existing nine-scenario Excel harness remains the reference at the original 0.5% tolerance.
- Regression checks calculate expected cost and Scope 2 changes independently from captured mass for all nine CCS routes. They also cover green electricity, zero capture, zero operating inputs, unaffected routes, unchanged sizing, invalid values and scenario interchange.
- Verification: production build and all 546 tests pass, including 32 new CCS tests. Browser checks cover custom-input recalculation, scenario export/import, invalid-value handling, shared controls on process sheets, correct sheet 6 tooltip references, and tooltip bounds at desktop and small mobile sizes.
- A legacy scenario gets the original CCS defaults and an import report identifying the missing keys. Importing a new scenario into an older web version will ignore the unknown keys, so changed CCS assumptions are not reproduced there.
- The Python package in this branch remains the original port. It does not yet expose these new CCS overrides. Do not use its scenario adapter to reproduce a custom-CCS web run until its catalog and engine have been extended and tested.
- The UI and engine fallback tables have pre-existing small precision differences in some defaults. Legacy scenario compatibility is checked against UI defaults, since imports start from that table. This branch does not alter those other defaults.

## Decisions and boundaries

1. Preserve the original 390 and 12.90 assumptions as defaults, rather than selecting new scientific values.
2. Provide precise numeric entries without an arbitrary scientific upper bound. Values must be finite and non-negative. The existing scenario importer clamps negative entries and reports that action.
3. Use explicit scenario identifiers, rather than claiming that the two new controls are existing Excel input cells. Tooltips identify the formulas containing the original constants.
4. Label $12.90 as non-electric operating cost. Electricity, capture capital and capture maintenance already have separate contributions. A complete CCS cost model with separately validated transport, storage, steam, compression and other components is future work.
5. Preserve the current capture boundaries, capital assumptions, DRI energy assumptions, ESF heat-loss treatment and known workbook quirks. This is an assumption-configurability change, not a newly validated process model.
6. Keep sensitivity analysis and custom pellet specifications as proposals in [sensitivity-and-pellet-specs.md](sensitivity-and-pellet-specs.md).

## Run this branch locally

The feature checkout is:

```text
/Users/pranav.bhosale/ui-decarb-steel/ccs-development
```

The current local checkout shares the already-installed web dependencies through an ignored `node_modules` symlink. No package dependencies were added.

```bash
cd /Users/pranav.bhosale/ui-decarb-steel/ccs-development/decarbsteel-web
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Open `http://127.0.0.1:5174/`. Open Advanced inputs, then Carbon capture. Run the defaults, change one CCS assumption and select Recalculate. Compare a CCS route with its non-CCS counterpart. The same two values are editable on the Blast Furnace and Direct Reduction process pages.

For a fresh checkout, run `npm ci` in `decarbsteel-web` first. For a production-mode preview, run `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4174 --strictPort`.

To inspect the feature changes or return to the imported local baseline:

```bash
git diff c24fe43..feature/configurable-ccs -- decarbsteel-web
git switch --detach c24fe43
# Return after inspecting the baseline:
git switch feature/configurable-ccs
```

The comparison baseline is commit `c24fe43`, which imports the original local project. Pushing source to GitHub and publishing to Cloudflare are separate steps; a local run does not update the hosted site.
