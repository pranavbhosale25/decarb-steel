# Fixed calculations

This file summarises the calculation errors fixed on the `fix/calculation-errors` branch: where each one is in the decarbSTEEL v5 workbook (`spec/decarbSTEEL v5_update.xlsx`), and how the web app and the Python library now handle it. The full background for each issue is in [KNOWN_MODEL_ISSUES.md](decarbsteel-web/KNOWN_MODEL_ISSUES.md) and the Python [known issues](decarbsteel-python/docs/known_issues.md).

## Two calculation modes

The workbook is still the reference model, so its original behaviour is kept and remains the default.

| Mode | Value | What it does |
|---|---|---|
| Original workbook (v5) | `workbook-v5` (default) | Reproduces the Excel workbook exactly, including its formula errors. The Excel fidelity tests check this mode. |
| Corrected formulas (v1) | `corrected-v1` | Applies the workbook corrections in the first table below. |

- **Web:** Base inputs → *Calculation mode*. The results show which mode produced them, and exported scenario files save the mode.
- **Python:** `run(ScenarioDefinition(overrides={"base": {"model_behavior": "corrected-v1"}}))` or `calculate({"MODEL_BEHAVIOR": "corrected-v1"})`.

Fixes to the web port itself (second table) apply in **both** modes, because they make the code match the workbook.

## Workbook formula errors, corrected in `corrected-v1`

| ID | Where in the workbook | What was wrong | Correction |
|---|---|---|---|
| WB-001 | Sheet 2 *Direct Reduction*, D62 | The Flex-DRI hydrogen Scope 1 cell is `=D47`, the result for a different variant (H2-DRI, electricity preheat). | Uses the Flex variant's own hydrogen quantity (C33), as its Scope 2 and Scope 3 cells already do. Only matters when on-site hydrogen share (B70) is above 0. |
| WB-002 | Sheet 3 *Electric Smelting Furnace*, D8 and D57 | ESF electricity price always reads the conventional price (B94). Green Electricity changed ESF emissions but not ESF cost. | Uses `IF(B16, B95, B94)` like every other electricity price. |
| WB-003 | Sheet 5 *EAF* DR-grade oxygen row, via sheet 12 I273 | Oxygen quantity is moles × 32, a mass in kg, but it is priced and counted as Nm³. | Uses the ideal-gas Nm³ value, as the BF-grade block does. |
| WB-004 | Sheet 5, pig-iron EAF electrodes, E215 | Electrode Scope 1 factor points at a blank cell (B303), so it is 0. | Uses the electrode factor B110, like the other EAF blocks. |
| WB-005 | Sheet 5, electrode rows (E8 etc.); *Model Inputs & Outputs* B110 | Electrode Scope 1 factor is the electrode **price** ÷ 1000 (≈ 0.0037). The stated factor B110 = 3.663 kg CO₂/kg is never used. | Uses B110. B110 is now editable in the web app; it only has an effect in corrected mode. |
| WB-006 | Sheet 5, hot-metal EAF burnt lime; sheet 12 D389/D390 | The burnt-lime row reads total flux (lime + doloma, D390) instead of lime (D389), so doloma is bought twice. | Uses the lime mass (D389). |
| WB-008 | Sheets 11 and 14, *Model Inputs & Outputs* B54 / B62 | The ESF feed-temperature input (B54) picks the hot or cold branch, but the hot branch's temperature comes from the EAF input (B62). | The ESF energy balance uses B54 throughout. |
| WB-009 | Sheet 1 *Blast Furnace*, D157 and D159 | In the H2-injection BF, scrap is priced at the sinter Scope 3 factor (B126) and limestone at the scrap Scope 3 factor (B127). | Scrap uses the scrap price (B86); limestone uses the limestone price (B81). |
| WB-011 | Sheet 12 *EAF Mass & Energy Balance*: D91, D228, D359/D488, D223, G286 | (a) Carbon injected to reach the 30 kg/t carbon input ignores the carbon already supplied by natural gas. (b) The DRI block keeps a typed-in 1 kg of carbon in the steel (D223) instead of using B26, unlike the other blocks. (c) CO from DRI carbon is counted in off-gas mass but not off-gas enthalpy. | (a) Subtracts natural-gas carbon from the carbon still to be injected. This reads the 30 kg/t target as total carbon input; model owners should confirm that reading. (b) Uses 1000 × B26. (c) Includes DRI-carbon CO in the off-gas enthalpy. |
| TS-003 | Sheet 2, D5 | BF-grade DRI pellets are priced at Sintered Ore (B83), not BF-grade pellets (B84). Both default to 163.2, so it only shows when one of them is edited. First recorded as a TypeScript issue; the workbook has the same reference. | Uses B84. |

