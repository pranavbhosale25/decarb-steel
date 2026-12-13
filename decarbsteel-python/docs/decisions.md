# Implementation decisions

Implementation date: October 20, 2026. Behavior version: `decarbsteel-v5-typescript-compat-2` (December 2026: plant financial inputs and EAF steel composition now read live, and the `model_behavior` input selects `workbook-v5` or `corrected-v1` formulas; see `FIXED_CALCULATIONS.md`). Assumptions: `v5-defaults-1`. Package version: `0.1.0.dev0`. This is a local research development build, not a published or scientifically revalidated release.

## 1. Numerical scope and reference hierarchy

Port every executable calculation in the existing TypeScript engine, including all 14 sheet modules, live equipment sizing for all 18 plant configurations, all 53 pathway variants, and every returned process intermediate. The executable TypeScript source is the detailed conformance reference; the existing Excel fidelity harness is a separate acceptance reference. Do not implement the website UI, figures, or an Excel interpreter in Python.

This is complete coverage of the current engine, not a claim that every formula in the workbook has been rewritten. Sheet 14 implements only critical-path enthalpies. Sheet 8 preserves the engine's fixed on-site production assumptions rather than building a general hydrogen plant simulator. See [coverage](coverage.md).

## 2. Preserve results rather than silently correct model assumptions

Retain workbook quirks and existing TypeScript fixes. No emission factor, financial assumption, or physical formula has been newly invented. Issues are described in [known issues](known_issues.md). Future corrected behavior needs an explicit model-version change, reference review, regression tests, and an explanation of affected results. There is no hidden corrected-model mode.

## 3. Simple boundaries, no mandatory third-party runtime dependency

`models.py` defines immutable public dataclasses. `inputs.py` resolves the catalog and validates inputs. `scenarios.py` owns JSON/filesystem handling. `_resolve.py`, `_engine.py`, constants, and sheet modules perform numerical work without filesystem, UI, network, logging configuration, or framework dependencies. `metadata.py` adds provenance after evaluation; `results.py` handles serialization. Analysis composes normal runs, and optional adapters import pandas/Matplotlib only when called.

Importing the package does not read model data or configure logging. Small fixed arithmetic expressions in constants are evaluated normally. Catalog data is lazily read on explicit API use. No global scenario state, result cache, or mutable default argument is used. Private source constant tables are treated as read-only. Public nested results, scenarios, and resolved inputs are immutable snapshots.

## 4. Arithmetic preservation and migration method

A one-time development syntax translator used the TypeScript compiler AST to retain operator grouping and literal precision across the sheet functions. It was followed by Python-specific review, strict typing at module boundaries, formatting, and full numerical conformance tests. The translator is not used at runtime and must not overwrite maintained code without review.

Use Python binary64 arithmetic without rounding outputs. JavaScript `Math.round` is represented by `floor(x + 0.5)`, rather than Python's ties-to-even `round`. The model does not consume the sign of negative zero. Preserve the tiny Sheet 14 I303 coefficient `1.54356514e-19`. Missing optional material emissions factors contribute nothing; an explicitly supplied zero remains zero. Invalid factors are not silently converted to zero.

## 5. Input names, defaults, and provenance

Use a single 95-control catalog extracted from the actual website definitions, not just the smaller TypeScript engine fallback input object. This includes 16 base controls, 79 advanced controls, and each source cell, unit, bound, option, tooltip, and engine binding. The baseline therefore matches the shipped website. `examples/scenarios/all_inputs.json` is the complete grouped template; `my_plant.json` is a sparse scenario example.

Canonical names are snake_case and grouped by the source base/advanced sections. Workbook cell aliases remain accepted; `PC_` distinguishes production-cost sheet inputs. Three aliases from the earlier agreed example remain supported. Unknown names, duplicate aliases, explicit null, invalid selections, and nonfinite values are errors. Omission means baseline, not zero. Read-only source display cells can be retained unchanged for interchange, but changing them is an error.

Inactive editable controls remain present for honest source coverage and website compatibility. Changing them produces a structured diagnostic and a lazy WARNING with the scenario ID. Display-only selectors do not reduce the exhaustive results. Premium controls do not automatically recalculate independently editable price/emissions cells because the existing engine does not do so.

## 6. Public typing versus internal source records

The supported public API uses frozen dataclasses for scenario definitions, resolved inputs, pathway metrics, pathway results, metadata, and diagnostics. Process intermediates are immutable mappings with snake_case keys. Private sheet functions retain source record structures and camelCase keys, using `Any` where the source has heterogeneous records; this is a deliberate compatibility boundary, not a claim that every internal dictionary has a separate static model. Scalar and function boundaries are annotated, and strict mypy checks the package. Optional DataFrames and plotting objects return the external library's native object.

