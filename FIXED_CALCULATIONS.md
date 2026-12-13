# Calculation fixes

The web and Python engines support two calculation modes. The original workbook in `spec/` and its reference results are retained for comparison.

| Mode | Behavior |
|---|---|
| `workbook-v5` (default) | Preserves the implemented workbook formulas, including documented workbook errors. |
| `corrected-v1` | Applies the workbook corrections summarized below. |

Select **Calculation mode** under Base inputs in the web app. In Python, use `calculate({"MODEL_BEHAVIOR": "corrected-v1"})`. Scenario files save the selected mode. The web-port fixes below apply in both modes because they restore workbook input dependencies.

## Workbook corrections

| Issue | Workbook location | Correction in `corrected-v1` |
|---|---|---|
| WB-001 | Sheet 2, D62 | Flex-DRI hydrogen Scope 1 uses its own hydrogen quantity rather than another variant's result. |
| WB-002 | Sheet 3, D8/D57 | ESF electricity cost uses the selected conventional or green electricity price. |
| WB-003 | Sheet 5, DR-grade oxygen row referencing sheet 12 I273 | Oxygen cost and emissions use normal cubic metres rather than a mass in kilograms. |
| WB-004 / WB-005 | Sheet 5, electrode rows; Model Inputs & Outputs B110 | EAF electrode Scope 1 uses B110, in kg CO₂/kg, instead of an electrode price or a blank cell. |
| WB-006 | Sheet 5, hot-metal EAF lime row; sheet 12 D389/D390 | Burnt lime uses lime mass rather than combined lime and doloma mass. |
| WB-008 | Sheets 11/14; inputs B54/B62 | ESF enthalpy uses the ESF feed-temperature selection independently of the EAF selection. |
| WB-009 | Sheet 1, D157/D159 | BF hydrogen-injection scrap and limestone use their material prices, B86 and B87. |
| WB-011 | Sheet 12, carbon balance and DRI off-gas enthalpy | Natural-gas carbon reduces additional carbon injection, DRI steel carbon follows B26, and CO from DRI carbon contributes to output enthalpy. |
| TS-003 | Sheet 2, D5 | BF-grade DRI uses the BF-grade pellet price B84 rather than the sinter price B83. The workbook shares this reference error. |

WB-011 interprets the 30 kg/t target as total carbon input, consistent with the workbook's written equations. Model-owner confirmation of this interpretation remains outstanding.

## Web-port corrections

| Issue | Source formulas | Correction in both modes |
|---|---|---|
| TS-001 | Sheet 6, A26:C26 and column K | Capacity B11, production B12, lifetime B13, and hourly wage B5 now affect CAPEX, maintenance, and labour. |
| TS-002 | Sheet 12, steel enthalpy and retained-carbon formulas | Steel iron and carbon quantities follow B26 instead of fixed 999 kg Fe and 1 kg C values. |

The shared iron-enthalpy change cancels through the existing scrap-EAF heat-loss calibration. The corrected carbon terms can change results.

## Remaining limitations

WB-007 and WB-010 have no identified exposed output impact under the current inputs. WB-012 concerns labels and unused cells. ESF heat losses, shaft-furnace energy, hydrogen-production assumptions, pellet terminology, and inactive or display-only controls remain documented limitations rather than newly chosen assumptions.

Detailed evidence and issue histories are in the [web issue register](decarbsteel-web/KNOWN_MODEL_ISSUES.md) and [Python issue register](decarbsteel-python/docs/known_issues.md).

## Validation and numerical effects

The calculation-fix revision passed 556 web tests and 862 Python tests, including the nine-scenario Excel harness, targeted formula regressions, and Python/TypeScript comparisons in both modes. The Excel harness checks 2,385 metrics at its original 0.5% tolerance. Default `workbook-v5` results are unchanged.

At default inputs, `corrected-v1` changes 27 of 53 pathways. Examples of production-cost changes are approximately −$1.88/t for Scrap-EAF, −$6.09/t for DR-grade DRI-EAF, and +$3.64/t for BF(H₂)-BOF. Other inputs can change these effects.

Excel and LibreOffice recalculation was unavailable during the correction review. The corrections were checked against source formulas and engineering identities, not independently validated by the model authors. Both modes retain documented model assumptions and limitations.
