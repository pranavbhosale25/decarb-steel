"""Versioned provenance for reproducible operating scenarios."""

from __future__ import annotations

import hashlib
import json
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, datetime
from importlib.resources import files
from types import MappingProxyType
from typing import cast

from .models import InputValue, ResolvedInputs, freeze

MODEL_VERSION = "decarbsteel-v5-typescript-compat-2"
ASSUMPTIONS_VERSION = "v5-defaults-1"


@dataclass(frozen=True)
class RunMetadata:
    """Versions, exact inputs, and source hashes used for one calculation."""

    scenario_id: str
    baseline: str
    package_version: str
    model_version: str
    assumptions_version: str
    fingerprint: str
    calculated_at: str
    resolved_inputs: Mapping[str, InputValue]
    overrides: Mapping[str, object]
    source_manifest: Mapping[str, str]


def make_metadata(inputs: ResolvedInputs, overrides: Mapping[str, object]) -> RunMetadata:
    """Fingerprint model versions and values; exclude time and human scenario labels."""
    from . import __version__

    manifest = json.loads(
        files("decarbsteel").joinpath("data/source_manifest.json").read_text(encoding="utf-8")
    )
    content = {
        "package": __version__,
        "model": MODEL_VERSION,
        "assumptions": ASSUMPTIONS_VERSION,
        "baseline": inputs.baseline,
        "inputs": dict(inputs.cells),
        "sources": manifest,
    }
    digest = hashlib.sha256(
        json.dumps(content, sort_keys=True, allow_nan=False).encode()
    ).hexdigest()
    return RunMetadata(
        inputs.scenario_id,
        inputs.baseline,
        __version__,
        MODEL_VERSION,
        ASSUMPTIONS_VERSION,
        digest,
        datetime.now(UTC).isoformat(),
        inputs.cells,
        cast(Mapping[str, object], freeze(overrides)),
        MappingProxyType(manifest),
    )
