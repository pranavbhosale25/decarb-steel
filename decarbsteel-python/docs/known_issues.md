# Known issues and compatibility register

The Python library preserves the current TypeScript model. Numerical parity is not evidence that every assumption or workbook formula is scientifically correct. No scientific correction is applied silently: the default `workbook-v5` mode reproduces the workbook, and the optional `corrected-v1` mode (`model_behavior` input) applies the corrections summarised in [FIXED_CALCULATIONS.md](../../FIXED_CALCULATIONS.md).

## Existing workbook findings

These entries summarize the existing [project issue register](../../decarbsteel-web/KNOWN_MODEL_ISSUES.md), not a new independent audit of every Excel cell. The equivalent Python implementation is in `src/decarbsteel/sheets/`.

| ID | Source area | Preserved behavior | Python module |
|---|---|---|---|
| WB-001 | Sheet 2 D62 -> D47 | DRI Flex Scope 1 references another variant's hydrogen quantity | `sheet02_direct_reduction.py` |
| WB-002 | Sheet 3 D8/D57 | ESF always uses conventional electricity price; green still changes Scope 2 | `sheet03_esf.py` |
| WB-003 | Sheet 12 I273 and Sheet 5 oxygen row | DR-grade EAF oxygen uses a mass calculation as an Nm3 quantity | `sheet12_eaf_mass_energy_balance.py`, `sheet05_eaf.py` |
| WB-004 | Sheet 5 pig-iron electrode row -> MIO B303 | Blank electrode Scope 1 cell yields zero | `sheet05_eaf.py` |
| WB-005 | MIO B110 and electrode rows | Stated factor ignored; other EAF blocks derive Scope 1 from electrode price | `sheet05_eaf.py` |
| WB-006 | Sheet 5 D389/D390 | Hot-metal EAF burnt-lime row uses total flux | `sheet05_eaf.py` |
| WB-007 | Sheet 10 rows 91 to 131 | Both grades use BF-grade carbon fraction in reducing-gas split | `sheet10_dri_mass_energy_balance.py` |
| WB-008 | Sheets 11/14, MIO B54/B62 | ESF hot enthalpy temperature is driven by EAF hot/cold selector | `sheet11_esf_mass_energy_balance.py`, `sheet14_enthalpy.py` |
| WB-009 | Sheet 1 rows 157/159 | BF hydrogen-injection costs use sinter/scrap emissions factors as prices | `sheet01_blast_furnace.py` |
| WB-010 | Sheet 8 B91/B92 -> Sheet 5 C33 | Hydrogen scale references electrode quantity; no exposed variable-output effect identified | `sheet08_hydrogen_production.py` |
| WB-011 | Sheet 12 carbon/off-gas balance | Scrap injected carbon does not subtract NG carbon; DRI CO enthalpy treatment incomplete | `sheet12_eaf_mass_energy_balance.py` |
| WB-012 | Sheet 13 D10/D11 | Misleading unused/active cell names; active iron balance preserved | `sheet13_bof_mass_balance.py` |

`corrected-v1` corrects WB-001 to WB-006, WB-008, WB-009 and WB-011; `workbook-v5` (the default) preserves them all. WB-007 was found to have no output impact, because both grades' carbon fractions reduce algebraically to B42. See [FIXED_CALCULATIONS.md](../../FIXED_CALCULATIONS.md).

MIO means `Model Inputs & Outputs`. B96/B111/B115/B130 source labels were previously inferred and require author confirmation. They remain read-only display snapshots, not authoritative recomputed result fields.

## Additional findings during the Python port

### TS-001: Editable controls can be numerically inactive

Confirmed by reading `resolveInputs.ts` and by one-input TypeScript conformance scenarios. Ten editable controls are not read by the engine:

- B4/B5: annual/hourly wages. Sheet 6 uses a fixed hourly wage of 31.82 instead.
- B11/B12/B13: annual capacity, annual production, plant lifetime. Sheet 6 retains fixed scaling and 40-year maintenance lifetime.
- B17: green-power premium. Change B95, the actual green electricity price, instead.
- B22/B23: DR-pellet price/emissions premiums. Change B85/B125 directly instead.
- B35/B46: DRI type in BF and hydrogen preheating selector. Alternatives are already computed exhaustively; no individual pathway changes.

Status: B5/B11/B12/B13 fixed in December 2026 (both calculation modes): the workbook reads them in '6. Production Cost', so they are now live in TypeScript and Python. The remaining six (B4, B17, B22, B23, B35, B46) stay inactive, as in the workbook, and still receive an input notice, result diagnostic, and WARNING when changed.

### TS-002: EAF steel enthalpy retains 999 kg Fe after steel-carbon changes

Confirmed in `sheet12-eafMassEnergyBalance.ts`: scrap `massSteelStream = 999`; DRI and hot-metal output enthalpies also use `999 / MW.fe`. The surrounding comment identifies the intended scrap expression as `basis * (1 - pctCInSteel)`, but only the default 0.1% carbon yields 999 kg.

Potential impact: changing B26 alters the mass balance and carbon enthalpy, but Fe enthalpy remains pinned to the default. Scrap electricity is recalibrated to 470 kWh/tLS; the residual heat-loss adjustment is reused downstream, so effects can be masked or redistributed.

