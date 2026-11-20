"""Structured results and optional output formatting, separate from calculation."""

from __future__ import annotations

import csv
import io
import json
import re
from collections.abc import Mapping
from dataclasses import asdict, dataclass, fields
from importlib import import_module
from pathlib import Path
from typing import Any

from .diagnostics import Diagnostic
from .metadata import RunMetadata
from .models import MetricSet, PathwayResult, freeze, thaw


def snake_name(name: str) -> str:
    """Translate source record names into consistent Python names."""
    return re.sub(
        r"([a-z0-9])([A-Z])", r"\1_\2", re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1_\2", name)
    ).lower()


def python_records(value: Any) -> Any:
    """Convert nested reference records to Python field names without rounding."""
    if isinstance(value, dict):
        return {
            snake_name(k) if isinstance(k, str) else str(k): python_records(v)
            for k, v in value.items()
        }
    if isinstance(value, list):
        return [python_records(v) for v in value]
    return value


@dataclass(frozen=True)
class EngineResults:
    """All 53 pathway variants, intermediate results, diagnostics, and provenance."""

    pathways: tuple[PathwayResult, ...]
    process_model: Mapping[str, object]
    metadata: RunMetadata
    diagnostics: tuple[Diagnostic, ...]

    def __post_init__(self) -> None:
        object.__setattr__(self, "process_model", freeze(self.process_model))

    def get_pathway(self, name: str | int, *, pellet_grade: str | None = None) -> PathwayResult:
        """Select by stable ID, workbook row, or label; reject ambiguous labels."""
        matches = [
            p
            for p in self.pathways
            if name in (p.pathway_id, p.row, p.pathway)
            and (pellet_grade is None or p.pellet_grade == pellet_grade)
        ]
        if len(matches) != 1:
            raise KeyError(
                f"Expected one pathway for {name!r}, grade={pellet_grade!r}; found {len(matches)}. Use a row or pathway_id."
            )
        return matches[0]

    def get_process(self, name: str) -> Mapping[str, object]:
        """Return immutable process values with Python names and source output bases."""
        value = self.process_model[name]
        if not isinstance(value, Mapping):
            raise KeyError(name)
        return value

    def to_records(self) -> list[dict[str, object]]:
        """Return one tidy row per scenario, pathway, and reported metric."""
        records = []
        for pathway in self.pathways:
            for spec in fields(MetricSet):
                records.append(
                    {
                        "scenario_id": self.metadata.scenario_id,
                        "pathway_id": pathway.pathway_id,
                        "pathway": pathway.pathway,
                        "pellet_grade": pathway.pellet_grade,
                        "metric": spec.name,
                        "unit": "USD/tLS" if "cost" in spec.name else "kg CO2/tLS",
                        "value": getattr(pathway.metrics, spec.name),
                    }
                )
        return records

    def to_dict(self) -> dict[str, Any]:
        """Return a fully resolved, finite JSON-compatible document."""
        metadata = {
            key: thaw(getattr(self.metadata, key)) for key in self.metadata.__dataclass_fields__
        }
        return {
            "schema": "decarbsteel.python.results",
            "schema_version": 1,
            "pathways": [asdict(p) for p in self.pathways],
            "process_model": thaw(self.process_model),
            "metadata": metadata,
            "diagnostics": [asdict(d) for d in self.diagnostics],
        }

    def to_json(self, path: str | Path | None = None) -> str:
        """Serialize full precision results; optionally write them to a UTF-8 file."""
        text = json.dumps(self.to_dict(), indent=2, allow_nan=False) + "\n"
        if path is not None:
            Path(path).write_text(text, encoding="utf-8")
        return text

    def to_csv(self, path: str | Path | None = None) -> str:
        """Serialize tidy metrics with units; optionally write them to a file."""
        records = self.to_records()
        stream = io.StringIO(newline="")
        writer = csv.DictWriter(stream, fieldnames=list(records[0]))
        writer.writeheader()
        writer.writerows(records)
        text = stream.getvalue()
        if path is not None:
            Path(path).write_text(text, encoding="utf-8")
        return text

    def to_dataframe(self) -> Any:
        """Return a tidy pandas DataFrame; install decarbsteel[tables] to use it."""
        try:
            pd = import_module("pandas")
        except ImportError as exc:
            raise ImportError("Install decarbsteel[tables] for DataFrame output") from exc
        return pd.DataFrame(self.to_records())
