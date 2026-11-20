# decarbSTEEL Python Library: Porting Plan

Status: Full existing-engine Python port implemented on October 20, 2026. All 53 pathways, all 14 sheet modules, 18 production-cost configurations, JSON scenarios, validation, exports, provenance, batch studies, and optional table/plot adapters are available.

Verification: Python tests, strict mypy, Ruff, Excel fidelity, and live TypeScript conformance pass on Python 3.14.3. Source and wheel builds and a clean-environment installation outside the checkout were verified. See [verification](docs/verification.md), [decisions](docs/decisions.md), [coverage](docs/coverage.md), and [known issues](docs/known_issues.md). The configured Python 3.11/3.14 GitHub Actions matrix has not yet run remotely.

Research update: October 19, 2026. The plan incorporates the Python projects reviewed below.

## Implementation adjustments and remaining scope

The existing calculation-engine port is complete. Checked items reflect the implementation choices in [decisions](docs/decisions.md), not a claim that every aspirational extension below is delivered. The public API uses typed immutable records and read-only process mappings; private source dictionaries remain heterogeneous. Only independently interpretable DRI-fraction and BOF-iron residuals are implemented. A complete carbon/energy/mass diagnostic system is not claimed.

Deterministic studies and parameter-response plots are implemented. Additional tornado/cost-emissions chart styles, website-style filtered selection, SALib global sensitivity, and IAMC exports remain optional future extensions. Licensing confirmation, publication/name approval, independent optional-extra environments, and remote CI execution are release tasks. Local core-wheel, pandas, and Matplotlib checks have run; no package was published. The original workbook's unused formula areas remain outside this port's scope as documented in coverage.

## Goal

Create an installable Python library that implements the complete calculation logic currently exposed by the decarbSTEEL web engine. Researchers should be able to run individual scenarios, inspect process calculations, and compare steelmaking pathways from Python scripts and notebooks.

The first release will reproduce the existing Version 5 calculation behavior, including documented workbook quirks. It will expose all 53 pathway results and the intermediate process results used by the website. Calculations will run in Python without requiring Excel, Node.js, a browser, or a network connection.

## Scope and references

The port includes input defaults and resolution, material constants and emissions factors, calculations corresponding to sheets 1 through 14, pathway assembly, cost and emissions totals, and scenario import and export. The coverage inventory must identify any workbook formulas that are absent from the current engine; those are explicit gaps to assess before claiming coverage of the entire Excel workbook.

Primary references:

- [Public TypeScript engine entry point](../decarbsteel-web/src/engine/index.ts)
- [Calculation orchestration and pathway assembly](../decarbsteel-web/src/engine/exhaustiveResults.ts)
- [Engine inputs and results](../decarbsteel-web/src/engine/types.ts)
- [Process results](../decarbsteel-web/src/engine/processModel.ts)
- [Input resolution](../decarbsteel-web/src/engine/resolveInputs.ts)
- [Input definitions and defaults](../decarbsteel-web/src/inputs/inputConfig.ts)
- [Scenario format](../decarbsteel-web/src/inputs/scenario.ts)
- [Excel fidelity harness](../spec/decarbSTEEL_Fidelity_Harness.json)
- [Existing fidelity tests](../decarbsteel-web/src/engine/fidelityHarness.test.ts)
- [Existing input sensitivity tests](../decarbsteel-web/src/engine/inputSensitivity.test.ts)
- [Known model issues](../decarbsteel-web/KNOWN_MODEL_ISSUES.md)
- [Version 5 model documentation](../spec/Introduction_to_decarbSTEEL_Version_5.md)

## Research informing the design

These projects operate at different scales. Their documented designs inform the recommendations in this plan; they are not numerical reference implementations for decarbSTEEL. No external model code has been incorporated.

