# Calculation coverage and units

The implemented scope is the full existing TypeScript calculation engine. It runs without Excel, Node, a browser, or internet access. Node is used only to compare source results during development.

## Coverage inventory

Each sheet module retains arithmetic, literal precision, source function names in docstrings, and relevant original cell comments. Filenames correspond directly to `decarbsteel-web/src/engine/sheets/`.

| Sheet | Python module | Boundary and returned calculations | Output basis |
|---|---|---|---|
| 1 | `sheet01_blast_furnace` | Conventional BF, CCS, scrap/DRI burden, hydrogen injection; material rollups and carbon credit | t hot metal |
| 2 | `sheet02_direct_reduction` | BF/DR-grade base plus NG, NG-CCS, H2 with electricity/NG/H2 preheat, Flex | t DRI |
| 3 | `sheet03_esf` | Smelting electricity, fluxes, carbon/electrodes, upstream DRI cost/emissions | t hot metal |
| 4 | `sheet04_bof` | Scrap, refining inputs, and upstream hot-metal contributions | t liquid steel |
| 5 | `sheet05_eaf` | Scrap-only, pig iron, direct DRI, and ESF hot-metal refining with upstream inputs | t liquid steel |
| 6 | `sheet06_production_cost` | Four selectable CAPEX cases, fixed ESF/CCS rates, live sizing of 18 configurations, maintenance and labor | USD/t liquid steel |
| 7 | `sheet07_hydrogen_options` | Purchased/on-site mix, cost and emissions bounds, custom inputs, scope allocation | kg supplied H2 |
| 8 | `sheet08_hydrogen_production` | Source fixed SMR/CCS/electrolysis assumptions, electrolysis green-power Scope 2 | kg on-site H2 |
| 9 | `sheet09_bf_operational_constraints` | Burden regressions, mass conversions, nearest H2 allowance, MAX sentinels | Source constraints per t hot metal |
| 10 | `sheet10_dri_mass_energy_balance` | Both DRI compositions, yield, NG/H2/Flex split, shaft preheat | Fractions; kg/t DRI; source ore basis |
| 11 | `sheet11_esf_mass_energy_balance` | DRI demand, Fe/Si/carbon/slag/flux streams, enthalpy, electricity | kg and kWh per t hot metal |
| 12 | `sheet12_eaf_mass_energy_balance` | All five charge blocks, slag/flux, oxygen, carbon/off-gas, electricity and scrap loss calibration | kg, Nm3, kWh per t liquid steel |
| 13 | `sheet13_bof_mass_balance` | Scrap/hot-metal quantities from iron balance | kg/t liquid steel |
| 14 | `sheet14_enthalpy` | Source critical-path integrated heat capacities, piecewise Fe transitions, exact small coefficient | Source molar enthalpy conventions |

Supporting coverage: molecular weights, hot-metal composition, all material price/emission factors, pathway registry, material cost/emission aggregation, input resolution, six DRI variant assembly, pathway-to-production-cost configuration mapping, and Scope 1 carbon pricing are implemented. `_engine.py` preserves source evaluation order. `_resolve.py` is the private source-key adapter.

The result has 13 process groups, including 18 production-cost configurations, and 53 pathway rows. All seven principal route families and available subvariants are preserved. Rows 20/23/36/49 are headings, not pathways. A theoretical extra DR-grade Flex-ESF-BOF result is not invented where the source has no exposed row.

## Physical and financial conventions

- `tLS`/`tls`: metric tonne of liquid steel; `tHM`/`thm`: metric tonne of hot metal. One tonne is 1,000 kg. DRI and hot-metal results must not be added directly to liquid-steel metrics without source mass-flow scaling.
- Final pathway emissions: kg CO2/tLS, separated into Scopes 1/2/3. These are the source model's CO2 conventions, not a newly validated full CO2-equivalent life-cycle inventory.
- Final costs: USD/tLS. The source CAPEX options use inflation-adjusted 2022 rates. Other material/energy assumptions are retained from the source; a harmonized currency year for every input is not established. No currency conversion or price-year escalation is added.
- Production cost includes variable operating cost, levelized CAPEX, maintenance, labor, and carbon price applied to Scope 1 only. Carbon price in USD/tCO2 multiplies kg CO2/tLS divided by 1,000.
- Sheet 6 retains `CAPEX_SCALE = 0.0275`, fixed hourly wage 31.82, and 40-year maintenance lifetime. These are source assumptions, not settings derived from the inactive lifetime/capacity/salary controls.
- Electricity is kWh; natural gas quantities retain the relevant source tonne/MMBtu basis. Source `MJ_PER_MMBTU` constants and molecular-weight conversions are retained. Enthalpy differences in the furnace balances are converted to kWh by division by 3,600; the legacy constant name `J_TO_KWH_DIVISOR` is misleading because these balance totals use kJ, not J.
- Nm3 oxygen follows the source's normal-volume conversion, except the documented DR-grade EAF oxygen inconsistency. Do not infer that every source quantity with Nm3 in its name has passed independent dimensional validation.
- Process cost rollups have keys `variable_cost`, `scope1`, `scope2`, `scope3`; their basis is the process listed above. Hydrogen keys explicitly state per kg. Composition fractions are dimensionless. Furnace mass keys use kg unless the name explicitly specifies tonnes.
- Public ESF electricity keys inherited from the source may say `kwh_per_tls` although the physical basis is tHM. The `esf_dri_basis_tons_per_tls` private sizing key likewise represents tDRI/tHM. They are scaled through hot-metal demand downstream. Refer to the process registry, not just legacy suffixes.

No default region, operating year, fleet, transport system, inventory boundary beyond the existing source, or industrial feasibility envelope is invented.

The fixed DRI grade constants 0.9158/0.95 are used by the source as Fe2O3-bearing feed fractions, despite the internal name `reductionDegree`. They are not B41 metallization or an elemental Fe assay. See LIMIT-004 in the issue register before designing custom pellet inputs.

## Implemented balance diagnostics

DRI mass fractions sum to one for BF and DR grades: tolerance `1e-10`, unit mass fraction. BOF iron closure compares iron entering from hot metal and scrap with `1000 * (1 - steel_carbon_fraction)`: tolerance `1e-7`, kg Fe/tLS. Tests deliberately perturb a returned DRI fraction to verify warning behavior.

The source omits or inconsistently treats some EAF carbon/off-gas and enthalpy terms. Full total-mass, carbon, and energy residual validation is not claimed. Known exceptions remain visible in [the issue register](known_issues.md).

## Workbook areas not rewritten

Sheet 14's full roughly 883-cell reference sheet is not implemented as a general enthalpy calculator: the source evaluates only the roughly 15 critical-path cells and fixed values needed downstream. The full detailed Sheet 8 plant-sizing formulas are not reconstructed from the source's fixed output assumptions. Unconsumed display/plot cells, layout formulas, chart filtering, and unrelated reference calculations remain outside the engine. The original workbook remains the reference for those areas.

## Verification references

The packaged `data/source_manifest.json` identifies exact SHA-256 hashes for source engine modules, input configuration, the workbook, introduction, and harness. Python defaults/catalog and the complete scenario are checked against the actual TypeScript input definitions. The harness is read directly from `spec/`; no expected numerical fixture was generated by the Python engine.

Tests cover all 2,385 published Excel metrics at the original tolerance, full intermediate/output trees in 294 TypeScript scenarios covering both calculation modes at `rel=1e-12, abs=1e-9`, existing input-coupling regressions, financial identities, validation, serialization, immutable snapshots, replay fingerprints, and optional adapters. See [verification](verification.md) for the actual execution record.
