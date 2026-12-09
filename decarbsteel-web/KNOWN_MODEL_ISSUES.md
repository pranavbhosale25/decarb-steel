# Known Model Issues

This document records known mistakes, questionable references, and fidelity constraints in decarbSTEEL Version 5 and its web implementation.

The validated Excel workbook is currently the fidelity target. Therefore, a formula that appears incorrect in the source workbook is generally reproduced by the web engine instead of silently corrected. This keeps results comparable with the workbook, but it also means that some known workbook behavior remains visible in calculated results.

## Status definitions

- **Preserved:** The web engine intentionally reproduces the source workbook behavior.
- **Fixed in web port:** The web implementation previously had a defect, but it has been corrected and regression-tested.
- **No output impact:** The questionable cell is unused or does not feed an exposed model result.
- **Needs review:** The behavior is documented, but a model owner should decide whether a future corrected-model mode should change it.
- **Corrected in `corrected-v1`:** The default `workbook-v5` calculation mode still reproduces the workbook; the optional `corrected-v1` mode applies a correction. See [FIXED_CALCULATIONS.md](../FIXED_CALCULATIONS.md).

## Source workbook issues preserved for fidelity

### WB-001: DRI Flex Scope 1 references another variant

- **Workbook area:** Sheet 2, Direct Reduction, cell D62
- **Issue:** The DRI Flex row takes its Scope 1 hydrogen value from D47, which belongs to the H2 Electricity Preheat variant. The surrounding Scope 2 and Scope 3 formulas use the DRI Flex quantity.
- **Impact:** Scope 1 emissions for affected DRI Flex pathways can reflect another variant's hydrogen quantity.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet02-directReduction.ts`](src/engine/sheets/sheet02-directReduction.ts)

### WB-002: ESF green electricity does not use the green electricity price

- **Workbook area:** Sheet 3, Electric Smelting Furnace, cells D8 and D57
- **Issue:** The ESF electricity price is a direct reference to the conventional electricity price. Unlike the other electricity calculations, it does not condition the price on the Green Electricity input.
- **Impact:** Selecting green electricity changes ESF Scope 2 emissions but does not change the ESF electricity cost.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet03-esf.ts`](src/engine/sheets/sheet03-esf.ts), [`src/engine/inputSensitivity.test.ts`](src/engine/inputSensitivity.test.ts)

### WB-003: DR-grade EAF oxygen quantity uses a mass formula but is labeled as Nm3

- **Workbook area:** Sheets 5 and 12, DR-grade DRI-direct EAF calculation, cell I273
- **Issue:** The oxygen quantity is calculated as moles of O2 multiplied by the O2 molar mass. That produces a mass value, while the cell is treated as Nm3. Other EAF blocks use the ideal-gas volume conversion.
- **Impact:** Oxygen cost and Scope 3 emissions for the DR-grade DRI-direct EAF family can be based on inconsistent units.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet05-eaf.ts`](src/engine/sheets/sheet05-eaf.ts), [`src/engine/sheets/sheet12-eafMassEnergyBalance.ts`](src/engine/sheets/sheet12-eafMassEnergyBalance.ts)

### WB-004: Pig-iron EAF electrode Scope 1 references a blank cell

- **Workbook area:** Sheet 5, Electric Arc Furnace, pig-iron block; Model Inputs & Outputs cell B303
- **Issue:** The pig-iron block references blank cell B303 for the electrode Scope 1 factor instead of using the same factor as the other EAF blocks.
- **Impact:** Electrode Scope 1 emissions are zero for the pig-iron EAF block.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet05-eaf.ts`](src/engine/sheets/sheet05-eaf.ts)

### WB-005: EAF electrode Scope 1 input is ignored

- **Workbook area:** Model Inputs & Outputs cell B110 and EAF/BOF electrode rows
- **Issue:** The workbook does not use the stated electrode Scope 1 input. Most EAF blocks instead divide the electrode price by 1000 and use that result as the Scope 1 factor.
- **Impact:** Editing the stated emissions factor would not affect results. The web interface therefore exposes B110 as read-only and explains the behavior in its tooltip.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1` (B110 is now editable and used only in that mode), regression-tested
- **Evidence:** [`src/inputs/inputConfig.ts`](src/inputs/inputConfig.ts), [`src/engine/sheets/sheet05-eaf.ts`](src/engine/sheets/sheet05-eaf.ts)

### WB-006: Hot-metal EAF lime quantity uses total flux

