# Public API

Import the supported entry points from `decarbsteel`. Low-level sheet modules are implementation details whose record shapes may change. All numerical result values retain binary64 precision.

## Configure and run

```python
from decarbsteel import ScenarioDefinition, calculate, load_scenario, run

default = run()
scenario = load_scenario("examples/scenarios/my_plant.json")
results = run(scenario)

# Equivalent direct configuration using the source input cell keys:
results = calculate({"B6": 100, "B41": 0.92, "B16": True})

# Or use named inputs:
scenario = ScenarioDefinition(
    id="plant",
    overrides={
        "base": {"carbon_price_usd_per_tco2": 100},
        "advanced": {"process_assumptions": {"metallization_rate": 0.92}},
    },
)
results = run(scenario)
```

`default_inputs()` returns a fresh immutable complete baseline. `resolve_inputs(scenario_or_mapping)` applies the fixed baseline and validates every value. `scenario_template()` returns an ordinary editable dictionary containing all 94 inputs. Full paths, ranges, selections, cells, and units are available from `input_specs()`; see [input reference](inputs.md).

`ScenarioDefinition.with_overrides(id="other", overrides={...})` returns a new scenario, leaving the original unchanged. `calculate_many(iterable_of_scenarios)` returns a tuple of results in supplied order. A failing run raises an exception with context rather than being replaced by zero.

`save_scenario(scenario, path)` validates and writes the original override document. `parse_scenario(text)` validates JSON without a file. Duplicate keys, unknown fields, explicit null, and unsupported baseline/schema versions fail. Filesystem errors retain their normal Python exception types.

## Inspect and export

```python
pathway = results.get_pathway("NG-DRI-EAF", pellet_grade="DR-Grade")
print(pathway.metrics.production_cost_usd_per_tls)
print(pathway.metrics.total_emissions_kg_co2_per_tls)

# Stable IDs and Excel rows avoid ambiguous repeated labels:
same = results.get_pathway("v5-row-30")
assert same == results.get_pathway(30)

dri = results.get_process("dri_mass_energy")["dr_grade"]
print(dri["fe_fraction_dri"])

results.to_json("results.json")  # Full processes, inputs, diagnostics, provenance.
results.to_csv("metrics.csv")  # 265 tidy metric rows for one scenario.
records = results.to_records()  # list[dict], no pandas needed.
table = results.to_dataframe()  # Optional: install .[tables].
```

`EngineResults.pathways` is a tuple of frozen `PathwayResult` objects with `row`, `pathway_id`, `pathway`, `pellet_grade`, and typed `MetricSet`. The five stored metrics are three emissions scopes, variable cost, and production cost. `get_pathway` raises `KeyError` for absent or ambiguous matches. Process results are nested read-only mappings; `to_dict()` returns a separate JSON-compatible copy.

Tidy columns: `scenario_id`, `pathway_id`, `pathway`, `pellet_grade`, `metric`, `unit`, `value`. Units are USD/tLS or kg CO2/tLS. JSON uses schema `decarbsteel.python.results`, version 1; scenario JSON uses schema `decarbsteel.python.scenario`, version 1. Website format is a separate schema.

## Batch and sensitivity

```python
from decarbsteel.analysis import low_mid_high, parameter_sweep

study = low_mid_high(
    scenario,
    {
        "carbon_price_usd_per_tco2": (0, 100, 200),
        "metallization_rate": (0.90, 0.94, 0.98),
    },
)  # Baseline plus 3 runs per input: 7 runs total.

grid = parameter_sweep(
    scenario,
    {
        "B6": [0, 100, 200],
        "B16": [False, True],
    },
    max_runs=100,
)  # Explicit joint grid: 6 runs.

rows = study.to_records()  # Tidy metrics plus exact varied-cell values.
```

Sweep axis names accept Excel keys, unique leaf names, and dotted canonical input paths. All scenarios are validated before any calculation begins; grids fail before allocation if their run count exceeds `max_runs` (default 10,000). Low/Mid/High values must be in ascending order. These are deterministic studies, not global uncertainty estimates.

```python
from decarbsteel.adapters.plotting import plot_sensitivity

axes = plot_sensitivity(study, input_name="B6", pathway=30)
axes.figure.savefig("sensitivity.png", bbox_inches="tight")
```

Plotting requires `.[plots]`. The helper returns Matplotlib axes without calling `show()` or saving automatically. It selects baseline plus the requested one-at-a-time axis; a joint grid is sliced at the other axes' first-run values. Baseline and middle points may coincide and are retained, not silently deduplicated.

## Website interchange

```python
import json
from decarbsteel.adapters.website import from_website_document, to_website_document

website_doc = to_website_document(scenario)
copy = from_website_document(website_doc, scenario_id="website_copy")
assert run(copy).pathways == run(scenario).pathways

# load_scenario also recognizes website schema decarbsteel.scenario, version 1.
```

Website documents can contain self-documenting `{label, unit, value}` entries or bare values. Python import deliberately rejects invalid/unknown data instead of reproducing the website's interactive clamping/skipping. All 94 resolved controls are exported, including unchanged read-only snapshots.

## Errors, logs, and provenance

`InputValidationError` subclasses `ValueError` and identifies invalid fields/combinations. `CalculationError` subclasses `ArithmeticError` and identifies failed, nonfinite, or negative-charge calculations. Translated exceptions retain their causes. No failed value becomes zero.

The library logs through `logging.getLogger(__name__)`, using DEBUG for operations and WARNING for changed inactive controls. It configures no handlers or root logging. Configure logging in the calling application if needed.

`results.metadata` contains exact resolved inputs, original overrides, versions, source hashes, timestamp, and a deterministic content fingerprint. `run(ScenarioDefinition(id="replay", overrides=results.metadata.resolved_inputs))` reproduces the numerical result. Check diagnostics and [known issues](known_issues.md) before interpreting scientific conclusions.
