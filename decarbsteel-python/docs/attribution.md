# Attribution and release notes

## Model citation

As recorded in the repository's [Version 5 introduction](../../spec/Introduction_to_decarbSTEEL_Version_5.md):

Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024). *decarbSTEEL (Decarbonizing Steelmaking TechnoEconomic Evaluation) Tool Version 5.* Carnegie Mellon University. DOI: [10.1184/R1/27119169.v5](https://doi.org/10.1184/R1/27119169.v5).

This Python implementation ports the existing repository's TypeScript engine and its workbook assumptions. It does not replace the original authors' methodology or claim independent validation. Architectural research references remain recorded in [the project plan](../plan.md); no external model code from those projects was incorporated.

## 0.1.0.dev0: initial implemented development build

- All existing calculation-sheet modules, pathway assembly, and process intermediates.
- Full 94-control baseline and grouped JSON scenario workflow.
- Immutable structured results, explicit validation, provenance, diagnostics, and exports.
- Batches, deterministic studies, optional tables/plots, website exchange.
- Independent Excel/TypeScript comparisons, regression tests, packaging, and CI configuration.

Model behavior version: `decarbsteel-v5-typescript-compat-2`. Assumptions version: `v5-defaults-1`. Scenario/results schema versions: 1. Exact reviewed sources are identified by packaged hashes.

## Before any public publication

Confirm the model, workbook, code, and data redistribution permissions; a definitive repository-wide license has not been identified. Confirm the final package name and citation/release metadata with the project owners. Run CI on supported Python versions and review scientific limitations. Do not publish this package or imply author approval without the appropriate authorization.

No PyPI publication, remote deployment, licensing change, or web calculation change was performed as part of this port.
