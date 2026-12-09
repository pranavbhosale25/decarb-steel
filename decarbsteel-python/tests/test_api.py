"""API, validation, serialization, immutability, and numerical edge cases."""

from __future__ import annotations

import csv
import io
import json
import logging
import subprocess
import sys
from dataclasses import FrozenInstanceError

import pytest

from decarbsteel import (
    CalculationError,
    InputValidationError,
    ResolvedInputs,
    ScenarioDefinition,
    _engine,
    _resolve,
    calculate,
    calculate_many,
    default_inputs,
    input_specs,
    load_scenario,
    parse_scenario,
    resolve_inputs,
    run,
    save_scenario,
    scenario_template,
)
from decarbsteel._numeric import js_round
from decarbsteel.adapters.website import from_website_document, to_website_document
from decarbsteel.analysis import low_mid_high, parameter_sweep
from decarbsteel.diagnostics import check_finite, collect_diagnostics
from decarbsteel.sheets.materials_cost_helper import add_rollups, rollup_materials
from decarbsteel.sheets.sheet14_enthalpy import ENTHALPY_CONSTANTS

from .conftest import PACKAGE


@pytest.fixture(scope="module")
def baseline():
    return run()


def test_default_api_and_structured_results(baseline):
    assert len(baseline.pathways) == 53
    assert len(baseline.process_model) == 13
    assert baseline.get_pathway(4) == baseline.get_pathway("v5-row-4")
    assert baseline.get_pathway("BF-BOF").metrics.production_cost_usd_per_tls == pytest.approx(
        443.90522106082665
    )
    assert len(baseline.get_process("production_cost")["by_config_row"]) == 18
    with pytest.raises(KeyError, match="found 2"):
        baseline.get_pathway("NG-DRI-EAF")
    assert baseline.get_pathway("NG-DRI-EAF", pellet_grade="DR-Grade").pellet_grade == "DR-Grade"


def test_catalog_provenance():
    catalog = input_specs()
    assert len(catalog) == 95
    assert len([s for s in catalog if s.tier == "base"]) == 16
    assert len({s.path for s in catalog}) == 95
    capex = next(s for s in catalog if s.cell == "PC_B30")
    assert capex.sheet == "6. Production Cost"
    assert capex.excel_cell == "B30"
    mode = next(s for s in catalog if s.cell == "MODEL_BEHAVIOR")
    assert mode.path == ("base", "model_behavior")
    assert mode.options == ("workbook-v5", "corrected-v1")
    assert mode.default == "workbook-v5"
    assert len(default_inputs().cells) == 95


@pytest.mark.parametrize(
    "overrides",
    [
        {"B6": None},
        {"B6": True},
        {"B6": "100"},
        {"B6": -1},
        {"B6": 251},
        {"B6": float("nan")},
        {"B6": float("inf")},
        {"B16": 1},
        {"B16": "false"},
        {"B20": "unknown"},
        {"B6": "MAX"},
        {"B6": []},
        {"typo": 2},
        {"base": {"typo": 2}},
        {"bad_group": {}},
        {"B111": 5},
        {"MODEL_BEHAVIOR": "corrected-v2"},
        {"B58": 0},
        {"B61": 0},
        {"B65": 0},
        {"B27": 0},
        {"B47": 0},
        {"B6": 100, "carbon_price_usd_per_tco2": 100},
    ],
)
def test_invalid_inputs_fail_explicitly(overrides):
    with pytest.raises(InputValidationError):
        calculate(overrides)


def test_unknown_resolved_cell_rejected():
    with pytest.raises(InputValidationError, match="Unknown input cells"):
        run(ResolvedInputs({"unknown": 3}))


def test_unknown_baseline_rejected():
    with pytest.raises(InputValidationError, match="Unknown baseline"):
        run(ScenarioDefinition(baseline="future"))


