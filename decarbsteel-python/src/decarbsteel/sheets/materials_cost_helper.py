"""Material contributions per tonne of the process output.

Source: src/engine/sheets/materialsCostHelper.ts. An omitted factor means
that this row has no contribution to that scope, rather than missing input data.
Non-finite supplied factors are rejected at the public input boundary.
"""

from collections.abc import Mapping, Sequence


def rollup_materials(
    rows: Sequence[Mapping[str, float]], extra_terms: Mapping[str, float] | None = None
) -> dict[str, float]:
    """Sum quantity times unit price/emissions; retain source scope conventions."""
    result = {
        key: (extra_terms or {}).get(key, 0.0)
        for key in ("variableCost", "scope1", "scope2", "scope3")
    }
    for row in rows:
        for output, factor in (
            ("variableCost", "price"),
            ("scope1", "scope1Factor"),
            ("scope2", "scope2Factor"),
            ("scope3", "scope3Factor"),
        ):
            if factor in row:
                result[output] += row["quantity"] * row[factor]
    return result


def add_rollups(*rollups: Mapping[str, float]) -> dict[str, float]:
    """Add rollups without changing the supplied records."""
    return {
        key: sum(row[key] for row in rollups)
        for key in ("variableCost", "scope1", "scope2", "scope3")
    }
