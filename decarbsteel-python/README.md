# decarbSTEEL Python

A reusable, pure-Python implementation of the current decarbSTEEL Version 5 engine: all 53 pathways, all 14 calculation-sheet modules, all 18 production-cost configurations, and the complete process results. No Excel, Node.js, browser, or network is required at runtime. The core has no third-party dependencies.

This is a development build that preserves the existing model, including documented quirks. It is not a new scientific validation of the workbook. See [known issues](docs/known_issues.md), [coverage and units](docs/coverage.md), and [implementation decisions](docs/decisions.md).

## Install locally

Requires Python 3.11 or newer. From the repository root:

```bash
cd decarbsteel-python
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e .
```

Optional notebook tables and plots:

```bash
python -m pip install -e '.[tables,plots]'
```

## Configure in JSON, then run

Edit [examples/scenarios/my_plant.json](examples/scenarios/my_plant.json) for a small scenario containing just overrides, or copy [all_inputs.json](examples/scenarios/all_inputs.json) for every base and advanced control. Omitted values use the fixed `v5-defaults` baseline. There are 16 base and 79 advanced controls; six are read-only source displays and six editable controls are inactive in the reference engine.

```python
from decarbsteel import load_scenario, run

scenario = load_scenario("examples/scenarios/my_plant.json")
results = run(scenario)

route = results.get_pathway("NG-DRI-EAF", pellet_grade="DR-Grade")
print(route.metrics.production_cost_usd_per_tls)
print(route.metrics.total_emissions_kg_co2_per_tls)

results.to_json("results.json")
results.to_csv("metrics.csv")
```

### Original or corrected formulas

By default the library preserves the implemented Excel formulas, including documented workbook errors. To use the corrected formulas described in [FIXED_CALCULATIONS.md](../FIXED_CALCULATIONS.md), set the calculation mode:

```python
from decarbsteel import ScenarioDefinition, calculate, run

corrected = run(ScenarioDefinition(overrides={"base": {"model_behavior": "corrected-v1"}}))
# or: calculate({"MODEL_BEHAVIOR": "corrected-v1"})
```

The value is saved with the scenario, so a scenario exported from the website in corrected mode reproduces in Python.

A default run is simply `run()`. Direct overrides work too: `calculate({"B6": 100, "B41": 0.92})`. Results include immutable pathways/processes, diagnostics, exact inputs, source hashes, and a replay fingerprint. All pathway costs are USD/t liquid steel; emissions are kg CO2/t liquid steel.

Run the examples:

```bash
python examples/run_scenario.py
python examples/compare_scenarios.py
python examples/sensitivity_study.py
```

## Research workflows

```python
from decarbsteel import ScenarioDefinition
from decarbsteel.analysis import low_mid_high, parameter_sweep

base = ScenarioDefinition(id="study")
study = low_mid_high(base, {"carbon_price_usd_per_tco2": (0, 100, 200)})
grid = parameter_sweep(base, {"B6": [0, 100], "B16": [False, True]})
```

Also included: ordered batches, website scenario import/export, full-precision JSON and CSV, optional pandas tables, and optional Matplotlib response plots. Invalid, unknown, conflicting, or singular inputs fail explicitly.

See [API examples](docs/api.md), [all input paths and Excel cells](docs/inputs.md), and [documentation index](docs/README.md).

## Development and checks

```bash
python -m pip install -e '.[dev,tables,plots]'
python -m ruff check .
python -m ruff format --check .
python -m mypy
python -m pytest
python -m build
```

For the development-only live TypeScript comparisons, install Node 24+ and the existing web dependencies with `npm ci --prefix ../decarbsteel-web`. Excel-harness tests require the repository's `spec/` directory. The installed library requires neither reference toolchain.

Tests compare 2,385 published Excel metrics at the original 0.5% tolerance, plus all returned intermediate/result fields across 294 TypeScript scenarios covering both calculation modes at much tighter tolerance. API, validation, invariants, replay, immutability, and input-dependency regressions are also tested. See [verification record](docs/verification.md).

## Structure and scope

`models.py`, `inputs.py`, and `scenarios.py` define configuration; `sheets/` and private orchestration implement calculations; `results.py`, `metadata.py`, and `diagnostics.py` expose results; `analysis/` and `adapters/` support studies and interchange. See [implementation decisions](docs/decisions.md) and [coverage](docs/coverage.md).

This ports the whole existing engine, not every unused Excel formula. Global sensitivity, custom ore chemistry, route-specific metallization/shaft-energy improvements, and new ESF heat-loss assumptions remain separate model-development work.

## Attribution and release status

Original model: Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024), *decarbSTEEL Tool Version 5*, Carnegie Mellon University. DOI: [10.1184/R1/27119169.v5](https://doi.org/10.1184/R1/27119169.v5). See [attribution and release notes](docs/attribution.md).

The package has not been published. Confirm model/data redistribution terms and distribution-name availability before public release; no license has been invented for the port.
