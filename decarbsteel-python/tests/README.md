# Tests

Run `python -m pytest` from the package directory.

- `test_fidelity.py`: directly reads the shared Excel harness; 477 pathway tests check 2,385 metrics at the harness's original tolerance.
- `test_conformance.py`: compares complete numerical output trees with the actual TypeScript engine across 145 scenarios, and verifies source checksums.
- `test_regressions.py`: exact existing equipment-sizing dependency sets, independent CCS controls, on-site hydrogen scopes, and preserved assumptions.
- `test_api.py`: defaults, all input metadata, validation/error causes, JSON/website exchange, exports, immutable snapshots, provenance/replay, financial and mass-balance invariants, sweeps, and import-time behavior.
- `test_optional_adapters.py`: actual pandas tables and Matplotlib response plots when those extras are installed.

The TypeScript oracle needs Node 24+ and the adjacent web source/dependencies. If Node is absent, those tests skip explicitly; CI installs it. Excel tests need `../spec/` from this repository, but no Excel application. Optional adapter tests skip when their libraries are not installed.

Expected Excel values come from the existing harness, not Python outputs. TypeScript comparisons use independent live source execution and `rel=1e-12, abs=1e-9`. No fixture is silently regenerated to make the Python implementation pass.
