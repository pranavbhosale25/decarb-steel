"""Explicit balance checks and notices about the inherited model assumptions."""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

from .models import CalculationError, ResolvedInputs


@dataclass(frozen=True)
class Diagnostic:
    """A check or compatibility notice with units and a named process boundary."""

    code: str
    severity: str
    message: str
    process: str
    residual: float | None = None
    unit: str | None = None


def check_finite(value: object, location: str = "results") -> None:
    """Reject non-finite numerical outputs, retaining the affected field path."""
    if isinstance(value, Mapping):
        for key, child in value.items():
            check_finite(child, f"{location}.{key}")
    elif isinstance(value, (list, tuple)):
        for i, child in enumerate(value):
            check_finite(child, f"{location}[{i}]")
    elif isinstance(value, (int, float)) and not math.isfinite(value):
        raise CalculationError(
            f"Non-finite output at {location}; check composition and charge shares"
        )


def collect_diagnostics(raw: dict[str, Any], inputs: ResolvedInputs) -> tuple[Diagnostic, ...]:
    """Check exposed DRI fractions and BOF iron closure; disclose legacy exceptions.

    This is not a complete independent validation of the process physics. Some
    source calculations intentionally omit streams and do not expose full balances.
    """
    pm = raw["processModel"]
    checks = []
    for grade in ("bfGrade", "drGrade"):
        dri = pm["driMassEnergy"][grade]
        residual = (
            sum(
                dri[k]
                for k in ("feFractionDri", "feOFractionDri", "gangueFractionDri", "cFractionDri")
            )
            - 1
        )
        checks.append(
            Diagnostic(
                "DRI-MASS",
                "ok" if abs(residual) < 1e-10 else "warning",
                f"{grade} DRI mass fractions sum to one",
                "dri_mass_energy",
                residual,
                "mass fraction",
            )
        )
    c = inputs.cells
    bof = pm["bofMassBalance"]
    residual = (
        bof["massHmPerTls"] * (1 - float(c["B31"]) - 0.004)
        + bof["massScrapPerTls"] * float(c["B27"])
        - 1000 * (1 - float(c["B26"]))
    )
    checks.append(
        Diagnostic(
            "BOF-FE",
            "ok" if abs(residual) < 1e-7 else "warning",
            "Iron closure per tonne liquid steel",
            "bof_mass_balance",
            residual,
            "kg Fe/tLS",
        )
    )
    checks.extend(Diagnostic("TS-001", "warning", text, "inputs") for text in inputs.notices)
    checks.extend(
        (
            Diagnostic(
                "WB-002",
                "notice",
                "ESF electricity uses the conventional price even when green power is selected",
                "esf",
            ),
            Diagnostic(
                "WB-008",
                "notice",
                "ESF hot-branch temperature depends on the EAF feed-temperature selector",
                "esf_mass_energy",
            ),
            Diagnostic(
                "WB-013",
                "notice",
                "ESF heat loss remains zero; EAF uses a scrap-calibrated absolute loss",
                "esf_mass_energy",
            ),
        )
    )
    return tuple(checks)