def test_null_is_not_zero_and_zero_carbon_price_is_valid(baseline):
    assert calculate({"B6": 0}).pathways == baseline.pathways
    with pytest.raises(InputValidationError):
        calculate({"B6": None})


def test_max_sentinel_matches_explicit_limit(baseline):
    assert calculate({"B33": 0.327, "B34": 0.362}).pathways == baseline.pathways


def test_inputs_and_results_are_snapshots(baseline):
    data = {"base": {"carbon_price_usd_per_tco2": 100}}
    scenario = ScenarioDefinition(overrides=data)
    data["base"]["carbon_price_usd_per_tco2"] = 200
    assert resolve_inputs(scenario).cells["B6"] == 100
    with pytest.raises(TypeError):
        scenario.overrides["base"]["carbon_price_usd_per_tco2"] = 3
    with pytest.raises(TypeError):
        baseline.process_model["dri_mass_energy"]["bf_grade"]["fe_fraction_dri"] = 0
    with pytest.raises(TypeError):
        baseline.metadata.resolved_inputs["B6"] = 3
    with pytest.raises(FrozenInstanceError):
        baseline.pathways[0].row = 3
    changed = scenario.with_overrides(id="second", overrides={"B6": 50})
    assert resolve_inputs(changed).cells["B6"] == 50
    assert default_inputs().cells["B6"] == 0
    assert run().pathways == baseline.pathways


def test_json_examples_and_generated_complete_template(baseline):
    for name in ("all_inputs", "my_plant"):
        result = run(load_scenario(PACKAGE / f"examples/scenarios/{name}.json"))
        assert len(result.pathways) == 53
    assert run(parse_scenario(json.dumps(scenario_template()))).pathways == baseline.pathways


@pytest.mark.parametrize(
    "text",
    [
        "null",
        "[]",
        "{",
        '{"schema":"wrong"}',
        '{"schema":"decarbsteel.python.scenario","schema_version":2,"id":"a"}',
        '{"schema":"decarbsteel.python.scenario","schema_version":true,"id":"a"}',
        '{"schema":"decarbsteel.python.scenario","schema_version":1,"id":"a","extra":1}',
        '{"schema":"decarbsteel.python.scenario","schema_version":1,"id":"a","overrides":null}',
        '{"id":"a","id":"b"}',
        '{"x": NaN}',
    ],
)
def test_malformed_scenarios_rejected(text):
    with pytest.raises(InputValidationError):
        parse_scenario(text)


def test_scenario_save_load_roundtrip(tmp_path):
    original = ScenarioDefinition(id="research", overrides={"B6": 100, "B41": 0.92})
    path = tmp_path / "scenario.json"
    save_scenario(original, path)
    assert load_scenario(path) == original
    with pytest.raises(FileNotFoundError):
        load_scenario(tmp_path / "absent.json")
    with pytest.raises(InputValidationError) as error:
        parse_scenario("{")
    assert isinstance(error.value.__cause__, json.JSONDecodeError)


def test_website_exchange_roundtrip():
    original = ScenarioDefinition(id="web", overrides={"B6": 75, "B16": True})
    doc = to_website_document(original)
    imported = from_website_document(doc)
    assert dict(resolve_inputs(imported).cells) == dict(resolve_inputs(original).cells)
    assert run(parse_scenario(json.dumps(doc))).pathways == run(original).pathways
    doc["inputs"]["B6"] = 400
    with pytest.raises(InputValidationError):
        from_website_document(doc)
    doc["version"] = 2
    with pytest.raises(InputValidationError):
        from_website_document(doc)


