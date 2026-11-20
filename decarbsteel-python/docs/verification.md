# Verification record

Executed locally on October 20, 2026, with Python 3.14.3 and Node 25.9.0. This records reproducibility and porting checks, not a complete independent scientific validation.

## Numerical references

- Excel fidelity: all 9 shared harness scenarios, 53 pathways, and 5 metrics pass: 2,385 metric comparisons in 477 pathway tests. Tolerance is the unchanged harness definition: 0.5% relative, or absolute error <= 0.005 when expected is zero. Worst observed harness relative-error measure is approximately 0.24428%, within the original tolerance.
- Live TypeScript conformance: 145 scenarios compare resolved source inputs, every returned process intermediate, all private compatibility-record pathway metadata, and final numerical metrics. Cases include default, every editable input, all dropdown options, hot/cold feeds, both grades, hydrogen bounds and source methods, capture and charge-share changes, material factors/prices, all CAPEX choices, and 16 reproducibly randomized combined configurations.
- Conformance tolerance: `rel=1e-12`, `abs=1e-9`. Expected values come from actual TypeScript execution, not Python-generated expectations. Key sets, ordering, and nonnumeric values must match exactly. Clarified public pellet-grade metadata is an intentional exception documented in Decision 7.
- Catalog checks compare all 94 packaged input definitions and defaults, plus the generated complete scenario, against actual website definitions.
- The source manifest covers engine/input source, workbook, introduction, and Excel harness. Tests reject unreviewed source drift.

## Functional checks

The pytest suite reports **707 passing tests**, including API/schema validation, duplicate/null/nonfinite/unknown inputs, explicit singular-input handling, immutable snapshots, scenario and website round trips, exact input replay and fingerprints, tidy CSV/JSON, DRI/BOF closure diagnostics, deliberate residual perturbation, carbon-price unit conversion, and the maintenance identity.

Focused regressions preserve existing equipment-sizing couplings, independent BF/DRI capture rates, and on-site hydrogen scope allocation. JavaScript tie rounding and the small enthalpy coefficient are checked. Optional pandas tables and real Matplotlib figures are tested with those extras installed. Import-time tests verify no model-data reads, root logging configuration, or optional-library imports.

The existing website suite also remains green: `npm test -- --run` reports 514 passing tests. No website calculation source was edited.

## Commands executed

```bash
python -m ruff check .
python -m ruff format --check .
python -m mypy
python -m pytest -q
python examples/run_scenario.py
python examples/compare_scenarios.py
python examples/sensitivity_study.py
python -m build --no-isolation
python tools/smoke_install.py dist/decarbsteel-0.1.0.dev0-py3-none-any.whl
```

The local environment already contained build dependencies, hence `--no-isolation` avoids unnecessary downloads. Both the source distribution and a wheel built from it succeed.

The clean-wheel check creates a separate temporary virtual environment, installs with `--no-index --no-deps`, changes directory outside the checkout, imports every package module, reads packaged resources, runs all 53 pathways, checks the BF-BOF reference cost, serializes results, loads the full scenario template, changes metallization, and runs sensitivity. Optional tables/plots fail with actionable installation messages when their dependencies are absent. Runtime does not require Node, Excel, checkout paths, or scientific-Python extras.

Representative outputs: default BF-BOF production cost is 443.90522106082665 USD/tLS. The sparse `my_plant.json` example returns 53 pathways and BF-BOF production cost about 579.57 USD/tLS. Full precision is preserved in JSON and fingerprints.

## CI and remaining limitations

`.github/workflows/python-library.yml` configures Python 3.11/3.14, Node 24, Ruff, strict mypy, tests with table/plot extras, examples, builds, and clean-wheel installation. Remote GitHub Actions execution has not been observed; local execution used Python 3.14 only. Separate minimum-version optional-dependency environments were not tested locally.

The Excel-harness generation pipeline was not rerun in Excel or LibreOffice. Existing harness values were consumed unchanged, and suspected formula issues were documented rather than corrected. Full physics validation, industrial feasibility limits, unused workbook formulas, new pathway assumptions, licensing approval, and public publication are not claimed. See [known issues](known_issues.md) and [coverage](coverage.md).
