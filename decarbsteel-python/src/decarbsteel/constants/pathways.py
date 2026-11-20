"""Calculations ported from decarbsteel-web/src/engine/constants/pathwayRegistry.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

# The 53 pathway rows from 'Exhaustive Results' (rows 4-60 on that sheet,
# excluding the 4 section-header rows at 20, 23, 36, 49 which carry no data).
# `row` is the literal source row number, kept for traceability.
PATHWAY_REGISTRY = [
    {"row": 4, "pathway": "BF-BOF", "pelletGrade": "BF-Grade Pellets in BF Only"},
    {"row": 5, "pathway": "BF(Scrap)-BOF", "pelletGrade": None},
    {"row": 6, "pathway": "BF(H2)-BOF", "pelletGrade": None},
    {"row": 7, "pathway": "BF-CCS-BOF", "pelletGrade": None},
    {
        "row": 8,
        "pathway": "BF(NG-DRI)-BOF",
        "pelletGrade": "BF-Grade Pellets in BF; BF-Grade Pellets in DRI Production",
    },
    {"row": 9, "pathway": "BF(NG-DRI(CCS))-BOF", "pelletGrade": None},
    {"row": 10, "pathway": "BF-(H2-DRI)-BOF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 11, "pathway": "BF-(H2-DRI)-BOF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 12, "pathway": "BF-(H2-DRI)-BOF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 13, "pathway": "BF(Flex-DRI)-BOF", "pelletGrade": None},
    {
        "row": 14,
        "pathway": "BF-(NG-DRI)-BOF",
        "pelletGrade": "BF-Grade Pellets in BF; DR-Grade Pellets in DRI Production",
    },
    {"row": 15, "pathway": "BF-(NG-DRI(CCS))-BOF", "pelletGrade": None},
    {"row": 16, "pathway": "BF-(H2-DRI)-BOF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 17, "pathway": "BF-(H2-DRI)-BOF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 18, "pathway": "BF-(H2-DRI)-BOF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 19, "pathway": "BF(Flex-DRI)-BOF", "pelletGrade": None},
    {"row": 21, "pathway": "Scrap-EAF", "pelletGrade": "-"},
    {"row": 22, "pathway": "Pig Iron-EAF", "pelletGrade": "BF Grade Pellets in BF"},
    {"row": 24, "pathway": "NG-DRI-EAF", "pelletGrade": "BF-Grade"},
    {"row": 25, "pathway": "NG-DRI(CCS)-EAF", "pelletGrade": None},
    {"row": 26, "pathway": "H2-DRI-EAF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 27, "pathway": "H2-DRI-EAF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 28, "pathway": "H2-DRI-EAF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 29, "pathway": "Flex-DRI-EAF", "pelletGrade": None},
    {"row": 30, "pathway": "NG-DRI-EAF", "pelletGrade": "DR-Grade"},
    {"row": 31, "pathway": "NG-DRI(CCS)-EAF", "pelletGrade": None},
    {"row": 32, "pathway": "H2-DRI-EAF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 33, "pathway": "H2-DRI-EAF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 34, "pathway": "H2-DRI-EAF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 35, "pathway": "Flex-DRI-EAF", "pelletGrade": None},
    {"row": 37, "pathway": "NG-DRI-ESF-EAF", "pelletGrade": "BF-Grade"},
    {"row": 38, "pathway": "NG-DRI(CCS)-ESF-EAF", "pelletGrade": None},
    {"row": 39, "pathway": "H2-DRI-ESF-EAF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 40, "pathway": "H2-DRI-ESF-EAF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 41, "pathway": "H2-DRI-ESF-EAF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 42, "pathway": "Flex-DRI-ESF-EAF", "pelletGrade": None},
    {"row": 43, "pathway": "NG-DRI-ESF-EAF", "pelletGrade": "DR-Grade"},
    {"row": 44, "pathway": "NG-DRI(CCS)-ESF-EAF", "pelletGrade": None},
    {"row": 45, "pathway": "H2-DRI-ESF-EAF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 46, "pathway": "H2-DRI-ESF-EAF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 47, "pathway": "H2-DRI-ESF-EAF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 48, "pathway": "Flex-DRI-ESF-EAF", "pelletGrade": None},
    {"row": 50, "pathway": "NG-DRI-ESF-BOF", "pelletGrade": "BF-Grade"},
    {"row": 51, "pathway": "NG-DRI(CCS)-ESF-BOF", "pelletGrade": None},
    {"row": 52, "pathway": "H2-DRI-ESF-BOF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 53, "pathway": "H2-DRI-ESF-BOF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 54, "pathway": "H2-DRI-ESF-BOF – Hydrogen for H2 Preheating", "pelletGrade": None},
    {"row": 55, "pathway": "Flex-DRI-ESF-BOF", "pelletGrade": None},
    {"row": 56, "pathway": "NG-DRI-ESF-BOF", "pelletGrade": "DR-Grade"},
    {"row": 57, "pathway": "NG-DRI(CCS)-ESF-BOF", "pelletGrade": None},
    {"row": 58, "pathway": "H2-DRI-ESF-BOF – Electricity for H2 Preheating", "pelletGrade": None},
    {"row": 59, "pathway": "H2-DRI-ESF-BOF – Natural Gas for H2 Preheating", "pelletGrade": None},
    {"row": 60, "pathway": "H2-DRI-ESF-BOF – Hydrogen for H2 Preheating", "pelletGrade": None},
]