This avoids duplicating a large schema before the scientific model settles. A future typed process API can be added without changing the numerical sheet implementation. Private functions and source dictionaries are not stable public APIs.

## 7. Identity and presentation changes

Use `v5-row-N` as a stable pathway ID since labels repeat across grades. Preserve source pathway text and numeric order; infer the grade for continuation rows instead of returning the source's blank group-heading metadata. For BF plus DRI pathways, the grade identifies DRI pellets; the BF still uses its own burden assumptions. Only Scrap-EAF has no pellet grade. This is a metadata improvement, not a numerical change.

Convert source process keys to snake_case at the public boundary. Preserve misleading legacy field suffixes where renaming would hide source correspondence, and document their actual basis. JSON process row keys are strings. Results retain full precision and output a versioned result schema, tidy metrics with units, exact resolved inputs, original overrides, diagnostics, and source hashes.

## 8. Stricter failure behavior

The website importer clamps or skips invalid values; Python rejects them. Unsupported schemas/baselines and duplicate JSON keys fail explicitly. UI-permitted zero furnace primary shares are rejected because the reference equations divide by them even though Scrap-EAF is also calculated. Reject impossible scrap Fe-plus-silica totals and carbon fractions with zero denominators. Arithmetic exceptions preserve their causes as `CalculationError`; nonfinite results and negative EAF charge masses also fail.

These safeguards intentionally differ from JavaScript's propagation of Infinity/NaN or the UI's lenient import. They are not a complete industrial feasibility validator. No warning is used as permission to silently invent a missing scientific assumption.

## 9. Provenance and repeatability

Store package, model behavior, assumptions version, baseline ID, all resolved inputs, original overrides, calculation time, and a SHA-256 source manifest. Fingerprints include numerical inputs, baseline, versions, and source hashes; human labels, descriptions, and timestamps are excluded. The manifest includes engine source, input definitions, workbook, introduction, and harness. Replaying `metadata.resolved_inputs` reproduces results. Input changes that are inactive still change the fingerprint, as the requested configuration changed.

Hashes identify the reviewed source, not the code currently found elsewhere on a user's machine. Development tests detect source changes; installed runs do not scan the repository. Release maintainers must bump versions whenever maintained Python behavior changes.

## 10. Diagnostics, analysis, and deferred scientific features

Report DRI fraction closure for both grades and BOF iron closure, with explicit tolerances and units. Inherited energy/carbon inconsistencies are documented instead of forcing balances to close. No complete total-mass, carbon, or energy validation is claimed because the source does not expose consistent complete stream inventories.

Provide ordered batches, Cartesian grids with a run-count guard, and one-at-a-time Low/Mid/High studies. These repeatedly call the exact validated model; they are not optimization, Monte Carlo inference, or a new shaft-energy model. Matplotlib response plots and pandas tables are optional. Global SALib methods, IAMC exports, additional chart styles, custom pellet chemistry, route-specific metallization, independent CCS, and sourced ESF heat losses remain separate future work.

## Design references

The library's configuration and analysis interfaces were informed by the following projects. These are architectural references, rather than numerical validation sources. No code from these projects was incorporated.

- [MPP Steel Model](https://github.com/missionpossiblepartnership/mpp-steel-model): pathway metadata and named operating scenarios.
- [TRANSIENCE steel model](https://transience-eu-mfa.readthedocs.io/en/latest/steel.html) and [flodym](https://flodym.readthedocs.io/en/latest/): explicit process boundaries, units, and balance diagnostics.
- [PyPSA](https://docs.pypsa.org/latest/user-guide/design/): separation of component definitions, parameters, and results.
- [Calliope](https://calliope.readthedocs.io/en/v0.6.10/user/advanced_features.html#generating-scripts-to-run-a-model-many-times): named scenarios and configuration overrides.
- [pyam](https://pyam-iamc.readthedocs.io/en/stable/data.html): tidy results with variable and unit columns.
- [SALib](https://salib.readthedocs.io/en/latest/user_guide/basics.html): separation of sampling, model evaluation, and sensitivity analysis. Global sensitivity methods remain future work.

## 11. Licensing and publication

Retain the model authors' attribution and the repository's existing [license](../../LICENSE). Confirm workbook/data redistribution permissions, citation details, and package-name availability with the project owners before a public package release. Building and installing the local package is supported.
