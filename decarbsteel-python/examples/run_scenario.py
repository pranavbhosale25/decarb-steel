"""Load base and advanced inputs from JSON and export a complete model run.

From decarbsteel-python: python examples/run_scenario.py --output-dir /tmp/steel-results
"""

from __future__ import annotations

import argparse
import logging
from pathlib import Path

from decarbsteel import load_scenario, run


def main() -> None:
    """Run a supplied scenario or the representative plant example."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "scenario", nargs="?", type=Path, default=Path(__file__).parent / "scenarios/my_plant.json"
    )
    parser.add_argument("--output-dir", type=Path)
    parser.add_argument("--debug", action="store_true")
    args = parser.parse_args()
    logging.basicConfig(level=logging.DEBUG if args.debug else logging.WARNING)
    results = run(load_scenario(args.scenario))
    pathway = results.get_pathway("BF-BOF")
    print(f"{results.metadata.scenario_id}: {len(results.pathways)} pathways")
    print(f"BF-BOF production cost: {pathway.metrics.production_cost_usd_per_tls:.2f} USD/tLS")
    print(f"Run fingerprint: {results.metadata.fingerprint}")
    if args.output_dir is not None:
        args.output_dir.mkdir(parents=True, exist_ok=True)
        results.to_json(args.output_dir / "results.json")
        results.to_csv(args.output_dir / "metrics.csv")


if __name__ == "__main__":
    main()