## Web-port errors, fixed in both modes

These were places where the TypeScript (and therefore Python) port did not match the workbook.

| ID | Where in the workbook | What was wrong in the port | Fix |
|---|---|---|---|
| TS-001 | Sheet 6 *Production Cost*, A26:C26 and column K; inputs B5, B11, B12, B13 | Annual capacity, annual production, plant lifetime and hourly wage were hard-coded at their defaults, so editing them did nothing. The workbook reads all four live. | CAPEX per tonne = rate × quantity × B11 ÷ (B12 × B13); maintenance = B3 × CAPEX × B13; labour = man-hours × B5, matching the workbook cells. Zero or negative capacity, production or lifetime now gives a clear error message instead of infinite costs. B4 (annual wage) is still unused, as in the workbook. |
| TS-002 | Sheet 12, D7/D8 → F134/F135, F279/F280, F408/F409, F537/F538; D354/D483 | Steel composition was pinned at the 0.1 % carbon default (999 kg Fe, 1 kg C), so B26 did not reach the EAF energy balances, and the hot-metal and pig-iron blocks always left 1 kg of carbon in the steel. | All four EAF blocks share one steel-enthalpy function using 1000 × (1 − B26) kg Fe and 1000 × B26 kg C. The hot-metal and pig-iron blocks keep 1000 × B26 kg of carbon in the steel. The iron term has no net effect, because the scrap-EAF heat-loss calibration cancels it; the carbon terms do change results. |

## Reviewed but not changed

- **WB-007** (sheet 10, reducing-gas split uses only the BF-grade carbon fraction): no output impact. Both grades' carbon fraction works out to exactly B42, so using either gives the same result.
- **WB-010** (sheet 8, B91 references the electrode quantity): no exposed output impact.
- **WB-012** (sheet 13, D10/D11 labels): a labelling problem, not a calculation error.
- **WB-013 and LIMIT-001 to LIMIT-004** (unequal ESF/EAF heat-loss assumptions, fixed shaft-furnace energy, fixed hydrogen production costs, pellet terminology): model assumptions that need sourced data, not formula corrections.
- **Inputs that still do nothing:** B4, B17, B22 and B23. Each duplicates another input that is the one actually used (B5, B95, B85 and B125). B35 and B46 are display selectors. Python warns when any of them is changed.

## Effect at default inputs

In `workbook-v5` mode, results at default inputs are unchanged: the Excel harness still passes all 2,385 checks.

In `corrected-v1` mode, 27 of the 53 pathways change at default inputs:

| Pathway family | Production cost ($/t) | Total CO₂ (kg/t) |
|---|---|---|
| Scrap-EAF and Pig Iron-EAF | −1.88 | −20.5 |
| DRI-EAF, BF-grade pellets | −3.43 | −27.8 |
| DRI-EAF, DR-grade pellets | −6.09 | −33.8 |
| DRI-ESF-EAF | −2.24 | −7.8 |
| BF(H2)-BOF | +3.64 | 0 |

BF-BOF, BF-DRI-BOF and DRI-ESF-BOF pathways are unchanged at default inputs. With Green Electricity on, the ESF price correction (WB-002) adds up to $6.38/t.

## Verification

- **Web:** 556 tests pass, 42 of them new (`decarbsteel-web/src/engine/calculationFixes.test.ts`). Each correction is checked against the difference its formula predicts. Tests confirm the defaults still reproduce the workbook, and mutation checks confirm reverting a fix makes a test fail. The production build passes. A browser check covered switching modes, recalculating, the error message, scenario export and the mobile layout.
- **Python:** 862 tests pass. That includes node-by-node comparison with the TypeScript engine (tolerance 1e-12) for every scenario in both modes, and the B5/B11/B12/B13/B26 changes. ruff and mypy are clean. The Python model version is now `decarbsteel-v5-typescript-compat-2`.
- **Not verified:** Excel or LibreOffice was not available, so the TS-001 and TS-002 fixes were checked against the workbook's cell formulas, not a recalculated workbook at non-default inputs. The corrected formulas are reviewed engineering corrections; the model authors have not validated them.
