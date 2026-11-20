# decarbSTEEL Web: screenshot-led lightning presentation

Audience: Accelerating Green Steel Workshop 2026 at Carnegie Mellon University. Familiarity with the Excel version assumed.

Format: eight short slides, with screenshots embedded in the presentation. No live demo. Target speaking time: 4 minutes 40 seconds, with 20 seconds of buffer.

This brief now has an accompanying eight-slide presentation with screenshots captured from the deployed web app, plus timed speaker notes. The saved presentation supports PowerPoint export from its viewer. The screenshots use one unchanged default scenario, with clearly labeled chart excerpts for readability.

## Story and timing

The story: a brief model introduction, the inputs users configure, the results they receive, scenario sharing, and ongoing development.

| Slide | Topic | Duration | End time |
|---|---|---:|---|
| 1 | What is decarbSTEEL? | 20 seconds | 0:20 |
| 2 | Base inputs | 35 seconds | 0:55 |
| 3 | Advanced inputs | 35 seconds | 1:30 |
| 4 | Production-cost results | 45 seconds | 2:15 |
| 5 | Emissions results | 45 seconds | 3:00 |
| 6 | Cost and emissions together | 40 seconds | 3:40 |
| 7 | Sharing the model and scenarios | 30 seconds | 4:10 |
| 8 | Future work: CCS and Python | 30 seconds | 4:40 |

Each result slide has a different interpretation task. Explain cost on slide 4, emissions sources on slide 5, and the relationship between the two on slide 6.

## Slide 1: decarbSTEEL Web

### On-slide content

A techno-economic model for comparing steelmaking pathways

- Production costs and CO2 emissions
- 53 implemented pathway variants
- Version 5 model exploration through a browser

Accelerating Green Steel Workshop 2026
Carnegie Mellon University
[Presenter name and affiliation]

Small attribution: Original model by Elina Hoffmann, Valerie J. Karplus, and P. Christiaan Pistorius

### Screenshot

A cropped overview of the web app with its name and main interface visible. Use the screenshot to establish the product, without expecting the audience to read every control.

### Speaker notes: 20 seconds

"decarbSTEEL is a techno-economic model for comparing the costs and CO2 emissions of steelmaking pathways. This web version brings the existing Version 5 calculations into a browser interface, with organized inputs and visual results. I'll briefly show the inputs, the outputs, and how users can share scenarios."

## Slide 2: Base inputs

### On-slide content

Common choices for a steelmaking scenario

- Electricity and hydrogen supply
- Pellet grade and metallic charge shares
- Carbon price and capture settings
- DRI feed conditions

### Screenshot

The Base inputs section, cropped to a readable set of representative controls. Include Carbon Price and Green Electricity, plus hydrogen or charge-share controls if space allows. Do not shrink all 15 inputs into an unreadable full-page image.

### Speaker notes: 35 seconds

"The base inputs cover common choices when setting up a scenario. Users can select electricity and hydrogen supply assumptions, choose pellet grades, and adjust metallic charge shares. Other controls include carbon price, blast-furnace capture settings, and hot or cold DRI feed. These controls provide a starting point without requiring users to navigate workbook sheets. Some selections choose the variants displayed in the charts, while the full comparison table retains all implemented variants."

### Presenter reference, not slide text

The 15 base controls cover carbon price, green electricity, the two pellet-grade selectors, BF scrap and DRI ratios, BF capture rate and off-gas share, Flex-DRI hydrogen share, the ESF downstream display selector, EAF DRI share and feed temperature, EAF pig-iron share, purchased hydrogen method, and on-site hydrogen share.

## Slide 3: Advanced inputs

### On-slide content

More detailed process and economic assumptions

- Metallization and material composition
- Material and energy prices
- CAPEX cases and maintenance
- Emission factors and hydrogen assumptions

Small caption: Input explanations, sources, and workbook references

### Screenshot

The Advanced inputs section, cropped to representative active controls. A metallization control or material-price group works well. Include one enlarged information tooltip showing the explanation and original sheet/cell location.

### Speaker notes: 35 seconds

"Advanced inputs expose more detailed assumptions, including DRI metallization and composition, material and energy prices, capital-cost cases, maintenance, and emission factors. The information tooltips explain the controls and provide sources and workbook locations. This preserves a connection to the Excel model for users who want to understand where an assumption comes from. The current implementation also has fixed or inactive controls, so the interface does not imply that every workbook parameter is independently configurable."

