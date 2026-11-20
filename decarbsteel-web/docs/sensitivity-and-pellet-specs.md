# Proposed sensitivity analysis and custom pellet specifications

Status: design proposal, not implemented UI functionality. The CCS inputs described in [ccs-branch.md](ccs-branch.md) are implemented separately.

## What sensitivity analysis should mean here

Sensitivity analysis asks how selected model outputs respond when a specified input changes while other assumptions are held fixed. For example: how does changing capture electricity demand affect production cost and total CO2 for BF-CCS-BOF and NG-DRI(CCS)-EAF?

Start with one-input-at-a-time studies around a saved baseline. A user specifies Low, Mid and High input values and chooses pathways and outputs. The application recalculates the engine, rather than multiplying a final output by a percentage.

Low/Mid/High describe input values, not low/medium/high costs or confidence levels. A lower input does not necessarily produce a lower output. These runs are deterministic scenario tests, not probability distributions or a global uncertainty analysis. One-input-at-a-time studies do not identify interactions, as explained in the [EPA sensitivity-analysis training material](https://archive.epa.gov/epa/measurements-modeling/sensitivity-and-uncertainty-analyses-training-module.html).

## Recommended first web workflow

1. Add a Sensitivity view alongside the regular scenario results. Copy the currently calculated scenario as the study baseline, including its model version. Subsequent form changes mark the study stale until rerun.
2. Select one or several active inputs and the pathways of interest. Show each input's unit, definition, current value and workbook references. Grey out inactive or derived controls, with reasons.
3. Provide exact numeric Low/Mid/High fields. Set Mid to the baseline value; require users to supply defensible Low and High values, with an optional source or rationale. Do not quietly impose the same percentage uncertainty on every parameter. If Mid differs from the baseline, label that difference explicitly.
4. Change one input at a time, holding all others at the saved baseline. For `n` inputs, three-point runs need no more than `1 + 3*n` engine evaluations; reuse any run matching the baseline.
5. Show a value table and a tornado chart for the selected pathway and output. Rank bars by the span of evaluated output changes from the baseline, retaining the actual input values in tooltips. A three-point span is not a guaranteed minimum/maximum across a continuous interval.
6. Offer an optional continuous sweep with a user-selected point count for a response curve. Use the x-axis for the actual parameter value and the y-axis for cost or emissions, with one line per selected pathway. This reveals thresholds or non-monotonic behavior that three points can miss.
7. Export the baseline assumptions, study definition, parameter units, source/range notes, pathway identifiers, model version and full-precision results. Keep this separate from ordinary scenario input exports.

For bounded fractions, a slider can accompany the exact entry field. Use the number field as the authoritative value. A slider is a control for a single value; Low/Mid/High is a study definition, so they serve different purposes. Categorical inputs use named alternatives, rather than a numerical slider or an averaged category.

## Inputs worth studying first

These are priority candidates because they have live calculation dependencies. The list is a proposal, not an assertion that all inputs are equally uncertain or influential.

| Priority | Input | Current key or location | Useful question and conditions |
|---|---|---|---|
| 1 | CCS electricity demand | `CCS_ELECTRICITY`; sheets 1 C30 and 2 C23/C87 | How much does capture energy affect cost and Scope 2? Study only routes with capture. |
| 1 | CCS non-electric operating cost | `CCS_OPERATING_COST`; sheets 1 D31 and 2 D24/D88 | How sensitive is capture-route cost to operating assumptions? |
| 1 | BF capture rate and routed stream share | B37 and B38 | How do captured mass, residual emissions, operating cost and equipment sizing change? Vary separately first; examine interaction later. |
| 1 | DRI capture rate | B44 | How does DRI-route capture affect direct-EAF and ESF-based pathways? |
| 1 | Electricity price | B94 conventional; B95 green | How does the price of the selected electricity supply change pathway cost? Vary the active field. Preserve the documented ESF conventional-price quirk in interpretation. |
| 1 | Electricity emissions factor | B113 conventional; B114 green | How much does electricity supply change total CO2 and the net benefit of capture? |
| 1 | Carbon price | B6 | At which carbon prices do route cost orderings change? The current model prices Scope 1 CO2 only. |
| 1 | Natural gas price | B93, $/tonne | How robust are NG-based routes to gas cost? B91 alone is not the active cost driver in this engine. |
| 1 | Hydrogen price and emissions | B72/B73 and B75/B76, with B71/B74 set to custom | How do H2 supply assumptions change H2-based routes? Configure the appropriate on/off-site method and share, then vary the consumed input. |
| 2 | BF and DR pellet prices | B84 and B85 | How do feedstock price and quality premiums influence route cost? The current grade choice is discrete. |
| 2 | Scrap price and DRI share | B86 and B61 | How does charge composition interact with material economics? Treat a joint charge-price study as a later extension. |
| 2 | Metallization | B41 | Which existing output dependencies respond? The present control is global and shaft reduction-energy demand is not fully coupled to it. Do not present this study as a validated route-specific EAF-versus-ESF optimization. |
| 2 | Maintenance rate | B3 | How much do annual maintenance assumptions affect cost? |
| 2 | Capital-cost cases | PC_B30/B31/B33/B34 | Compare named capital cases. These are categorical studies, not continuous numerical sliders. |

Choose bounds from supplier quotations, project assumptions, source studies or explicitly labelled exploratory cases. Require finite values, ordered Low <= Mid <= High values, valid fraction bounds, and appropriate conditional input selections. Do not claim an engineering-valid domain merely because the form permits a number.

Exclude read-only displays, known inactive controls, and chart-only selectors from numerical sensitivity rankings. In particular, do not use the current wage, plant lifetime/capacity or percentage-premium displays as evidence of calculation responsiveness without first fixing their dependencies. The pellet and ESF downstream selectors choose which already-calculated variants are displayed; compare those variants by identity instead of treating the selectors as continuous parameters.

## Outputs to report

- Production and variable cost in USD/t liquid steel.
- Scope 1, Scope 2, Scope 3 and total CO2 in kg/t liquid steel.
- Absolute changes from the baseline. Percentage changes only when the baseline is nonzero, with an explicit unavailable state otherwise.
- Differences between a selected CCS route and its matching no-capture route under the same assumptions.
- For a future avoided-cost view: incremental cost divided by avoided total emissions in tonnes. Report it only when the comparison reduces emissions; handle zero or negative avoided emissions explicitly.

Do not equate tonnes captured with tonnes avoided: capture electricity can add Scope 2 emissions. For matched CCS/no-CCS comparisons, retain the same pellet profile, charge, supply assumptions and route basis.

## Implementation approach

Keep study orchestration separate from the pure calculation engine. An initial `runSensitivity(baseline, study)` service can call the existing resolver and calculator for each run and return results keyed by pathway row, not by name alone: multiple rows share the same name. Keep chart display filtering separate from evaluated pathway identity.

Add eligibility and conditional-activation metadata to the input catalog rather than duplicating it in the UI. Run larger sweeps in a web worker with a progress indicator, cancel control and explicit run limit. If any run is invalid, report the input and value; never omit failed runs silently or substitute a prior result.

The Python library already has `low_mid_high`, `parameter_sweep` and batch primitives that can inform the study schema. It must first gain the new CCS inputs before it can reproduce custom-CCS web studies. Later global analysis could integrate Morris screening or Sobol indices through [SALib's separate sampling and analysis workflow](https://salib.readthedocs.io/en/stable/user_guide/basics.html). That work needs explicit distributions, dependency assumptions and sample-convergence checks, rather than interpreting three-point sweeps as global sensitivity.

## Pellet specifications: proposed options

Keep BF-grade and DR-grade as reproducible presets. Add a Custom profile only after tracing its composition through mass, energy, slag, flux, cost and upstream emissions calculations.

### First custom profile

The current sheet 10 model represents feed using an Fe2O3 mass fraction plus complementary gangue. Start with:

- Fe2O3 mass fraction on a clearly specified dry basis.
- Gangue fraction calculated as the complement, rather than an independently conflicting entry.
- Pellet price and upstream emission factor as explicit independent assumptions.
- A clearly described gangue-composition assumption for SiO2/Al2O3 used downstream.

Use exact numeric entries with an optional slider. Retain a single current value per scenario, then let the proposed sensitivity view assign Low/Mid/High or sweep values to that parameter.

### Composition warning found during review

Sheet 10 D53/E53 contain 0.9158/0.95 as **Fe2O3 fractions**, as confirmed by D60/E60, which multiply them by the ore-stream mass. They are not elemental Fe assays or DRI metallization rates. The TypeScript property is misleadingly named `reductionDegree`, and existing pellet tooltips describe those numbers as percent Fe. The Python coverage notes already identify this ambiguity.

Preserve the existing arithmetic in this CCS branch. Before adding custom pellets, rename the parameter to reflect Fe2O3 content and correct the associated descriptions. If accepting elemental Fe assays, implement and document the mineralogical conversion instead of plugging an Fe percentage into the Fe2O3 field. Renaming a dropdown to Custom without that work would create misleading calculations.

### More complete profile, following scientific review

Candidate fields include an explicitly defined total-Fe assay or oxide composition, individual gangue constituents such as SiO2/Al2O3/CaO/MgO, moisture/LOI on a compatible basis, and supplier price/emissions information. Confirm which components the mass and energy balances can actually consume before exposing them. Validate composition closure, avoid counting LOI and oxide-normalized mass twice, and specify correlations when varying constituents.

DRI metallization and carbon content are downstream product/process settings, not substitutes for pellet chemistry. For a fair EAF-versus-ESF study, allow a shared pellet profile for a matched-feed comparison and, separately, route-specific feasible product conditions for an optimized-route comparison. Explain that these answer different questions.

## Suggested development order

1. Review the implemented CCS controls and confirm the intended cost boundary with model owners.
2. Synchronize the Python engine/catalog and scenario interchange with the CCS inputs.
3. Add the web Low/Mid/High study runner, output table and tornado plot, followed by response curves.
4. Correct pellet terminology and validate a Custom profile through downstream calculations.
5. Develop route-specific metallization and coupled DRI shaft energy, plus reviewed ESF heat-loss assumptions.
6. Add two-input response surfaces, then global sensitivity if the research questions need interaction or variance attribution.

Acceptance should include unchanged preset results, traceable input units and sources, expected response tests, repeatable exports, mass/energy checks appropriate to each new dependency, and model-owner review of changes to the scientific model.