Status: fixed in December 2026 (both calculation modes). The Excel review confirmed a port defect: workbook F134/F279/F408/F537 = D7 and F135/F280/F409/F538 = D8 are live, as are D354/D483 (steel carbon in the hot-metal and pig-iron blocks). All four EAF blocks now share one steel-enthalpy function. The DRI block's typed-in 1 kg (D223) is a genuine workbook inconsistency and is corrected only in `corrected-v1` (WB-011).

### TS-003: BF-grade DRI base is priced using the sinter price

Confirmed in `sheet02-directReduction.ts`, `computeDriBase`: BF-grade DRI uses `sinteredOrePrice` (MIO B83), while the separately available `bfGradePelletPrice` (B84) is not used for that row. Its emissions calculation uses the BF-grade pellet factor. DR-grade DRI uses the separate DR-grade pellet price.

Status: the Excel review confirmed that the workbook itself has this reference (Sheet 2 D5 = B83), so `workbook-v5` preserves it and `corrected-v1` uses B84.

### WB-013: ESF and EAF use unequal heat-loss assumptions

Confirmed in both engines: Sheet 11 `HEAT_LOSSES_KWH = 0`. Sheet 12 instead calibrates an absolute loss to a 470 kWh/tLS scrap target and applies it to other EAF blocks. This is not a universal 36% loss parameter: the apparent percentage depends on the balance and chosen basis.

Status: preserved model assumption, not proven numerical coding error. A sourced ESF heat-loss estimate and uncertainty range are needed for a fairer pathway study. The library emits an explanatory notice. Do not insert an arbitrary matching percentage.

### LIMIT-001: Shaft energy is not a route-specific reduction optimization

B41 changes DRI composition and downstream furnace balances, but one metallization value applies across all destinations. The NG/H2 split depends on carbon fraction and Flex mixture, not a fully coupled ore/metallization energy model. Sheet 2 also uses a fixed 105 kWh/tDRI electricity contribution. Some H2-preheat quantities do respond to the composition-dependent stoichiometry.

Status: preserved scope limitation. A route-specific metallization and ore chemistry model needs sourced equations and fresh validation. Do not describe the existing input as a complete shaft-energy optimizer.

### LIMIT-002: Not every theoretical combination is returned as a pathway

The source exposes 53 rows. For example, the DR-grade DRI-ESF-BOF family ends with row 60 hydrogen preheating and has no separate DR-grade Flex-DRI-ESF-BOF exhaustive row. The DR-grade Flex process itself is calculated. Header rows 20/23/36/49 are not pathways. Some harness prose still says 57 variants; executable reference data contains 53.

Status: preserve exposed rows rather than invent new output rows. New combinations require explicit registry, sizing, label, and test decisions.

### LIMIT-003: Hydrogen production submodels are partly fixed assumptions

Sheet 8 returns fixed SMR/electrolysis costs and emissions from the TypeScript source, with a live electrolysis green-electricity Scope 2 factor. It is not a full input-responsive hydrogen plant-cost model. Changing general energy prices does not necessarily recalculate its fixed cost estimates.

Status: preserved; explicitly covered in conformance tests. Extending these costs requires returning to the full workbook/source methodology.

### LIMIT-004: Ore-grade labels can be confused with elemental Fe assay

The source's fixed grade constants are named `reductionDegree` (0.9158 and 0.95), but Sheet 10 uses them as a feed-mass fraction divided by the Fe2O3 molecular weight before computing metallic Fe and residual FeO. They are not the user-set metallization B41, nor should they be entered as an elemental Fe assay without a chemistry conversion. Some introduction wording describes 91.58%/95% as mass Fe, which is inconsistent with that equation's Fe2O3 treatment.

Status: preserve arithmetic; terminology and intended pellet composition need confirmation by the model authors. Future custom ore specifications should distinguish elemental Fe, iron oxides, gangue composition, and metallization explicitly.

## Earlier TypeScript fixes retained

PORT-001: all 18 equipment configurations use live sizing, not frozen default totals. PORT-002: BF and DRI capture rates remain independent. PORT-003: on-site H2 contributes to plant Scope 1/2; purchased H2 contributes to Scope 3. Focused Python regression tests reproduce the existing input-dependency checks.

## Test boundaries

The Excel harness uses 0.5% relative tolerance and an absolute error limit of 0.005 when the expected value is zero. Its nine scenarios do not exercise every control. Full-tree TypeScript comparison uses `rel=1e-12`, `abs=1e-9` across 294 scenarios covering both calculation modes. It detects porting drift, not errors shared by both implementations. Sheet 14 I303 underflow in the harness evaluator is compensated by the existing reference; the true coefficient is preserved in Python.

Only DRI fraction closure and BOF iron closure are reported as numerical balance checks. Other process energy/carbon balances are not independently certified. Invalid/singular inputs fail explicitly, but feasible industrial operation is not guaranteed just because a calculation is finite.

## Correction policy

Confirm the affected source formulas and units, document a proposed correction and numerical effect, add independent references and regression cases, bump the model behavior version, and retain an explicit reproducibility path for this compatibility baseline. Do not update a reference fixture merely to hide a discrepancy. Public release also requires confirmation of redistribution terms.