### Presenter caution

Use active controls as examples. Avoid using wages, plant lifetime, capacity, or percentage premiums as evidence of live calculation responsiveness, because the current engine does not connect those controls as users might expect. Keep this implementation detail in backup discussion rather than on the slide.

## Slide 4: Production-cost results

### On-slide content

Production cost by steelmaking pathway

- Cost comparison in USD per tonne of liquid steel
- CAPEX, maintenance, labor, and variable operating costs
- Carbon cost under the selected price assumption

Small caption: Results conditional on the displayed scenario assumptions

### Screenshot

The Production cost by pathway chart, with route labels and the cost axis visible. The current chart shows total production cost, not a stacked breakdown of cost components.

If the full chart is too tall, use a clearly labeled illustrative crop with a few named routes. Keep the common cost axis and units visible. Do not imply that a cropped subset is the full ranking.

### Speaker notes: 45 seconds

"The first output is production cost by pathway, expressed per tonne of liquid steel. The model combines capital cost, maintenance, labor, and variable operating costs, including carbon cost where applicable. The chart provides a ranked comparison under the chosen assumptions. We can identify a few familiar routes and discuss their relative costs. The result table also provides the numerical values, including variable cost and total production cost. These are scenario-dependent model outputs, rather than current plant quotations."

### Screenshot walkthrough

Identify the cost axis and its units, then point to two legible route labels. State only a comparison supported by the captured values. Keep that scenario fixed for the next two result slides.

## Slide 5: Emissions results

### On-slide content

CO2 emissions by steelmaking pathway

- Scope 1: direct process emissions
- Scope 2: purchased-energy emissions
- Scope 3: upstream emissions
- Comparison in kg CO2 per tonne of liquid steel

### Screenshot

The CO2 emissions by pathway stacked-bar chart from the same calculated scenario as the cost slide. Retain the scope legend, axis, units, and route labels. If showing an illustrative crop, label it explicitly.

### Speaker notes: 45 seconds

"The emissions chart shows both the total and the contribution from each scope. Scope 1 covers direct process emissions, Scope 2 covers purchased energy, and the model's Scope 3 factors represent upstream emissions. This allows us to see whether emissions mainly come from the process itself or from its energy and material supply. The cost and emissions charts use the same assumptions, although each chart sorts pathways by its own output. We should therefore compare routes by their names, rather than matching bar positions."

### Screenshot walkthrough

Identify the legend, then point to one route's dominant scope. Compare a second named route only if the difference is readable in the screenshot. Do not add a generic claim that a route is always lower-emission across all supply assumptions.

## Slide 6: Cost and emissions together

### On-slide content

Cost versus CO2 by pathway

- Horizontal axis: production cost
- Vertical axis: total CO2 emissions
- Lower cost and lower emissions toward the bottom left

Small caption: Detailed values available in the pathway comparison table

### Screenshot

The Cost vs CO2 by pathway scatter plot from the same scenario as slides 4 and 5. Retain axis titles, units, and the route-family legend. Use one visible tooltip or legible named point for the walkthrough.

### Speaker notes: 40 seconds

"This view puts the two outputs on the same chart. Each point represents a displayed pathway variant, with production cost on the horizontal axis and total CO2 emissions on the vertical axis. The bottom-left area corresponds to lower values on both measures. It gives users a way to discuss cost and emissions together, then inspect the detailed values in the comparison table. Process-model views provide intermediate calculations when a user wants to investigate the results further."

### Presenter caution

The charts show selected display variants, while the full table contains all 53 implemented pathways. A default result does not establish a universal technology recommendation, and the model does not itself optimize investment decisions.

## Slide 7: Sharing the model and scenarios

### On-slide content

Browser access and portable scenario inputs

- Share the application through a web link
- Export the current inputs as a scenario file
- Import a shared scenario for follow-up comparison

Small caption: Shared assumptions for teaching, collaboration, and review

### Screenshot

An enlarged crop of the Import scenario and Export scenario controls. Optionally include a small, readable excerpt of an exported input file. Avoid showing a file picker or a dense JSON document as the main image.

