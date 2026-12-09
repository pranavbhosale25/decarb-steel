"""Compare every numerical intermediate, not only the final reported metrics."""

from __future__ import annotations

import hashlib
import json
import random
import shutil
import subprocess
from dataclasses import asdict

import pytest

from decarbsteel import (
    ScenarioDefinition,
    _engine,
    _resolve,
    default_inputs,
    input_specs,
    resolve_inputs,
    run,
    scenario_template,
)
from decarbsteel.models import thaw
from decarbsteel.results import python_records

from .conftest import PACKAGE, ROOT, typescript_reference


def cases():
    scenarios = [("default", {})]
    for spec in input_specs():
        if spec.read_only:
            continue
        if spec.options:
            values = spec.options
        elif type(spec.default) is bool:
            values = (not spec.default,)
        elif isinstance(spec.default, str):
            values = (0.1,)
        else:
            value = spec.default * 0.9 if spec.default else 0.05
            if spec.minimum is not None:
                value = max(value, spec.minimum)
            if spec.maximum is not None:
                value = min(value, spec.maximum)
            values = (value,)
        scenarios.extend((f"{spec.cell}={value}", {spec.cell: value}) for value in values)
    rng = random.Random(41)
    for i in range(16):
        scenarios.append(
            (
                f"combined-{i}",
                {
                    "B6": rng.uniform(0, 200),
                    "B16": bool(i % 2),
                    "B41": rng.uniform(0.85, 0.98),
                    "B50": rng.uniform(0, 1),
                    "B33": rng.uniform(0.005, 0.327),
                    "B34": rng.uniform(0.005, 0.362),
                    "B61": rng.uniform(0.2, 0.9),
                    "B65": rng.uniform(0.2, 0.9),
                    "B37": rng.uniform(0, 1),
                    "B38": rng.uniform(0, 1),
                    "B44": rng.uniform(0, 1),
                    "B26": rng.uniform(0.0005, 0.005),
                    "B5": rng.uniform(20, 60),
                    "B11": rng.uniform(1, 4),
                    "B12": rng.uniform(1, 3),
                    "B13": rng.uniform(20, 50),
                },
            )
        )
    # Every scenario again under the corrected formulas, so both calculation modes
    # are compared node by node against the live TypeScript engine.
    scenarios.extend(
        (f"corrected:{name}", {**values, "MODEL_BEHAVIOR": "corrected-v1"})
        for name, values in list(scenarios)
        if "MODEL_BEHAVIOR" not in values
    )
    return scenarios


CASES = cases()


@pytest.fixture(scope="module")
def references():
    return typescript_reference([values for _, values in CASES])


def assert_tree(actual, expected, path="root"):
    if isinstance(expected, dict):
        assert actual.keys() == expected.keys(), path
        for key, value in expected.items():
            assert_tree(actual[key], value, f"{path}.{key}")
    elif isinstance(expected, list):
        assert len(actual) == len(expected), path
        for i, value in enumerate(expected):
            assert_tree(actual[i], value, f"{path}[{i}]")
    elif isinstance(expected, (int, float)) and not isinstance(expected, bool):
        assert actual == pytest.approx(expected, rel=1e-12, abs=1e-9), path
    else:
        assert actual == expected, path


@pytest.mark.parametrize("index", range(len(CASES)), ids=[name for name, _ in CASES])
def test_full_typescript_conformance(index, references):
    name, overrides = CASES[index]
    resolved = resolve_inputs(ScenarioDefinition(id=name, overrides=overrides))
    engine_inputs = _resolve.resolve_inputs(dict(resolved.cells))
    raw = _engine.calculate(engine_inputs)
    normalized = json.loads(json.dumps(raw))
    expected = references[index]
    assert_tree(engine_inputs, expected["inputs"], "resolved_inputs")
    assert_tree(normalized, {key: expected[key] for key in ("pathways", "processModel")})
    result = run(resolved)
    assert_tree(thaw(result.process_model), python_records(expected["processModel"]))
    for actual, source in zip(result.pathways, expected["pathways"], strict=True):
        assert_tree(asdict(actual.metrics), python_records(source["metrics"]))


def test_reference_manifest_detects_unreviewed_source_changes():
    manifest = json.loads((PACKAGE / "src/decarbsteel/data/source_manifest.json").read_text())
    for relative, digest in manifest.items():
        assert hashlib.sha256((ROOT / relative).read_bytes()).hexdigest() == digest, relative


def test_catalog_matches_live_website_definitions():
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node is needed to compare website input metadata")
    source = subprocess.run(
        [node, str(PACKAGE / "tools/export_reference.mjs"), "--catalog"],
        capture_output=True,
        text=True,
        check=True,
        timeout=60,
    )
    expected = json.loads(source.stdout)
    packaged = PACKAGE / "src/decarbsteel/data"
    assert json.loads((packaged / "input_specs.json").read_text()) == expected["specs"]
    assert json.loads((packaged / "v5_defaults.json").read_text()) == expected["baseline"]
    assert dict(default_inputs().cells) == expected["baseline"]
    expected["scenario"]["id"] = "my_scenario"
    assert scenario_template() == expected["scenario"]
