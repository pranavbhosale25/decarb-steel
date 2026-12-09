# Scenario guidance, CMU colors and privacy

## Changes

- Added a How to Use tab beside About. It explains Base and Advanced inputs, calculating and reviewing results, saving/sharing JSON scenarios, restoring inputs, import warnings, model-version compatibility and saving before closing or refreshing the page. The earlier help link and dialog beside Import/Export have been removed.
- Applied Carnegie Red, Black, White, Iron Gray and Steel Gray to the interface, replacing the purple accents and warm off-white surfaces. Retained automatic light/dark themes, with white link text on dark surfaces for contrast and Carnegie Red for the primary action and controls.
- Emissions bars use warm orange for Scope 1 (direct), blue for Scope 2 (purchased energy), and teal for Scope 3 (upstream), with descriptive legend and tooltip labels. Production costs use an independent steel-blue color. Lighter shades support dark mode. The scatter plot retains its route colors and distinct circle, triangle and square markers.
- Replaced the starter favicon with a red-and-white steel-section icon and updated the page title and description.
- Added a prominent About section explaining that scenario inputs, imported JSON contents and calculated results are processed in the browser and not uploaded to the model team. Exported files are downloaded to the user's device for voluntary sharing.
- Switching views now starts at the top, so opening About from a long results page shows its introduction and privacy information.
- Removed the university subtitle beneath the application name and the About-page Cloudflare hosting/privacy-policy paragraph at the user's request. The scenario-data privacy explanation remains.

## Sources and decisions

CMU palette values follow the [official CMU Colors guidance](https://brand.cmu.edu/visual-identity/colors): Carnegie Red `#C41230`, Black `#000000`, Iron Gray `#6D6E71`, Steel Gray `#E0E0E0` and White `#FFFFFF`. Neutral surface shades support the core palette. The software icon is not an official CMU logo.

The emissions and production-cost charts intentionally use a separate data palette, rather than the UI brand colors. Scope 1/2/3 retain a fixed color and stacking order across pathways, and the legend and tooltips identify their meanings. The cost chart has its own color token so it does not inherit the Scope 1 color. This mapping is a presentation choice, not an emissions-accounting standard or an indication that one scope is inherently better than another.

The privacy wording follows the application implementation: calculation functions run locally; imports use the browser File API; exports create a local JSON Blob. It describes scenario data rather than making a broader claim about all website traffic.

The guide documents existing import behavior rather than changing it: imports begin with model defaults and overlay recognized valid entries; missing entries retain defaults, and adjusted/unsupported entries appear in the import summary. Scenario files save inputs rather than calculated output reports.

Only these interface changes are included on main. All model calculations, input defaults, input definitions, scenario schema and workbook fidelity targets remain identical to the original pre-CCS project. The configurable-CCS inputs and their engine changes remain on the separate feature branch.

## Verification

The main release is verified independently of the configurable-CCS branch. The baseline verification passed all 514 original web tests and all 707 Python tests, the production build, and Python lint, format and type checks. The 32 feature-specific CCS tests are excluded along with that feature. The updated How to Use revision also passes all 514 web tests and the production build. Browser checks confirm all four navigation tabs, help content, removal of the old dialog/subtitle/hosting paragraph, retained inputs, scenario export/import, 53 pathway results, process navigation, and light/dark layouts at desktop, tablet and mobile widths.

The release's engine, input definitions, types and process-model registry were compared directly with the original pre-CCS baseline and are unchanged. Configurable CCS fields are absent from both the interface and exported scenarios.

## Deployment target

Release source: GitHub `main`. Existing Cloudflare Pages project: `decarb-steel-web`. The configured production branch label is `production`; direct uploads of the main build must use that label to update `https://decarb-steel-web.pages.dev/` rather than create a main-branch preview.
