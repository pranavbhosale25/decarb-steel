# Scenario guidance, CMU colors and privacy

## Changes

- Added a keyboard-accessible "How to save & share" dialog next to the scenario buttons. It explains JSON files, downloading inputs, importing a saved configuration, reviewing warnings, recalculating, model-version compatibility and saving before closing or refreshing the page.
- Applied Carnegie Red, Black, White, Iron Gray and Steel Gray to the interface, replacing the purple accents and warm off-white surfaces. Retained automatic light/dark themes, with white link text on dark surfaces for contrast and Carnegie Red for the primary action and controls.
- Updated chart colors and added circle, triangle and square markers for the three route families, with matching legend symbols. Route identity does not depend on color alone.
- Replaced the starter favicon with a red-and-white steel-section icon and updated the page title and description.
- Added a prominent About section explaining that scenario inputs, imported JSON contents and calculated results are processed in the browser and not uploaded to the model team. Exported files are downloaded to the user's device for voluntary sharing.
- Switching views now starts at the top, so opening About from a long results page shows its introduction and privacy information.
- Distinguished model/scenario privacy from Cloudflare website hosting and security, with a link to the hosting provider's privacy policy. No claim is made that the hosting service processes no technical visitor information.

## Sources and decisions

CMU palette values follow the [official CMU Colors guidance](https://brand.cmu.edu/visual-identity/colors): Carnegie Red `#C41230`, Black `#000000`, Iron Gray `#6D6E71`, Steel Gray `#E0E0E0` and White `#FFFFFF`. Neutral surface shades support the core palette. The software icon is not an official CMU logo.

The privacy wording follows the application implementation: calculation functions run locally; imports use the browser File API; exports create a local JSON Blob. The application has no scenario-upload endpoint or scenario telemetry. The hosting note links to [Cloudflare's privacy policy](https://www.cloudflare.com/privacypolicy/). It remains applicable if hosting analytics are configured separately.

The guide documents existing import behavior rather than changing it: imports begin with model defaults and overlay recognized valid entries; missing entries retain defaults, and adjusted/unsupported entries appear in the import summary. Scenario files save inputs rather than calculated output reports.

Only these interface changes are included on main. All model calculations, input defaults, input definitions, scenario schema and workbook fidelity targets remain identical to the original pre-CCS project. The configurable-CCS inputs and their engine changes remain on the separate feature branch.

## Verification

The main release is verified independently of the configurable-CCS branch. All 514 original web tests and all 707 Python tests pass, along with the web production build and Python lint, format and type checks. The 32 feature-specific CCS tests are excluded along with that feature. Browser checks cover scenario export/import, original defaults, carbon-price recalculation and all 53 pathway results, process views, Sources/About navigation, guide keyboard behavior, privacy information, and light/dark desktop and mobile layouts. No browser errors or scenario fetch/XHR requests were observed.

The release's engine, input definitions, types and process-model registry were compared directly with the original pre-CCS baseline and are unchanged. Configurable CCS fields are absent from both the interface and exported scenarios.

## Deployment target

Release source: GitHub `main`. Existing Cloudflare Pages project: `decarb-steel-web`. The configured production branch label is `production`; direct uploads of the main build must use that label to update `https://decarb-steel-web.pages.dev/` rather than create a main-branch preview.
