# Workbook-compatible edition

Branch: `release/excel-compatible`. Calculation baseline: commit `cc945e3`, before the calculation-correction work.

This edition combines the pre-correction TypeScript and Python engines with the repository cleanup. It retains the current interface improvements, project documentation, final workshop slides, and handout. Planning files, presentation rehearsal notes, screenshot captures, unused starter assets, and embedded PowerPoint speaker notes have been removed.

## Calculation behavior

- The original workbook, Excel reference results, input definitions, defaults, and numerical engine behavior are preserved from the baseline.
- There is no `corrected-v1` implementation, calculation-mode selector, or `MODEL_BEHAVIOR` scenario input.
- Workbook formula corrections and the later TS-001/TS-002 port changes are excluded. The previously existing equipment-sizing, independent capture-rate, and hydrogen-scope fixes remain, as they were already part of the baseline.
- The baseline has 94 input controls and 53 pathway results. Known workbook errors and pre-correction port limitations remain documented in the [web issue register](decarbsteel-web/KNOWN_MODEL_ISSUES.md) and [Python issue register](decarbsteel-python/docs/known_issues.md).

The only TypeScript engine-source cleanup replaces a redundant interface with an equivalent type alias and removes an unused grade-list variable used solely to define a type. Neither changes any calculation. Source provenance hashes reflect those edits.

## What Excel compatibility means

The unchanged fidelity harness checks nine Excel scenarios, each with 53 pathways and five metrics: 2,385 metric comparisons. Its tolerance is 0.5% relative error, or 0.005 absolute error when the expected value is zero.

Passing that harness establishes agreement for those cases at that tolerance. It does not establish exact equality for every possible input. In particular, this branch intentionally retains the inactive financial controls and steel-carbon enthalpy limitations described by TS-001 and TS-002. Independent Excel recalculation across all inputs has not been performed.

The Python suite also compares inputs, process intermediates, and final results with the baseline TypeScript engine across 145 scenarios using `rel=1e-12`, `abs=1e-9`. These checks establish port consistency, including shared limitations.

## Relationship to other branches

`main` includes the calculation-fix work and optional corrected formulas. This branch provides the cleaned pre-correction implementation for workbook-reference comparisons. Calculation-fix commits are not part of this branch's ancestry.

For installation and usage, see the [project README](README.md). For verification commands and limitations, see the [verification record](decarbsteel-python/docs/verification.md).
