# decarbSTEEL Web

## Accelerating Green Steel Workshop 2026, Carnegie Mellon University

decarbSTEEL Web brings the existing Version 5 steelmaking pathway calculations into a browser interface. It offers another way to explore the model for users who prefer forms and charts to navigating a workbook.

[Open the web app](https://decarb-steel-web.pages.dev/)

No Excel installation or local software setup is required to use the hosted interface.

## A familiar model with a different workflow

The web interface provides:

- Base inputs for common scenario choices, with additional controls under Advanced inputs.
- A comparison table covering all 53 implemented pathway variants.
- Cost, emissions, and cost-versus-CO2 charts for the selected display pathways.
- Input tooltips with explanations, source information, and original workbook sheet and cell references.
- Process-model views for inspecting intermediate calculations.
- Scenario import and export for saving and exchanging input assumptions.
- Sources and About tabs for references and model attribution.

The full table includes all implemented variants. Charts show a subset according to the pellet-grade and downstream steelmaking display selections.

## A first scenario in a few steps

1. Open the web app and review the Base inputs.
2. Keep the default assumptions and select View results.
3. Inspect Cost vs CO2 by pathway, the cost and emissions charts, or the pathway comparison table.
4. Change Carbon Price from $0 to $100 per tonne CO2.
5. Select Recalculate to update the results.
6. Compare pathway costs, then use Export scenario to save the input configuration.

Input changes can leave previously calculated results on screen. The interface flags these results as out of date until recalculation. Review any import report after loading a saved scenario.

## Workshop example: a carbon-price comparison

Question: How does a $100/tCO2 carbon price change the cost comparison between BF-BOF and NG-DRI-EAF?

The following illustrative values use the current local web engine with all other website defaults unchanged. The NG-DRI-EAF example uses DR-grade pellets.

| Pathway | Production cost at $0/tCO2 | Production cost at $100/tCO2 |
|---|---:|---:|
| BF-BOF | $444/t liquid steel | $579/t liquid steel |
| NG-DRI-EAF, DR-grade | $483/t liquid steel | $530/t liquid steel |

Under these assumptions, the carbon price reverses the cost ordering of these two pathways. This comparison does not establish a universally preferred route or identify the lowest-cost option across the entire model.

The current model applies carbon price to Scope 1 CO2. Changing this price alone changes costs, while the calculated physical emissions remain unchanged. The figures are model outputs under the stated assumptions, not forecasts of actual plant costs. A different deployed version or different input settings can produce different values.

## Reading the results

- Production and variable costs: USD per tonne of liquid steel.
- Scope 1, Scope 2, and Scope 3 emissions: kg CO2 per tonne of liquid steel.
- Total CO2 in the tradeoff chart: the sum of the three reported scopes.
- tLS: tonne of liquid steel.

The model uses its documented source assumptions and cost bases. These values are not current market quotations or investment-grade plant estimates.

## Inspecting assumptions and saving work

Use an input's information icon to inspect its explanation, source, and workbook location. Open Process model for intermediate process results. Use Sources for supporting references and About for the original model team and contributors.

Export scenario downloads input assumptions as JSON. Import scenario loads those assumptions back into the web interface. A scenario file records inputs, rather than a complete results report. Review the import summary and recalculate after import.

## Model scope and limitations

This interface implements the existing engine's Version 5 pathways and assumptions. It does not recreate every unused Excel formula or provide every form of customization available through direct workbook editing.

Automated fidelity checks compare nine Excel reference scenarios across 53 pathways and five metrics: 2,385 metric comparisons at the harness's original 0.5% tolerance. These checks support numerical compatibility for the tested cases. They do not prove correctness for every input combination or independently validate all model physics.

Known workbook assumptions and implementation limitations remain relevant, including heat-loss treatment and some fixed or inactive controls. Check the project's [known model issues](../../decarbsteel-web/KNOWN_MODEL_ISSUES.md) before drawing conclusions. Broader model improvements require separate scientific review.

## Attribution

Original model: Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024). *decarbSTEEL (Decarbonizing Steelmaking TechnoEconomic Evaluation) Tool Version 5*. Carnegie Mellon University.

[Original Version 5 dataset and documentation](https://doi.org/10.1184/R1/27119169.v5)

The original model reflects collaboration between Carnegie Mellon University's Center for Iron and Steelmaking Research and Wilton E. Scott Institute for Energy Innovation, with contributions recognized in the app's About section.

## Workshop feedback

Useful feedback includes unclear input labels, confusing workflow steps, missing assumptions or references, discrepancies with a familiar workbook scenario, and missing analysis capabilities.

For a numerical discrepancy, retain the exported scenario and identify the pathway, output, and workbook comparison. Share these with the presenter during the workshop. Avoid including confidential plant data without authorization.

---

Presenter materials: [five-minute slide content, speaker notes, and demo strategy](presentation.md).