- **Workbook area:** Sheet 5, Electric Arc Furnace, hot-metal-from-ESF block, cells D389 and D390
- **Issue:** The Burnt Lime row uses combined doloma and lime flux rather than the separately calculated lime quantity.
- **Impact:** Burnt lime cost and Scope 3 emissions can include doloma mass as well as lime mass.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet05-eaf.ts`](src/engine/sheets/sheet05-eaf.ts)

### WB-007: DRI reducing-gas split always uses the BF-grade carbon fraction

- **Workbook area:** Sheet 10, DRI Mass & Energy Balance, rows 91 through 131
- **Issue:** The natural-gas and hydrogen reducing-gas split references only the BF-grade DRI carbon fraction, including when a downstream pathway uses DR-grade pellets.
- **Impact:** DR-grade pathways inherit part of the BF-grade reducing-gas calculation.
- **Status:** No output impact: both grades' carbon fractions reduce algebraically to the DRI carbon input B42, so the reference cannot change results. Left unchanged
- **Evidence:** [`src/engine/sheets/sheet10-driMassEnergyBalance.ts`](src/engine/sheets/sheet10-driMassEnergyBalance.ts)

### WB-008: ESF enthalpy is partly controlled by the EAF feed-temperature input

- **Workbook area:** Sheets 11 and 14, ESF energy balance
- **Issue:** The ESF feed-temperature input selects the hot or cold branch, but the EAF DRI feed-temperature input controls the actual temperature used inside the ESF hot branch.
- **Impact:** Changing the EAF feed temperature can change ESF energy demand. The ESF temperature input does not independently control the complete ESF enthalpy calculation.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet11-esfMassEnergyBalance.ts`](src/engine/sheets/sheet11-esfMassEnergyBalance.ts), [`src/engine/sheets/sheet14-enthalpy.ts`](src/engine/sheets/sheet14-enthalpy.ts)

### WB-009: BF hydrogen-injection rows use emissions factors as prices