| Project and primary source | Relevant design | Application to this library |
|---|---|---|
| [MPP Steel Model](https://github.com/missionpossiblepartnership/mpp-steel-model#readme) | Python steel transition model with technology archetypes, regional assumptions, and named scenarios. It simulates plant investment decisions across a fleet. | Give each production pathway explicit metadata and package assumptions into named scenarios. Our first release evaluates operating scenarios; fleet investment and transition dynamics are later extensions. The repository's README says the initial release is not actively maintained, so use it as a design reference. |
| [TRANSIENCE steel model](https://transience-eu-mfa.readthedocs.io/en/latest/steel.html) | A steel material flow model built with flodym. Its documentation describes processes, flows, parameters, and dimensions such as region, time, and chemical element. | Document each process boundary and its inputs and outputs. Keep scenario, pathway, process, and metric identifiers explicit when combining results. A country or year is optional scenario context until data and model behavior support it. |
| [flodym](https://flodym.readthedocs.io/en/latest/) and its [balance diagnostics](https://flodym.readthedocs.io/en/latest/api.mfa_system.html) | Material flow framework with named dimensions and explicit mass balance checks. | Add balance residual reports where the current model exposes enough information. Use labeled tables to prevent mixing output bases. This does not require flodym as a dependency. |
| [PyPSA design](https://docs.pypsa.org/latest/user-guide/design/) | Energy models assembled from typed components with defined attributes, defaults, and conventions for inputs and results. | Add a lightweight process and pathway registry alongside the initial sheet modules. Record units, quantity bases, and process connections. Preserve the existing dependency order while making components understandable to library users. |
| [Calliope scenarios and overrides](https://calliope.readthedocs.io/en/v0.6.10/user/advanced_features.html#generating-scripts-to-run-a-model-many-times) | Named combinations of configuration overrides support repeated model runs. | Represent a study as a baseline plus named overrides. Resolve and validate overrides before execution, retain the final inputs, and provide explicit rules for conflicts. JSON remains the initial exchange format. |
| [pyam data model](https://pyam-iamc.readthedocs.io/en/stable/data.html) | Scenario values have explicit variable and unit columns, with scenario metadata stored separately. IAMC exchange also uses region and year/time. | Export a tidy results table with stable metric identifiers and units, plus separate run metadata. Add an optional IAMC adapter later when meaningful region and time fields are supplied. |
| [SALib workflow](https://salib.readthedocs.io/en/latest/user_guide/basics.html) and [interface](https://salib.readthedocs.io/en/latest/user_guide/basics_with_interface.html) | Sampling, model evaluation, and sensitivity analysis are separate operations. Supported methods include Morris and Sobol. | Build a small batch evaluation interface that can later accept sampled inputs. Include deterministic Low/Mid/High sweeps in the first release, then use an optional SALib adapter for global sensitivity analysis. |

### Design decisions resulting from the review

1. Establish a small calculation core with immutable input snapshots and explicit process results. Keep sheet names as implementation traceability and use domain names in the public API.
2. Introduce separate `ScenarioDefinition` and `RunMetadata` models. A scenario describes assumptions; a run records the resolved inputs, software and model versions, and provenance used to calculate results.
3. Use a stable results table with columns `scenario_id`, `pathway_id`, `metric`, `unit`, and `value`. Process tables also identify the process and physical output basis. Region and year are optional context, not invented defaults.
4. Make diagnostics a separate result from numerical parity. Preserved workbook behavior may produce a known residual; report it with an issue reference rather than changing formulas to make a diagnostic pass.
5. Deliver basic parameter sweeps and comparison tables with the first usable library. Add probability distributions and global sensitivity methods after the calculation engine is validated.
6. Keep integrations optional. The core can use standard Python data structures, with pandas for tables, plotting tools for figures, and NumPy/SALib for global sensitivity available through optional extras. General energy optimization frameworks serve as architectural references; a solver is not needed for the initial calculations.

## Working rules

- Use the current TypeScript engine as the executable reference and the Excel harness as an independent acceptance reference.
- Preserve existing fixes in the TypeScript engine and explicitly document workbook quirks carried into Python.
- Resolve stale comments and conflicting metadata against executable behavior and source formulas. Record the decision when they disagree.
- Keep units, workbook sheet names, cell references, and citations alongside inputs and assumptions.
- Keep calculation functions free of file operations and global mutable state. Separate calculations from serialization, tables, and plotting.
- Version model behavior and assumption datasets separately from the Python package and scenario schema.
- Keep each run's resolved inputs and results together so an exported study can be reproduced without relying on mutable defaults.
- Give the Python package its own environment and dependencies inside this directory.
- Track progress by checking off steps only after their completion criteria are met.

## Proposed package layout

The package structure below is implemented. Tests are grouped by descriptive files rather than empty category directories. Pure numerical internals retain source record shapes, while public records are typed and immutable; see Decision 6.

```text
decarbsteel-python/
  plan.md
  pyproject.toml
  README.md
  src/
    decarbsteel/
      __init__.py
      api.py
      models.py
      inputs.py
      scenarios.py
      metadata.py
      registry.py
      diagnostics.py
      constants/
      sheets/
      results.py
      analysis/
      adapters/
  tests/
    test_api.py
    test_fidelity.py
    test_regressions.py
    test_conformance.py
    test_optional_adapters.py
  tools/
  examples/
  docs/
```

Use `decarbsteel` as the proposed import name. Confirm distribution name availability before publication. Start with a small core dependency set; table and plotting dependencies can be optional extras.

## Step 1: Inventory the model and establish the reference

- [x] List every TypeScript calculation module, public function, constant table, input, and returned result.
- [x] Map each Python module to its TypeScript source and relevant workbook sheet and cells.
- [x] Identify calculations driven by user inputs, fixed assumptions, derived fields, and display selectors.
- [x] Document the boundary, input streams, output streams, units, and output basis of each process. Identify which mass or energy balance checks are supported by existing outputs.
- [x] Identify workbook formulas not represented in the existing engine and document their effect on the intended library scope.
- [x] Run the existing web tests and record the source revision or checksums, harness checksum, test command, and result.
- [x] Record known limitations and preserved quirks in a compatibility document linked to the existing issue register.

Complete when: A coverage checklist defines what the first release must implement, and its reference version is reproducible.

## Step 2: Define the Python API and data contract

- [x] Define typed immutable public scenarios, inputs, pathway metrics, diagnostics, metadata, and results; expose process intermediates as immutable mappings. Private material/process dictionaries retain source shapes rather than new per-field dataclasses. This deliberate contract adjustment is documented in Decision 6.
- [x] Use descriptive Python field names with explicit units, such as `carbon_price_usd_per_tco2`.
- [x] Provide a compatibility adapter for workbook cell keys such as `B41` and `PC_B30`. Document that `PC_B30` refers to sheet `6. Production Cost`, cell B30.
- [x] Specify defaults, missing input behavior, allowed selections, validation errors, and the `MAX` sentinel.
- [x] Preserve the distinction between inputs that change calculations and selectors that choose which pathways to display.
- [x] Specify JSON input and output schemas, stable pathway identifiers, ordering, and model version metadata.
- [x] Define `ScenarioDefinition` with identifier, description, baseline, and overrides. `RunMetadata` records resolved inputs, package/model/assumption versions, and source provenance; scenario/result documents carry schema versions.
- [x] Make a separate JSON scenario file the primary configuration workflow. Group overrides by subject, document their mapping to engine fields, and apply a versioned baseline to omitted values.
- [x] Define a reproducible content fingerprint for resolved inputs and model/assumption versions. Record execution timestamps separately from the fingerprint.
- [x] Design a process and pathway registry with domain names, workbook source references, and declared input/output bases. Distinguish physical compositions such as Fe2O3 fraction from metallization and elemental Fe content.
- [x] Specify tidy pathway records using `scenario_id`, `pathway_id`, `metric`, `unit`, and `value`; retain separate structured process mappings and run metadata. Preserve full numerical precision in serialization.
- [x] Define how non-finite values, zero denominators, and invalid physical combinations are reported. Keep any stricter validation separate from the compatibility adapter's behavior.

Proposed public functions to settle in this step: `default_inputs()`, `resolve_inputs()`, `calculate()`, `calculate_many()`, `load_scenario()`, `save_scenario()`, and `run()`. The `run(scenario)` convenience function resolves and validates the scenario, calls the calculation core, and attaches run metadata. The public API should let researchers inspect inputs, results, and diagnostics without knowing workbook row numbers.

Complete when: Examples and schema fixtures define expected API behavior before numerical modules are ported.

### Agreed user workflow: configure in JSON, then load and run

User preference confirmed on October 19, 2026: store scenario inputs in a separate JSON file. Only deviations from the selected baseline need to be specified; a file can also contain a complete set of custom inputs when required.

The following is the implemented sparse example in `examples/scenarios/my_plant.json`. Its three original aliases remain supported. The complete canonical base/advanced paths are in `examples/scenarios/all_inputs.json` and [the input reference](docs/inputs.md).

```json
{
  "schema": "decarbsteel.python.scenario",
  "schema_version": 1,
  "id": "my_plant",
  "baseline": "v5-defaults",
  "overrides": {
    "economics": {
      "carbon_price_usd_per_tco2": 100
    },
    "dri": {
      "metallization_rate": 0.92
    },
    "electricity": {
      "green": true
    }
  }
}
```

The implemented Python usage is:

```python
from decarbsteel import load_scenario, run

scenario = load_scenario("examples/scenarios/my_plant.json")
results = run(scenario)
```

Validate schema versions, group names, input names, types, and ranges with errors identifying the affected JSON field. Resolve inputs from a versioned baseline and the scenario overrides without modifying either. Record the baseline version, original overrides, and all resolved input values with the results. An unrecognized baseline must produce an error instead of falling back to current defaults.

The Python scenario format remains distinct from the website format. The implemented strict adapter exchanges Version 1 website scenarios without silent clamping or skipping.

## Step 3: Create the package and comparison infrastructure

- [x] Create `pyproject.toml`, the `src/decarbsteel` package, and development tooling for tests, formatting, linting, and type checks.
- [x] Add `pytest` fixtures that read the existing JSON fidelity harness from `../spec/` as the shared source of truth.
- [x] Create a development reference runner that accepts JSON scenarios and returns TypeScript results, including process intermediates.
- [x] Store reproducible reference fixtures with source provenance. Keep any Node.js requirement confined to development tooling.
- [x] Implement run metadata containing resolved inputs, versions, fingerprints, source hashes, and diagnostics. Export filenames remain caller-controlled and outside the numerical fingerprint. Fixture updates are explicit and reviewed.
- [x] Implement pytest comparison failures identifying the scenario, pathway/process field, expected value, actual value, and tolerance; no separate report framework is needed.
- [x] Set tolerances for TypeScript comparisons, starting with `rel_tol=1e-9` and `abs_tol=1e-9` for ordinary finite outputs. Document any justified exceptions by field.

Complete when: The package imports, the comparison fixtures load, and deliberately changed fixture values produce useful failures.

## Step 4: Port constants, input handling, and numerical helpers

- [x] Port molecular weights, material prices, emissions factors, hot metal composition, pathway identifiers, and variant labels.
- [x] Port input defaults from the actual input definitions as well as engine fallback constants.
- [x] Port input resolution, material price resolution, and CAPEX case selection.
- [x] Separate physical constants, baseline model assumptions, and scenario overrides. Define deterministic override precedence and reject unknown fields; require an explicit resolution for conflicting named overrides.
- [x] Port material cost and emissions aggregation helpers.
- [x] Match JavaScript behavior where it affects results, especially rounding, boolean versus numeric values, missing values, and Excel-style error handling.
- [x] Preserve small constants at full precision, including Sheet 14 cell I303, `1.54356514e-19`.
- [x] Test input aliases, CAPEX keys, enum values, units, and conversion factors.

Complete when: Resolved inputs and helper outputs agree with the TypeScript reference for representative defaults and overrides.

## Step 5: Port mass and energy calculations in dependency order

| Order | Workbook calculation | TypeScript source under `src/engine/sheets/` |
|---|---|---|
| 1 | Sheet 14: Enthalpy calculations | `sheet14-enthalpy.ts` |
| 2 | Sheet 9: BF operational constraints and `MAX` resolution | `sheet09-bfOperationalConstraints.ts` |
| 3 | Sheet 13: BOF mass balance | `sheet13-bofMassBalance.ts` |
| 4 | Sheet 10: DRI composition, gas splits, and hydrogen preheat | `sheet10-driMassEnergyBalance.ts` |
| 5 | Sheet 11: ESF mass and energy balance | `sheet11-esfMassEnergyBalance.ts` |
| 6 | Sheet 12: EAF mass and energy balance for every charge type | `sheet12-eafMassEnergyBalance.ts` |

- [x] Port each calculation with named intermediate results and source cell references.
- [x] Compare intermediate quantities for both pellet grades, hot and cold feeds, and supported charge shares.
- [x] Verify units carefully, including kJ versus kWh and results per tonne of DRI, hot metal, or liquid steel.
- [ ] Implement supported Fe, carbon, total mass, and energy residual calculations with named process boundaries, units, and documented tolerances. Treat incomplete balances and known workbook exceptions as explicit diagnostic statuses.
- [x] Add regression cases for preserved cross-references, enthalpy constants, and EAF heat loss behavior.

Complete when: Every listed module matches its TypeScript process results before downstream costs are assembled.

## Step 6: Port hydrogen supply and process cost calculations

- [x] Port Sheet 8 on-site hydrogen production, then Sheet 7 hydrogen supply options and blending.
- [x] Port Sheets 1 through 5: blast furnace, direct reduction, ESF, BOF, and EAF cost and emissions calculations.
- [x] Cover all six DRI variants, both pellet grades, CCS variants, and every downstream destination.
- [x] Preserve separate BF and DRI capture rates and the correct allocation of hydrogen emissions to Scopes 1, 2, and 3.
- [x] Port Sheet 6 capital cost, maintenance, and labor calculations using live equipment sizing quantities.
- [x] Verify CAPEX case changes and preserve documented fixed assumptions without replacing live calculations with baseline totals.

Complete when: Each process and all 18 production cost configurations match the TypeScript reference under defaults and input changes.

## Step 7: Assemble the complete calculation engine

- [x] Port the orchestration in `exhaustiveResults.ts` using the Python calculation modules.
- [x] Return all 53 pathways with stable identifiers, pellet grade metadata, cost totals, Scope 1/2/3 emissions, and the remaining metrics exposed by `EngineResults`.
- [x] Return the full set of process results represented by `ProcessModel`.
- [x] Assemble those results through the process and pathway registry, preserving existing pathway mappings while exposing readable domain identifiers.
- [x] Match carbon pricing, unit conversions, pathway-to-cost mappings, and undefined metric behavior.
- [ ] Add a separate selection helper if users need the website's filtered pathway view.
- [x] Verify deterministic results and that repeated calculations do not mutate defaults or earlier results.
- [x] Attach the run manifest and diagnostics, and expose a query for individual pathway metrics and process results.

Complete when: A single Python call produces the complete model result for a scenario.

## Step 8: Validate Excel fidelity and input dependencies

- [x] Run all 9 shared harness scenarios across 53 pathways and 5 metrics: 2,385 metric comparisons.
- [x] Match the harness's existing 0.5 percent relative tolerance and its absolute-error rule when the expected value is zero. Do not widen it to pass failures.
- [x] Run the tighter comparisons against TypeScript for both final metrics and process intermediates.
- [x] Port the existing sensitivity regression tests covering live production cost sizing, independent CCS rates, on-site hydrogen scopes, and preserved workbook behavior.
- [x] Add scenarios beyond the harness for CAPEX cases, material prices, metallization, carbon fractions, charge shares, hydrogen bounds, and hot/cold feeds.
- [x] Include representative combined scenarios and boundary cases with documented handling of invalid or singular inputs.
- [x] Investigate discrepancies using source formulas. Add expected physical relationships only where consistent with the selected model behavior.
- [x] Validate residual diagnostics independently of output agreement. Each known balance exception must identify the affected process and issue; an unexplained new residual fails validation.
- [x] Test that scenario overrides cannot leak into the baseline or another run. Confirm that replaying exported resolved inputs reproduces the same result.
- [x] Check that tidy result rows have unique scenario/pathway/metric keys, explicit units, and a round trip back to the structured result without losing values.

Complete when: Numerical differences are resolved or explicitly justified, every coverage checklist item is tested, and the supported input domain is documented.

## Step 9: Add scenario exchange and research workflows

- [x] Read and write the website's `decarbsteel.scenario` Version 1 format with cell keys, labels, units, and selections. Use explicit validation errors instead of the UI's lenient clamping/skipping report.
- [x] Add named scenario definitions built from a baseline and validated overrides. Keep their study metadata separate from the website's existing exchange schema.
- [x] Implement and document the agreed JSON-file workflow through `load_scenario()` and `run()`, including a complete input template and a small example containing only overrides.
- [x] Export structured results as JSON and tidy results as CSV, with a run manifest and documented metric units. Keep full precision available alongside formatted displays.
- [x] Add `calculate_many()` for collections or iterators of scenarios, reusing the validated single-scenario engine. Retain input order and identifiers, and report failures by scenario.
- [x] Provide an optional pandas adapter for notebook users and a documented way to select pathways, metrics, and process results.
- [x] Implement deterministic Low/Mid/High and numeric sweeps, varying one input at a time around an explicit baseline. Categorical inputs use named alternatives. Store input bounds, units, and their sources.
- [x] Support an explicitly requested joint grid of inputs, with a reported run count before evaluation. Keep the common one-input sweep simple.
- [ ] Add optional plotting helpers for parameter-response curves, cost/emissions comparisons, and Low/Mid/High tornado charts. Return plotting objects so researchers can customize and export figures.
- [x] Add examples for a default run, input overrides, named scenario comparisons, website scenario import, and a reproducible sensitivity study.
- [ ] Specify an optional SALib adapter accepting numeric sample arrays and returning selected pathway metrics in the same order. Include parameter bounds, selected outputs, random seed where applicable, and method metadata in the study contract; implement global sensitivity after the first release.
- [ ] Plan a pyam/IAMC export adapter for studies with explicit region and year/time metadata. The initial operating-point model should not fabricate a time series.

Complete when: A researcher can reproduce a website scenario, compare named scenarios, and export a documented Low/Mid/High sensitivity study using the examples. These workflows must preserve baseline inputs and result provenance.

## Step 10: Prepare documentation, packaging, and release

- [x] Write a quick-start README, API documentation, input and output unit reference, and a workbook cell mapping guide.
- [x] Add process descriptions covering equations, assumptions, boundaries, and diagnostics, following the separation of parameters, variables, and processes illustrated by the TRANSIENCE steel documentation.
- [x] Document preserved model issues, unsupported workbook areas, and the distinction between Excel fidelity and scientific validation.
- [ ] Confirm licensing and redistribution permissions for the ported code, model data, and test fixtures before public distribution.
- [x] Add model attribution, citation metadata, version history, and a policy for recording future formula changes.
- [x] Configure automated Python checks and the shared reference comparisons, with an explicit supported Python version range.
- [x] Build a wheel and source distribution; install and test the built package in a clean environment outside the repository.
- [x] Verify packaged constants and resources work without repository-relative runtime paths.
- [ ] Test installation of the minimal core and each supported optional extra independently. Keep example inputs small and available with the documented workflow.
- [ ] Prepare a release candidate. Choose the final distribution name and publish to PyPI when publication is requested.

Complete when: A built distribution passes installation and functional checks, and the documented examples reproduce validated results.

## Subsequent model development

After the initial port is validated, plan the previously discussed improvements as separate model changes:

1. Configurable CCS parameters and explicit capture process results.
2. Custom pellet composition profiles.
3. Metallization settings for each DRI destination and a shaft energy model responsive to composition and metallization.
4. A sourced ESF heat loss assumption with uncertainty bounds.
5. Global sensitivity with an optional SALib adapter, documented uncertainty distributions, and process optimization. Basic Low/Mid/High sweeps are already part of Step 9.
6. Optional pyam/IAMC reporting and future coupling to broader energy or material flow models through explicit units and process interfaces.

Each change needs documented assumptions, tests, model version metadata, and an explicit way to reproduce the original Version 5 behavior. The same decisions should be carried into the website when those features are added there.

## First release acceptance criteria

- The full existing calculation engine is implemented in Python, including all pathway variants and process results.
- All shared Excel scenarios pass, and comparisons with TypeScript pass at the agreed tolerances.
- Sensitivity regression tests establish that the relevant inputs affect their intended calculations.
- Inputs, assumptions, limitations, units, and source cells are documented.
- Website scenario files can be exchanged with the Python library.
- Named scenario overrides and basic sensitivity sweeps are reproducible and do not modify their baseline.
- Results include run provenance, explicit units and quantity bases, and supported process balance diagnostics.
- Structured results and tidy tables agree, and optional analysis dependencies are isolated from the core.
- The package works independently of Excel, Node.js, and the source checkout.
- Installation instructions, examples, attribution, and release checks are complete.
