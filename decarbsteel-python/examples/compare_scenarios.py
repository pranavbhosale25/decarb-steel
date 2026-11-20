"""Compare named scenarios and demonstrate website exchange without a browser."""

from __future__ import annotations

from decarbsteel import ScenarioDefinition, calculate_many
from decarbsteel.adapters.website import from_website_document, to_website_document


def main() -> None:
    """Evaluate named alternatives with immutable, independently resolved inputs."""
    baseline = ScenarioDefinition(id="baseline")
    cleaner = baseline.with_overrides(id="green_power", overrides={"B16": True})
    for result in calculate_many((baseline, cleaner)):
        metrics = result.get_pathway("NG-DRI-EAF", pellet_grade="DR-Grade").metrics
        print(result.metadata.scenario_id, metrics.total_emissions_kg_co2_per_tls, "kg CO2/tLS")
    exported = to_website_document(cleaner)
    imported = from_website_document(exported, scenario_id="website_copy")
    original_result, imported_result = calculate_many((cleaner, imported))
    assert original_result.pathways == imported_result.pathways


if __name__ == "__main__":
    main()
