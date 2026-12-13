# Verification

Local workbook-compatible verification: December 13, 2026, using Python 3.14.3 and Node.js 25.9.0. These checks cover implementation consistency and workbook-reference agreement. They do not independently validate every process assumption.

## Numerical checks

- Web: 514 tests across the Excel fidelity and input-dependency suites.
- Python: 707 tests covering numerical agreement, scenarios, validation, diagnostics, exports, optional adapters, and analysis workflows.
- Excel references: nine scenarios, 53 pathways, and five metrics, giving 2,385 comparisons. The unchanged harness tolerance is 0.5% relative error, or an absolute error of 0.005 when the expected value is zero.
- TypeScript conformance: 145 scenarios covering individual inputs, dropdown options, and reproducibly randomized combinations. Resolved inputs, process intermediates, and final results use `rel=1e-12`, `abs=1e-9`; nonnumeric values and record keys must agree exactly.
- Catalog: all 94 controls and defaults, plus the complete scenario template, are compared with the website definitions.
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

## Workbook compatibility and limits

This branch preserves the pre-correction engine at commit `cc945e3`. It contains no corrected-formula implementation or calculation-mode input. The original workbook, input catalog, numerical defaults, and Excel reference harness are retained. See [Workbook compatibility](../../WORKBOOK_COMPATIBILITY.md).

Known workbook errors and pre-correction port limitations remain intentional compatibility constraints. Excel and LibreOffice recalculation across all inputs was not performed, and passing the reference harness at its stated tolerance does not establish exact equality for every possible scenario. Independent physics validation and broader industrial-feasibility checks remain separate work.
