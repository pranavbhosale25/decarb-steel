# Examples

Run these from `decarbsteel-python/` after installing the package.

```bash
python examples/run_scenario.py
python examples/run_scenario.py examples/scenarios/all_inputs.json
python examples/run_scenario.py --output-dir results
python examples/compare_scenarios.py
python examples/sensitivity_study.py
```

For a PNG plot, install the optional `plots` extra:

```bash
python examples/sensitivity_study.py --plot sensitivity.png
```

[my_plant.json](scenarios/my_plant.json) demonstrates overrides for carbon price, metallization, and green power. [all_inputs.json](scenarios/all_inputs.json) lists every canonical base/advanced path. Both are executable Version 1 scenarios. Read-only display snapshots should remain unchanged; inactive inputs are disclosed as warnings when changed.

The example caller controls console output and logging. The library itself configures no logging and writes files only when an explicit save/export operation is requested.
