"""
One-time extraction: backward-slice the formula dependency graph of
decarbSTEEL v5_update.xlsx starting from the 'Exhaustive Results' sheet's
53-pathway output cells (C4:L60), across all sheets, and dump every cell
on the critical path as {sheet, address, formula, cached_value}.

Usage: python3 spec/tools/extract_formula_manifest.py
Output: spec/tools/formula_manifest.json
"""
import json
import re
import warnings
from collections import deque

import openpyxl
from openpyxl.worksheet.formula import ArrayFormula

warnings.filterwarnings("ignore")

WORKBOOK = "spec/decarbSTEEL v5_update.xlsx"
OUTPUT = "spec/tools/formula_manifest.json"

wb_f = openpyxl.load_workbook(WORKBOOK, data_only=False)
wb_v = openpyxl.load_workbook(WORKBOOK, data_only=True)

SHEET_NAMES = wb_f.sheetnames
SHEET_SET = set(SHEET_NAMES)

# Matches optional ('Sheet Name'!  or  SheetName!) prefix, then a cell ref,
# optionally a :cellref range end.
CELL_REF_RE = re.compile(
    r"(?:'([^']+)'!|([A-Za-z_][A-Za-z0-9_. ]*)!)?"
    r"\$?([A-Z]{1,3})\$?([0-9]{1,7})"
    r"(?::\$?([A-Z]{1,3})\$?([0-9]{1,7}))?"
)


def col_to_idx(col):
    idx = 0
    for ch in col:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return idx


def idx_to_col(idx):
    s = ""
    while idx > 0:
        idx, rem = divmod(idx - 1, 26)
        s = chr(rem + ord("A")) + s
    return s


def expand_refs(formula, current_sheet):
    """Yield (sheet, cell_address) for every reference found in a formula string."""
    if not isinstance(formula, str) or not formula.startswith("="):
        return
    for m in CELL_REF_RE.finditer(formula):
        quoted_sheet, bare_sheet, c1, r1, c2, r2 = m.groups()
        sheet = quoted_sheet or bare_sheet or current_sheet
        if sheet not in SHEET_SET:
            # bare_sheet false positive (e.g. a function name fragment) - skip
            if bare_sheet:
                continue
            sheet = current_sheet
        if c2 and r2:
            # range - expand, but cap size defensively
            c1i, c2i = col_to_idx(c1), col_to_idx(c2)
            r1i, r2i = int(r1), int(r2)
            if c1i > c2i:
                c1i, c2i = c2i, c1i
            if r1i > r2i:
                r1i, r2i = r2i, r1i
            n_cells = (c2i - c1i + 1) * (r2i - r1i + 1)
            if n_cells > 20000:
                # whole-column-ish reference; skip expansion, not a real dependency slice target
                continue
            for ci in range(c1i, c2i + 1):
                for ri in range(r1i, r2i + 1):
                    yield (sheet, f"{idx_to_col(ci)}{ri}")
        else:
            yield (sheet, f"{c1}{r1}")


def get_cell(sheet, addr):
    return wb_f[sheet][addr], wb_v[sheet][addr]


visited = set()
manifest = {}
queue = deque()

# Seed: Exhaustive Results rows 4-60, columns C-L (skip A/B labels, skip header rows)
er = "Exhaustive Results"
for row in range(4, 61):
    for col in "CDEFGHIJKL":
        queue.append((er, f"{col}{row}"))

while queue:
    sheet, addr = queue.popleft()
    key = (sheet, addr)
    if key in visited:
        continue
    visited.add(key)

    try:
        cf, cv = get_cell(sheet, addr)
    except KeyError:
        continue

    formula = cf.value
    cached = cv.value

    if isinstance(formula, ArrayFormula):
        formula = formula.text
    if isinstance(cached, (bytes,)):
        cached = None

    manifest[f"{sheet}!{addr}"] = {
        "sheet": sheet,
        "address": addr,
        "formula": formula if isinstance(formula, str) and formula.startswith("=") else None,
        "literal": None if isinstance(formula, str) and formula.startswith("=") else formula,
        "cached_value": cached,
    }

    if isinstance(formula, str) and formula.startswith("="):
        for ref_sheet, ref_addr in expand_refs(formula, sheet):
            if (ref_sheet, ref_addr) not in visited:
                queue.append((ref_sheet, ref_addr))

print(f"Total cells in dependency slice: {len(manifest)}")
by_sheet = {}
for v in manifest.values():
    by_sheet[v["sheet"]] = by_sheet.get(v["sheet"], 0) + 1
for sheet in SHEET_NAMES:
    if sheet in by_sheet:
        print(f"  {sheet}: {by_sheet[sheet]} cells")

with open(OUTPUT, "w") as f:
    json.dump(manifest, f, indent=1, default=str)

print(f"\nWritten to {OUTPUT}")