- **Workbook area:** Sheet 1, Blast Furnace, rows 157 and 159
- **Issue:** Row 157 uses the Sinter Scope 3 factor as a material price. Row 159 uses the Scrap Scope 3 factor as a material price.
- **Impact:** Variable cost for the hydrogen-injection blast-furnace pathway can contain values whose units and meaning do not match a material price.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet01-blastFurnace.ts`](src/engine/sheets/sheet01-blastFurnace.ts)

### WB-010: Hydrogen production scale references an unrelated electrode quantity

- **Workbook area:** Sheet 8, Hydrogen Production, cells B91 and B92
- **Issue:** B91 references Sheet 5 cell C33, which is the fixed electrode quantity of 2 kg/tLS, even though B91 is used in a hydrogen-production scaling calculation.
- **Impact:** No exposed output impact has been identified in the web port. The relevant cost and emissions values are input-invariant constants in the current interface.
- **Status:** Preserved, no output impact, needs review
- **Evidence:** [`src/engine/sheets/sheet08-hydrogenProduction.ts`](src/engine/sheets/sheet08-hydrogenProduction.ts)

### WB-011: EAF carbon and off-gas enthalpy formulas omit expected terms

- **Workbook area:** Sheet 12, EAF Mass & Energy Balance
- **Issue:** The scrap-only block does not subtract natural-gas carbon when calculating injected carbon. In the DRI block, CO from DRI carbon is included in total off-gas mass but is not separately included in output enthalpy.
- **Impact:** Carbon purchase quantities and EAF electricity demand may not follow a fully consistent mass and energy treatment.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested. The natural-gas carbon subtraction reads the 30 kg/t target as total carbon input and should be confirmed by the model owners
- **Evidence:** [`src/engine/sheets/sheet12-eafMassEnergyBalance.ts`](src/engine/sheets/sheet12-eafMassEnergyBalance.ts)

### WB-012: BOF balance contains mislabeled and unused cells

- **Workbook area:** Sheet 13, BOF Mass Balance, cells D10 and D11
- **Issue:** D10 is labeled as an iron fraction but references the carbon-content input and is unused downstream. D11 has a silica-related variable name but references the scrap iron fraction and feeds the iron balance.
- **Impact:** D10 has no result impact. D11 appears to calculate the required value despite the misleading name.
- **Status:** D10 omitted from the web engine; D11 behavior preserved
- **Evidence:** [`src/engine/sheets/sheet13-bofMassBalance.ts`](src/engine/sheets/sheet13-bofMassBalance.ts)

## Web-port issues that have been fixed

### PORT-004: Plant financial inputs were frozen (TS-001)

- **Issue:** Annual capacity (B11), annual production (B12), plant lifetime (B13) and hourly wage (B5) were hard-coded at their defaults. The workbook's '6. Production Cost' sheet reads all four live (A26:C26 and column K).
- **Resolution:** Production cost now uses the live values in both calculation modes, and invalid values produce an error message. B4 (annual wage) remains unused, as in the workbook.
- **Status:** Fixed in web port and Python, regression-tested
- **Evidence:** [`src/engine/sheets/sheet06-productionCost.ts`](src/engine/sheets/sheet06-productionCost.ts), [`src/engine/calculationFixes.test.ts`](src/engine/calculationFixes.test.ts)

### PORT-005: EAF steel composition was pinned to the default carbon content (TS-002)

- **Issue:** The EAF energy balances used 999 kg Fe and 1 kg C per tonne of steel, and the hot-metal and pig-iron blocks retained 1 kg C, regardless of B26. The workbook reads D7/D8 (and D354/D483) live.
- **Resolution:** All four EAF blocks share one steel-enthalpy function driven by B26, in both calculation modes.
- **Status:** Fixed in web port and Python, regression-tested
- **Evidence:** [`src/engine/sheets/sheet12-eafMassEnergyBalance.ts`](src/engine/sheets/sheet12-eafMassEnergyBalance.ts), [`src/engine/calculationFixes.test.ts`](src/engine/calculationFixes.test.ts)

### PORT-001: Production cost was frozen to baseline quantities

- **Issue:** Earlier versions stored configuration-level CAPEX and labor totals copied from the default workbook scenario. Those totals did not always respond when a user changed an equipment-sizing input.
- **Observed impact:** Production-cost row 9 was approximately 12 percent wrong when pig-iron share changed, while the fidelity harness still passed. Other affected areas included carbon capture, DRI share, ESF-fed pathways, and rows 4 and 9.
- **Resolution:** All 18 configurations are now calculated from live rates and sizing quantities.
- **Status:** Fixed in web port, regression-tested
- **Evidence:** [`src/engine/sheets/sheet06-productionCost.ts`](src/engine/sheets/sheet06-productionCost.ts), [`src/engine/inputSensitivity.test.ts`](src/engine/inputSensitivity.test.ts)

### PORT-002: BF and DRI carbon-capture rates were cross-wired

- **Issue:** The blast-furnace capture rate was reused for a DRI route. Both inputs default to 0.9, which hid the defect under default settings.
- **Resolution:** The rates are now independent and sensitivity tests verify that each affects only its intended routes.
- **Status:** Fixed in web port, regression-tested
- **Evidence:** [`src/engine/inputSensitivity.test.ts`](src/engine/inputSensitivity.test.ts), [`src/engine/types.ts`](src/engine/types.ts)

### PORT-003: On-site hydrogen emissions were assigned to Scope 3

- **Issue:** An earlier implementation blended on-site and off-site hydrogen emissions into one Scope 3 value. The fidelity scenarios all used zero percent on-site production, so the defect was not detected by the harness.
- **Resolution:** On-site production is now assigned to plant Scope 1 and Scope 2. Purchased hydrogen remains Scope 3.
- **Status:** Fixed in web port, regression-tested
- **Evidence:** [`src/engine/sheets/sheet07-hydrogenOptions.ts`](src/engine/sheets/sheet07-hydrogenOptions.ts), [`src/engine/inputSensitivity.test.ts`](src/engine/inputSensitivity.test.ts)

## Workbook issue found during the Python port

### TS-003: BF-grade DRI pellets are priced as sintered ore

First recorded as a TypeScript issue in the Python register; the Excel review showed the workbook has the same reference.

- **Workbook area:** Sheet 2, Direct Reduction, cell D5
- **Issue:** 'Pelletized Iron Ore - BF Grade' takes its price from B83 (Sintered Ore) rather than B84 (BF-grade pellets). Both default to 163.2, so the difference appears only when one is edited.
- **Status:** Preserved in `workbook-v5`; corrected in `corrected-v1`, regression-tested
- **Evidence:** [`src/engine/sheets/sheet02-directReduction.ts`](src/engine/sheets/sheet02-directReduction.ts)

## Fidelity harness limitations and exceptions

### TEST-001: Scenario coverage does not prove every input dependency

The fidelity harness contains 9 scenarios covering 53 pathway rows and 5 reported metrics, for 2,385 metric comparisons. It uses a 0.5 percent relative tolerance. Because the scenarios vary only a subset of model inputs, a formula can match every harness scenario while still failing when an untested input changes.

Input-sensitivity tests complement the harness by checking which pathway configurations respond when important inputs move.

- **Evidence:** [`src/engine/fidelityHarness.test.ts`](src/engine/fidelityHarness.test.ts), [`src/engine/inputSensitivity.test.ts`](src/engine/inputSensitivity.test.ts), [`../spec/decarbSTEEL_Fidelity_Harness.json`](../spec/decarbSTEEL_Fidelity_Harness.json)

### TEST-002: The workbook evaluator underflows one enthalpy coefficient

The Python `formulas` library reads values smaller than approximately `1e-10` as zero. Sheet 14 cell I303 contains `1.54356514e-19`, so the harness-generation process injects the true value explicitly. The web engine also hardcodes this coefficient.

This is an evaluator compatibility issue, not evidence that the workbook coefficient itself is wrong.

- **Status:** Compensated in the harness and web engine
- **Evidence:** [`../spec/decarbSTEEL_Fidelity_Harness.json`](../spec/decarbSTEEL_Fidelity_Harness.json), [`src/engine/sheets/sheet14-enthalpy.ts`](src/engine/sheets/sheet14-enthalpy.ts)

## Documentation follow-ups

The labels for cells B96, B111, B115, and B130 were blank in the input inventory and were inferred from formula context. They are currently read-only derived values. A model owner should confirm the displayed labels against the intended workbook terminology.

- **Evidence:** [`src/inputs/inputConfig.ts`](src/inputs/inputConfig.ts)

## Validation policy

When changing any preserved workbook behavior:

1. Confirm the original Excel formula and its downstream dependencies.
2. Decide whether the web application remains an exact workbook port or introduces a separately identified corrected-model mode.
3. Add a focused regression test for the changed behavior.
4. Re-run `npm test`, `npm run lint`, and `npm run build`.
5. Record the decision and update the relevant issue status in this document.

