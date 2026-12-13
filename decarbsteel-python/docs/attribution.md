# Attribution and release notes

## Model citation

As recorded in the repository's [Version 5 introduction](../../spec/Introduction_to_decarbSTEEL_Version_5.md):

Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024). *decarbSTEEL (Decarbonizing Steelmaking TechnoEconomic Evaluation) Tool Version 5.* Carnegie Mellon University. DOI: [10.1184/R1/27119169.v5](https://doi.org/10.1184/R1/27119169.v5).

This Python implementation ports the existing repository's TypeScript engine and its workbook assumptions. It does not replace the original authors' methodology or claim independent validation. Architectural references are listed in [implementation decisions](decisions.md#design-references); no external model code from those projects was incorporated.

## 0.1.0.dev0: development build

- All existing calculation-sheet modules, pathway assembly, and process intermediates.
- Full 94-control baseline and grouped JSON scenario workflow.
- Immutable structured results, explicit validation, provenance, diagnostics, and exports.
- Batches, deterministic studies, optional tables/plots, website exchange.
- Independent Excel/TypeScript comparisons, regression tests, packaging, and CI configuration.

Model behavior version: `decarbsteel-v5-typescript-compat-1`. Assumptions version: `v5-defaults-1`. Scenario/results schema versions: 1. Exact reviewed sources are identified by packaged hashes.

## Before any public publication

The repository includes a [license file](../../LICENSE). Confirm the model, workbook, code, and data redistribution permissions and final package metadata with the project owners before a public package release. Review the [known issues](known_issues.md) and run CI on supported Python versions.

The Python package has not been published to PyPI. This branch retains the pre-correction engine described in [Workbook compatibility](../../WORKBOOK_COMPATIBILITY.md).
