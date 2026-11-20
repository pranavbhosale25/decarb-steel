"""Numerical compatibility conventions required by the Version 5 reference."""

import math


def js_round(value: float) -> float:
    """Round half toward positive infinity, as JavaScript Math.round does.

    Python's round uses ties to even, which changes BF regression outputs.
    """
    return float(math.floor(value + 0.5))
