# decarbSTEEL

Web and Python implementations of decarbSTEEL Version 5, a techno-economic model for comparing steelmaking costs and CO₂ emissions. Both implementations calculate 53 pathway variants and expose the underlying process results.

The web application provides Base and Advanced inputs, pathway comparison tables, charts, workbook cell references, and JSON scenario import/export. The Python library supports the same calculations, saved scenarios, batch runs, and sensitivity studies.

[Hosted web application](https://decarb-steel-web.pages.dev/) · [Calculation fixes](FIXED_CALCULATIONS.md) · [Known model issues](decarbsteel-web/KNOWN_MODEL_ISSUES.md)

The hosted application is a deployed release and may differ from this checkout.

## Repository overview

| Directory | Contents |
|---|---|
| [decarbsteel-web](decarbsteel-web/README.md) | React interface, TypeScript calculation engine, tests, and deployment instructions |
| [decarbsteel-python](decarbsteel-python/README.md) | Python package, scenario examples, analysis tools, and tests |
| [spec](spec/) | Original workbook, model documentation, input inventory, and Excel reference results |
| [workshop](workshop/accelerating-green-steel-2026/README.md) | Final slides and handout from the Accelerating Green Steel Workshop 2026 at CMU |

## Run the web application

Use Node.js 24 or newer and npm. From the repository root:

```bash
cd decarbsteel-web
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. Build, preview, and Cloudflare deployment instructions are in the [web README](decarbsteel-web/README.md).

## Use the Python library

Requires Python 3.11 or newer. From the repository root:

```bash
cd decarbsteel-python
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e .
python examples/run_scenario.py
```

On Windows, activate the environment with `.venv\Scripts\Activate.ps1` in PowerShell. See the [Python README](decarbsteel-python/README.md) for JSON scenarios, API examples, optional plots, and development checks.

## Calculation modes and validation

The default `workbook-v5` mode retains the implemented workbook formulas, including documented workbook errors. The optional `corrected-v1` mode applies reviewed formula corrections. Web-port fixes that restore the workbook's intended input dependencies apply in both modes. The selected mode is stored with exported scenarios.

[FIXED_CALCULATIONS.md](FIXED_CALCULATIONS.md) summarizes the changes and validation limits. The original workbook and Excel reference results remain available for comparison. Tests cover Excel reference scenarios, input dependencies, targeted formula corrections, and Python/TypeScript agreement. Passing these checks establishes compatibility for tested cases, rather than independent scientific validation of every assumption.

From the repository root:

```bash
# Web: TypeScript checks, model tests, and production build
npm run build --prefix decarbsteel-web
npm run lint --prefix decarbsteel-web

# Python: after installing the development extras
cd decarbsteel-python
python -m pip install -e '.[dev,tables,plots]'
python -m pytest
python -m ruff check .
python -m mypy
```

## Attribution

Hoffmann, Elina; Karplus, Valerie J.; Pistorius, P. Christiaan (2024). *decarbSTEEL Tool Version 5*. Carnegie Mellon University. [Original model and documentation](https://doi.org/10.1184/R1/27119169.v5).

See [attribution and release notes](decarbsteel-python/docs/attribution.md) and the repository [license](LICENSE).
