"""Reproducible Low/Mid/High analysis; plotting is optional."""

from __future__ import annotations

import argparse

from decarbsteel import ScenarioDefinition
from decarbsteel.analysis import low_mid_high


def main() -> None:
    """Compare carbon-price and metallization assumptions without changing defaults."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plot", help="Optional PNG output path; requires the plots extra")
    args = parser.parse_args()
    study = low_mid_high(
        ScenarioDefinition(id="example"),
        {
            "carbon_price_usd_per_tco2": (0, 100, 200),
            "metallization_rate": (0.9, 0.94, 0.98),
        },
    )
    for result in study.results:
        pathway = result.get_pathway("NG-DRI-EAF", pellet_grade="DR-Grade")
        print(
            f"{result.metadata.scenario_id}: {pathway.metrics.production_cost_usd_per_tls:.2f} USD/tLS"
        )
    if args.plot:
        from decarbsteel.adapters.plotting import plot_sensitivity

        axes = plot_sensitivity(study, input_name="B6", pathway=30)
        axes.figure.savefig(args.plot, bbox_inches="tight")


if __name__ == "__main__":
    main()
