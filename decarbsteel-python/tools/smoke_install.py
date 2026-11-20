"""Install a wheel in a clean temporary environment and run outside the checkout."""

from __future__ import annotations

import argparse
import subprocess
import tempfile
import venv
from pathlib import Path

SMOKE = """
import importlib, json, pkgutil, sys
import decarbsteel as d
for module in pkgutil.walk_packages(d.__path__, d.__name__ + "."):
    importlib.import_module(module.name)
assert not {"pandas", "matplotlib", "numpy", "SALib"}.intersection(sys.modules)
assert len(d.input_specs()) == 94
r = d.run()
assert len(r.pathways) == 53
assert abs(r.get_pathway(4).metrics.production_cost_usd_per_tls - 443.90522106082665) < 1e-9
assert len(json.loads(r.to_json())["metadata"]["resolved_inputs"]) == 94
scenario = d.parse_scenario(json.dumps(d.scenario_template()))
assert d.run(scenario).pathways == r.pathways
assert len(d.calculate({"B41": 0.92}).pathways) == 53
from decarbsteel.analysis import low_mid_high
study = low_mid_high(scenario, {"B6": (0, 100, 200)})
assert len(study.results) == 4
try:
    r.to_dataframe()
except ImportError as error:
    assert "tables" in str(error) and error.__cause__ is not None
else:
    raise AssertionError("Unexpected optional pandas installation")
from decarbsteel.adapters.plotting import plot_sensitivity
try:
    plot_sensitivity(study, input_name="B6", pathway=30)
except ImportError as error:
    assert "plots" in str(error) and error.__cause__ is not None
else:
    raise AssertionError("Unexpected optional Matplotlib installation")
print("Clean-wheel smoke passed: all modules, resources, 53 pathways, JSON, overrides, sensitivity")
"""


def main() -> None:
    """Create a disposable venv; install without dependencies or network access."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wheel", type=Path)
    args = parser.parse_args()
    wheel = args.wheel.resolve(strict=True)
    with tempfile.TemporaryDirectory(prefix="decarbsteel-wheel-") as directory:
        root = Path(directory)
        venv.EnvBuilder(with_pip=True).create(root / "venv")
        interpreter = root / "venv/bin/python"
        subprocess.run(
            [str(interpreter), "-m", "pip", "install", "--no-index", "--no-deps", str(wheel)],
            cwd=root,
            check=True,
        )
        subprocess.run([str(interpreter), "-c", SMOKE], cwd=root, check=True)


if __name__ == "__main__":
    main()
