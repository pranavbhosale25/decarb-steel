"""Calculations ported from decarbsteel-web/src/engine/types.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..sheets.sheet06_production_cost import DEFAULT_CAPEX_SCENARIOS

# Strongly-typed engine inputs. Note 'MAX' sentinels on scrapRatioInBf/driRatioInBf
# are NOT pre-resolved here : sheet09-bfOperationalConstraints.ts's
# computeBfOperationalConstraints() resolves them (0.327/0.362 respectively),
# since that resolution is itself part of the modeled calculation chain.
# Workbook-default values for the advanced inputs above, for use until resolveInputs.ts
# reads them from the UI's AdvancedInputs state.
DEFAULT_ADVANCED_INPUTS: dict[str, Any] = {
    "maintenanceRate": 0.045,
    "pctCInSteel": 0.001,
    "feFractionScrap": 0.94,
    "sio2FractionScrap": 0.01,
    "cContentOfHotMetal": 0.04,
    "metallizationRate": 0.94,
    "cContentDri": 0.02,
    "driCcsCaptureRate": 0.9,
    "shaftTempK": 1073,
    "h2FeedRatio": 4.75,
    "esfDriFeedTemp": ("Hot"),
    "h2CostBound": ("Assume Middle Value"),
    "h2EmissionsBound": ("Assume Middle Value"),
    "capexScenarios": ({**DEFAULT_CAPEX_SCENARIOS}),
}
