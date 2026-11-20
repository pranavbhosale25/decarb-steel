"""All 2,385 published Excel reference comparisons, at the original tolerance."""

from __future__ import annotations

from dataclasses import asdict

import pytest

from decarbsteel import ScenarioDefinition, run

from .conftest import HARNESS

CASES = [
    (scenario, pathway) for scenario in HARNESS["scenarios"] for pathway in scenario["pathways"]
]


@pytest.fixture(scope="module")
def results():
    return {
        s["id"]: run(
            ScenarioDefinition(
                id=s["id"], overrides={key: entry["value"] for key, entry in s["inputs"].items()}
            )
        )
        for s in HARNESS["scenarios"]
    }


@pytest.mark.parametrize(
    "scenario,pathway", CASES, ids=[f"{s['id']}:row-{p['row']}" for s, p in CASES]
)
def test_excel_fidelity(scenario, pathway, results):
    actual = asdict(results[scenario["id"]].get_pathway(pathway["row"]).metrics)
    tolerance = HARNESS["_meta"]["acceptance_tolerance"]["value"]
    assert len(pathway["expected"]) == 5
    for metric, expected in pathway["expected"].items():
        name = metric.replace("kgco2", "kg_co2")
        error = (
            abs(actual[name] - expected)
            if expected == 0
            else abs((actual[name] - expected) / expected)
        )
        assert error <= tolerance, (metric, actual[name], expected, error)


def test_harness_coverage(results):
    assert len(results) == 9
    assert len(CASES) == 477
    assert all(len(result.pathways) == 53 for result in results.values())