### Speaker notes: 30 seconds

"The web version also improves how people share access to the model. A colleague can open the application through a link. To share a specific set of assumptions, users can export their inputs as a scenario file and send it to someone else. The recipient can import the configuration, review the import summary, and recalculate. That provides a common starting point for discussing results without exchanging a complete workbook."

### Presenter caution

Exported scenarios contain input configurations. They are not copies of the calculation engine or complete results reports. Reproduction also depends on model version and successful import of the same assumptions. The current interface has no dedicated side-by-side scenario-comparison dashboard.

## Slide 8: Future work

### On-slide content

CCS model improvements

- A more configurable capture process
- Off-gas availability, capture performance, and energy/cost assumptions

Python model development

- A reusable library for scripts and notebooks
- Batch scenarios and sensitivity studies

Footer: decarb-steel-web.pages.dev

### Screenshot or visual

No screenshot required. Use two short text sections, with the application URL visible at the bottom. Keep prospective work clearly separate from the implemented web features.

### Speaker notes: 30 seconds

"Future work includes improving CCS representation with a more configurable capture process and clearer treatment of available off-gas, capture performance, energy demand, and costs. We are also developing a Python library for using the model in scripts and notebooks, including repeated scenario studies. An initial Python engine port is already in place, with further work on validation and user workflows. We welcome feedback on priorities."

### Status wording

CCS improvements are prospective model work, not current independent capture-process functionality. The Python effort is ongoing development, with an initial implementation already present. Do not describe it as an already published package or claim its analysis tools are available in the web UI.

## Screenshot preparation strategy

1. Use one calculated scenario for all three output screenshots. Retain its exported input configuration and record the application version or capture date.
2. Show readable controls and labels. Capture cropped sections instead of shrinking a whole page into each slide.
3. Use one dominant screenshot per slide. If needed, keep one small inset for a tooltip or the scenario controls.
4. Keep pathway names, units, axis scales, and legends visible. Charts sort routes differently, so never equate routes by row position.
5. Label partial charts as illustrative subsets. Avoid crops that conceal context or imply a complete ranking.
6. Use only a few named routes in the narration. Match every numerical or directional statement to the captured scenario.
7. Keep Base inputs and Advanced inputs on separate slides. Avoid reading out all controls.
8. Use screenshot callouts in the final deck only to identify the input, axis, scope, or result under discussion.
9. Put the application link on the opening or final slide. An optional tested QR code can accompany it.
10. Keep presenter details and attribution aligned with the workshop template. Fill placeholders before sharing.

## Optional backup material

Use these only for questions or a longer version, not as extra required slides.

### Full pathway table

A legible crop showing the five reported metrics: Scope 1, Scope 2, Scope 3, variable cost, and production cost. Explain that the full table contains all implemented pathway variants, including variants not displayed simultaneously in charts.

### Process-model views

One representative process page showing intermediate mass/energy or cost calculations. Explain that the interface follows the implemented workbook calculations without reproducing every unused formula.

### Model compatibility

Automated tests compare nine Excel reference scenarios across 53 pathways and five metrics, using the existing harness tolerance. These checks support numerical compatibility for tested cases, rather than exhaustive agreement or independent scientific validation.

### Model limitations

Known fixed/inactive controls and preserved workbook assumptions remain relevant. More detailed CCS, route-specific metallization, shaft-energy improvements, and heat-loss assumptions require further scientific review.

## Editorial scope

The presentation now describes what decarbSTEEL is, base and advanced inputs, the output views, scenario sharing, and future CCS/Python work. It uses embedded screenshots and contains no live-demo segment.

The separate attendee README remains a first-use guide. Its carbon-price example is optional reader material, not the presentation's central narrative.

## Sources for deck assembly

- Existing web interface and implementation: input definitions, cost and emissions charts, tradeoff chart, full result table, process views, and scenario controls.
- Original model documentation and citation: [decarbSTEEL Version 5](https://doi.org/10.1184/R1/27119169.v5).
- Existing limitations: [web model issue register](../../decarbsteel-web/KNOWN_MODEL_ISSUES.md).
- Python implementation status: the local Python package and its verification/development documentation.
- Workshop brief and requested topics: user-provided context.

Presenter materials only. No changes to application behavior or model calculations.
