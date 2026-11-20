"""Optional plotting adapter; Matplotlib is never imported by the core engine."""

from __future__ import annotations

from dataclasses import fields
from importlib import import_module
from typing import Any

from ..analysis.sweeps import SweepResult, _axis_cell
from ..inputs import input_specs
from ..models import MetricSet


def plot_sensitivity(
    study: SweepResult,
    *,
    input_name: str,
    pathway: str | int,
    metric: str = "production_cost_usd_per_tls",
    ax: Any = None,
) -> Any:
    """Plot a pathway against an input; return Matplotlib axes.

    For one-at-a-time studies, select only baseline and that input's runs.
    Install decarbsteel[plots] to use this adapter.
    """
    cell = _axis_cell(input_name)
    if cell not in study.input_cells:
        raise ValueError(f"{cell} was not varied in this study")
    if metric not in {field.name for field in fields(MetricSet)}:
        raise ValueError(f"Unknown metric: {metric}")
    try:
        pyplot = import_module("matplotlib.pyplot")
    except ImportError as exc:
        raise ImportError("Install decarbsteel[plots] for sensitivity plots") from exc
    if ax is None:
        _, ax = pyplot.subplots()
    baseline = study.results[0].metadata.resolved_inputs
    points = [
        (
            float(result.metadata.resolved_inputs[cell]),
            getattr(result.get_pathway(pathway).metrics, metric),
        )
        for i, result in enumerate(study.results)
        if (
            (i == 0 or study.varied_cells[i] == cell)
            if study.design == "one_at_a_time"
            else all(
                result.metadata.resolved_inputs[other] == baseline[other]
                for other in study.input_cells
                if other != cell
            )
        )
    ]
    x, y = zip(*sorted(points), strict=True)
    ax.plot(x, y, marker="o")
    spec = next(spec for spec in input_specs() if spec.cell == cell)
    ax.set_xlabel(f"{spec.label} ({spec.unit})" if spec.unit else spec.label)
    unit = "USD/tLS" if "cost" in metric else "kg CO2/tLS"
    ax.set_ylabel(f"{metric} ({unit})")
    return ax