def test_tidy_and_structured_exports(baseline, tmp_path):
    records = baseline.to_records()
    assert len(records) == 265
    assert len({(r["scenario_id"], r["pathway_id"], r["metric"]) for r in records}) == 265
    for record in records:
        assert record["value"] == getattr(
            baseline.get_pathway(record["pathway_id"]).metrics, record["metric"]
        )
    path = tmp_path / "result.json"
    doc = json.loads(baseline.to_json(path))
    assert json.loads(path.read_text()) == doc
    assert doc["metadata"]["resolved_inputs"]["B6"] == 0
    csv_rows = list(csv.DictReader(io.StringIO(baseline.to_csv(tmp_path / "result.csv"))))
    assert len(csv_rows) == 265
    assert float(csv_rows[0]["value"]) == records[0]["value"]
    doc["process_model"]["dri_mass_energy"]["bf_grade"]["fe_fraction_dri"] = 99
    assert baseline.get_process("dri_mass_energy")["bf_grade"]["fe_fraction_dri"] != 99


def test_replay_and_provenance(baseline):
    replay = run(ScenarioDefinition(id="renamed", overrides=baseline.metadata.resolved_inputs))
    assert replay.pathways == baseline.pathways
    assert replay.metadata.fingerprint == baseline.metadata.fingerprint
    assert replay.metadata.scenario_id != baseline.metadata.scenario_id
    assert calculate({"B6": 10}).metadata.fingerprint != baseline.metadata.fingerprint
    assert len(baseline.metadata.fingerprint) == 64
    assert dict(calculate({"B6": 100}).metadata.overrides) == {"B6": 100}


def test_carbon_price_conversion_and_financial_invariant(baseline):
    result = calculate({"B6": 100, "B3": 0.06})
    for cost in result.get_process("production_cost")["by_config_row"].values():
        assert cost["maintenance"] == pytest.approx(cost["capex"] * 40 * 0.06)
    priced = calculate({"B6": 100})
    for base, changed in zip(baseline.pathways, priced.pathways, strict=True):
        assert (
            changed.metrics.production_cost_usd_per_tls - base.metrics.production_cost_usd_per_tls
            == pytest.approx(base.metrics.scope1_kg_co2_per_tls / 1000 * 100)
        )


def test_diagnostics_include_real_residuals_and_fail_nonfinite(baseline):
    assert all(
        d.severity == "ok" and abs(d.residual) < 1e-7
        for d in baseline.diagnostics
        if d.residual is not None
    )
    with pytest.raises(CalculationError, match="results.test"):
        check_finite({"test": float("inf")})
    inputs = resolve_inputs()
    raw = _engine.calculate(_resolve.resolve_inputs(dict(inputs.cells)))
    raw["processModel"]["driMassEnergy"]["bfGrade"]["feFractionDri"] += 0.1
    checks = collect_diagnostics(raw, inputs)
    assert any(d.code == "DRI-MASS" and d.severity == "warning" for d in checks)


def test_inert_input_is_disclosed(caplog, baseline):
    with caplog.at_level(logging.WARNING, logger="decarbsteel.api"):
        result = calculate({"B4": 70000})
    assert result.pathways == baseline.pathways
    assert "B4" in caplog.text and "ignored" in caplog.text
    assert any(d.code == "TS-001" for d in result.diagnostics)


@pytest.mark.parametrize("cell", ["B5", "B11", "B12", "B13"])
def test_plant_financial_inputs_are_live(caplog, baseline, cell):
    """TS-001 fix: the workbook reads B5/B11/B12/B13 in '6. Production Cost'."""
    value = next(s.default for s in input_specs() if s.cell == cell) * 1.5
    with caplog.at_level(logging.WARNING, logger="decarbsteel.api"):
        result = calculate({cell: value})
    assert result.pathways != baseline.pathways
    assert not any(d.code == "TS-001" for d in result.diagnostics)
    for changed, original in zip(result.pathways, baseline.pathways, strict=True):
        assert changed.metrics.variable_cost_usd_per_tls == pytest.approx(
            original.metrics.variable_cost_usd_per_tls, rel=1e-12
        )


