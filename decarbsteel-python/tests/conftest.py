"""Independent workbook and live TypeScript references for conformance tests."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
PACKAGE = ROOT / "decarbsteel-python"
HARNESS = json.loads((ROOT / "spec/decarbSTEEL_Fidelity_Harness.json").read_text())


def typescript_reference(scenarios: list[dict[str, object]]) -> list[dict[str, object]]:
    """Run actual TypeScript source, not expectations produced by Python."""
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node 24+ is needed for live TypeScript conformance; Excel tests still run")
    result = subprocess.run(
        [node, str(PACKAGE / "tools/export_reference.mjs")],
        input=json.dumps(scenarios),
        text=True,
        capture_output=True,
        check=True,
        timeout=60,
    )
    return json.loads(result.stdout)
