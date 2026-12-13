# Verification

Local handoff verification: December 13, 2026, using Python 3.14.3 and Node.js 25.9.0. These checks cover implementation consistency and tested formula corrections. They do not independently validate every process assumption.

## Numerical checks

- Web: 556 tests across the Excel fidelity, input-dependency, and calculation-correction suites.
- Python: 862 tests covering numerical agreement, scenarios, validation, diagnostics, exports, optional adapters, and analysis workflows.
- Excel references: nine scenarios, 53 pathways, and five metrics, giving 2,385 comparisons. The unchanged harness tolerance is 0.5% relative error, or an absolute error of 0.005 when the expected value is zero.
- TypeScript conformance: 294 scenarios spanning both calculation modes, individual inputs, dropdown options, and reproducibly randomized combinations. Resolved inputs, process intermediates, and final results use `rel=1e-12`, `abs=1e-9`; nonnumeric values and record keys must agree exactly.
- Catalog: all 95 controls and defaults, plus the complete scenario template, are compared with the website definitions.
- Provenance: source hashes cover the engine, input definitions, original workbook, introduction, and fidelity harness.

## Development checks

From the web directory:

```bash
npm run build
npm run lint
```

From the Python package directory, with the development extras installed:

```bash
python -m pytest -q
python -m ruff check .
python -m ruff format --check .
python -m mypy
python -m build
python tools/smoke_install.py dist/decarbsteel-0.1.0.dev0-py3-none-any.whl
```

The production web build, Python lint and format checks, and strict type checking pass. Packaging produces a source distribution and a wheel. The installation check uses an isolated environment outside the checkout and verifies packaged resources, all 53 pathways, scenario loading, serialization, overrides, sensitivity analysis, and optional-dependency error messages.

The CI configuration tests Python 3.11 and 3.14 with Node.js 24. Local verification above used Python 3.14.3; it does not claim a separate local run on every supported version.

## Calculation corrections and limits

The original `workbook-v5` mode remains the default. The optional `corrected-v1` mode applies reviewed workbook corrections. Financial-input and steel-composition port fixes apply in both modes. See [Calculation fixes](../../FIXED_CALCULATIONS.md) for the changes, numerical examples, and remaining assumptions.

Excel and LibreOffice recalculation was unavailable during the correction review. The reference workbook and harness remain unchanged, and no complete independent mass, carbon, or energy-balance certification is claimed. Full physics validation, industrial feasibility, unused workbook formulas, and new process assumptions remain separate work.