def test_calculation_mode_selects_corrected_formulas(baseline):
    corrected = run(ScenarioDefinition(overrides={"base": {"model_behavior": "corrected-v1"}}))
    assert corrected.metadata.resolved_inputs["MODEL_BEHAVIOR"] == "corrected-v1"
    assert corrected.pathways != baseline.pathways
    explicit = run(ScenarioDefinition(overrides={"MODEL_BEHAVIOR": "workbook-v5"}))
    assert explicit.pathways == baseline.pathways
    # Scrap EAF (row 21) Scope 1 changes by two corrections only:
    # WB-005, 2 kg electrodes x (B110 - B97/1000), and WB-011, natural-gas carbon
    # (0.44 MMBtu x 1055 / 50 x 12/16 kg) no longer injected and burned to CO2.
    ng_carbon = 0.44 * 1055 / 50 * 12 / 16
    expected = 2 * (3.663 - (1100 + 1900) / 2 / 900 * 2.2 / 1000) - ng_carbon * 44 / 12
    delta = (
        corrected.get_pathway(21).metrics.scope1_kg_co2_per_tls
        - baseline.get_pathway(21).metrics.scope1_kg_co2_per_tls
    )
    assert delta == pytest.approx(expected, rel=1e-7)


@pytest.mark.parametrize("value,expected", [(0.5, 1), (1.5, 2), (-0.5, 0), (-1.5, -1)])
def test_javascript_rounding(value, expected):
    assert js_round(value) == expected


def test_small_enthalpy_coefficient_preserved():
    assert ENTHALPY_CONSTANTS["c305"] == pytest.approx(66366.88828, abs=0.00001)


def test_materials_rollup_zero_vs_missing():
    total = rollup_materials([{"quantity": 10, "price": 2, "scope1Factor": 0, "scope3Factor": 3}])
    assert total == {"variableCost": 20, "scope1": 0, "scope2": 0, "scope3": 30}
    assert add_rollups(total, total)["variableCost"] == 40


def test_batch_and_sweeps():
    scenario = ScenarioDefinition(id="study")
    batch = calculate_many([scenario, scenario.with_overrides(id="priced", overrides={"B6": 100})])
    assert [r.metadata.scenario_id for r in batch] == ["study", "priced"]
    grid = parameter_sweep(
        scenario, {"base.carbon_price_usd_per_tco2": [0, 100], "B16": [False, True]}
    )
    assert len(grid.results) == 4
    assert len(grid.to_records()) == 4 * 265
    assert [r.metadata.resolved_inputs["B6"] for r in grid.results] == [0, 0, 100, 100]
    study = low_mid_high(scenario, {"B6": (0, 50, 100), "B41": (0.9, 0.94, 0.98)})
    assert len(study.results) == 7
    assert study.results[1].metadata.scenario_id.endswith(":low")
    assert dict(default_inputs().cells) == dict(resolve_inputs(scenario).cells)


@pytest.mark.parametrize(
    "axes,limit",
    [
        ({}, 10),
        ({"B6": []}, 10),
        ({"B6": [0, 1]}, 1),
        ({"B6": [0], "carbon_price_usd_per_tco2": [1]}, 10),
    ],
)
def test_sweep_guards(axes, limit):
    with pytest.raises(InputValidationError):
        parameter_sweep(ScenarioDefinition(), axes, max_runs=limit)


def test_import_does_not_read_data_configure_logging_or_load_optional_dependencies():
    code = """
import importlib.resources, logging, pathlib, sys
def forbidden(*args, **kwargs):
    raise AssertionError("Unexpected import-time I/O")
pathlib.Path.read_text = forbidden
importlib.resources.files = forbidden
handlers = tuple(logging.getLogger().handlers)
import decarbsteel
assert tuple(logging.getLogger().handlers) == handlers
assert not {"pandas", "matplotlib", "numpy", "SALib"}.intersection(sys.modules)
"""
    subprocess.run([sys.executable, "-c", code], check=True, capture_output=True, text=True)
