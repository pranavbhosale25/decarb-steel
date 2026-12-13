# decarbSTEEL Web

A browser-based interface for decarbSTEEL Version 5, a techno-economic model for comparing the production costs and carbon emissions of current and emerging steelmaking pathways.

Live site: [decarb-steel-web.pages.dev](https://decarb-steel-web.pages.dev/)

## Features

- Editable base and advanced model inputs
- Results for 53 steelmaking pathways
- Cost, emissions, and tradeoff charts
- Process-model views for the source workbook sheets
- Scenario import and export
- How to Use tab explaining base/advanced inputs and scenario import/export
- CMU core colors, with light and dark themes and distinct chart marker shapes
- About-page explanation of browser-local scenario processing
- Input assumptions, sources, and Excel cell references
- Sources and project-team pages
- Fidelity tests against Excel reference outputs and targeted regression tests for calculation corrections

## Requirements

- Node.js 24 or newer
- npm

## Run locally

From this directory:

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

To build and preview the production version locally:

```bash
npm run build
npm run preview
```

The production preview normally runs at `http://localhost:4173`.

## Tests and checks

```bash
npm test
npm run lint
npm run build
```

`npm run build` compiles TypeScript, runs the Vitest suite, and creates the production files in `dist/`. The fidelity tests compare engine results with the validated decarbSTEEL Excel workbook.

## Deploy to Cloudflare Pages

The existing Cloudflare Pages project is `decarb-steel-web`.
Cloudflare documents `npm run build` and `dist` as the standard React and Vite build settings. See the [Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) and [Direct Upload guide](https://developers.cloudflare.com/pages/get-started/direct-upload/).

### Manual deployment with Wrangler

Log in once, build the application, and upload the generated `dist` directory:

```bash
npx wrangler login
npm run build
npx wrangler pages deploy dist --project-name=decarb-steel-web --branch=production
```

GitHub `main` contains the release source. This existing Pages project's production environment uses the branch label `production`, so the direct-upload command above publishes the build to the live site. Using `--branch=main` with the current Pages configuration creates a preview instead.

### Git-integrated deployment

For a Cloudflare Pages project connected to GitHub or GitLab, use:

- Framework preset: React (Vite)
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `decarbsteel-web` when this application is inside the parent repository

Push to the configured production branch to trigger a production deployment.

## Model reference

Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024). *decarbSTEEL Tool Version 5.* Carnegie Mellon University. [https://doi.org/10.1184/R1/27119169.v5](https://doi.org/10.1184/R1/27119169.v5)

## Known model issues

Known source-workbook quirks, corrected web-port defects, and fidelity-test limitations are documented in [KNOWN_MODEL_ISSUES.md](KNOWN_MODEL_ISSUES.md).

The *Calculation mode* input selects the original workbook formulas (default) or corrected formulas. Each correction, and each fix to the web port, is summarised in [FIXED_CALCULATIONS.md](../FIXED_CALCULATIONS.md). The hosted application may run a different release from the checked-out source.

## Branding assets

The interface uses [CMU's core colors](https://brand.cmu.edu/visual-identity/colors). The browser icon is an unmodified copy of the [CMU website favicon](https://www.cmu.edu/themes/custom/cmu_base/favicon.ico).
