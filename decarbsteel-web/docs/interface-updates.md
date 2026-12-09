# Scenario guidance, CMU colors and privacy

## Changes

- Added a How to Use tab beside About. It explains Base and Advanced inputs, calculating and reviewing results, saving/sharing JSON scenarios, restoring inputs, import warnings, model-version compatibility and saving before closing or refreshing the page. The earlier help link and dialog beside Import/Export have been removed.
- Applied Carnegie Red, Black, White, Iron Gray and Steel Gray to the interface, replacing the purple accents and warm off-white surfaces. Retained automatic light/dark themes, with white link text on dark surfaces for contrast and Carnegie Red for the primary action and controls.
- Emissions bars use warm orange for Scope 1 (direct), blue for Scope 2 (purchased energy), and teal for Scope 3 (upstream), with descriptive legend and tooltip labels. Production costs use an independent steel-blue color. Lighter shades support dark mode. The scatter plot retains its route colors and distinct circle, triangle and square markers.
- The Cost vs CO₂ scatter plot includes zero on both axes. Previously, each axis began just below the lowest displayed value, making the cheapest pathway appear close to zero cost. The revised scale preserves an absolute reference while retaining upper padding. Axis bounds also accommodate negative values if present, rather than clipping them. Pathway values, labels and route grouping are unchanged.
- Replaced the custom steel-section favicon with CMU's existing white-C-on-red browser icon, downloaded unchanged from the university website. Updated the page title and description.
- Added a prominent About section explaining that scenario inputs, imported JSON contents and calculated results are processed in the browser and not uploaded to the model team. Exported files are downloaded to the user's device for voluntary sharing.
- Switching views now starts at the top, so opening About from a long results page shows its introduction and privacy information.
- Removed the university subtitle beneath the application name and the About-page Cloudflare hosting/privacy-policy paragraph at the user's request. The scenario-data privacy explanation remains.
- Separated the header into a brand and navigation row and a model tools row. Model, Sources, About and How to Use stay together; Import/Export are grouped under Scenario, with a distinct Process model entry on the right. On narrow screens, the controls stack and the header scrolls with the page to preserve space for inputs.
- Added a small information tooltip beside Import/Export in both model views. It explains that JSON files save input values, that saved or shared scenarios can be imported, and that results must be calculated after loading them. It uses the existing tooltip component with hover, keyboard focus and touch support.
- Ordered the process navigation to match the workbook: Cost & Emissions (1–5), Production Cost (6), Hydrogen Supply (7–8), then Mass & Energy Balances (9–14). Opening the process model starts with sheet 1.
- Added sheet 14, Enthalpy Calculations, as an explanatory reference page with no editable controls. It describes the thermodynamic data and calculations used by sheets 11 and 12 and directs scenario changes to Base inputs, Advanced inputs or the relevant process sheet. Empty reference sections do not render numerical tables or receive stale-value dimming.

## Sources and decisions

CMU palette values follow the [official CMU Colors guidance](https://brand.cmu.edu/visual-identity/colors): Carnegie Red `#C41230`, Black `#000000`, Iron Gray `#6D6E71`, Steel Gray `#E0E0E0` and White `#FFFFFF`. Neutral surface shades support the core palette.

The browser icon is the existing [CMU website favicon](https://www.cmu.edu/themes/custom/cmu_base/favicon.ico), linked by the [university homepage](https://www.cmu.edu/). A local, unmodified copy is served as `public/cmu-favicon.ico` so loading the app does not require a third-party image request. Its new URL replaces the custom SVG and helps browsers refresh the cached icon. The asset remains CMU's mark; it was not created or redrawn for decarbSTEEL.

The emissions and production-cost charts intentionally use a separate data palette, rather than the UI brand colors. Scope 1/2/3 retain a fixed color and stacking order across pathways, and the legend and tooltips identify their meanings. The cost chart has its own color token so it does not inherit the Scope 1 color. This mapping is a presentation choice, not an emissions-accounting standard or an indication that one scope is inherently better than another.

The privacy wording follows the application implementation: calculation functions run locally; imports use the browser File API; exports create a local JSON Blob. It describes scenario data rather than making a broader claim about all website traffic.

The guide documents existing import behavior rather than changing it: imports begin with model defaults and overlay recognized valid entries; missing entries retain defaults, and adjusted/unsupported entries appear in the import summary. Scenario files save inputs rather than calculated output reports.

Only these interface changes are included on main. All model calculations, input defaults, input definitions, scenario schema and workbook fidelity targets remain identical to the original pre-CCS project. The configurable-CCS inputs and their engine changes remain on the separate feature branch.

## Verification

The main release is verified independently of the configurable-CCS branch. The baseline verification passed all 514 original web tests and all 707 Python tests, the production build, and Python lint, format and type checks. The 32 feature-specific CCS tests are excluded along with that feature. The updated How to Use revision also passes all 514 web tests and the production build. Browser checks confirm all four navigation tabs, help content, removal of the old dialog/subtitle/hosting paragraph, retained inputs, scenario export/import, 53 pathway results, process navigation, and light/dark layouts at desktop, tablet and mobile widths.

The release's engine, input definitions and types were compared directly with the original pre-CCS baseline and are unchanged. The process-model registry now includes the requested workbook ordering and sheet 14 explanation. Configurable CCS fields are absent from both the interface and exported scenarios.

The header and workbook-order revision passes all 514 web tests, TypeScript compilation, the production build and ESLint on the edited TypeScript files. Browser checks cover all 14 sheet pages, the initial sheet 1 selection, the read-only sheet 14 page, sidebar collapse/expand, all four main tabs, changing and restoring a scenario through JSON, 94 exported inputs and 53 pathway results. Light and dark layouts were checked at widths of 320, 390, 768, 1024 and 1440 pixels without page overflow.

Repository-wide ESLint still reports two pre-existing errors in unchanged calculation files: an empty interface in `sheet01-blastFurnace.ts` and a variable used only as a type in `sheet06-productionCost.ts`. These are outside the interface update; the production build and model tests pass.

## Deployment target

Release source: GitHub `main`. Existing Cloudflare Pages project: `decarb-steel-web`. The configured production branch label is `production`; direct uploads of the main build must use that label to update `https://decarb-steel-web.pages.dev/` rather than create a main-branch preview.
