# Development tools

These scripts are not runtime dependencies.

`export_reference.mjs` runs the actual adjacent TypeScript engine. Pass a JSON array of cell-override objects on stdin; stdout contains complete outputs and resolved source inputs. The `--catalog` flag emits all input definitions, baseline values, the grouped scenario template, and source SHA-256 hashes. It does not write files.

`smoke_install.py` installs a built wheel into an isolated environment and checks that the package runs outside the source checkout without optional dependencies.

Node 24+ can execute the reference source using native TypeScript type stripping. The scripts use the existing web project's TypeScript dependency for AST operations. From the repository root:

```bash
npm ci --prefix decarbsteel-web
```

The Python test suite calls the oracle with subprocess JSON input/output. Fixture/catalog/manifest updates require an explicit review of source, compatibility decisions, and model version. Normal users never need these scripts.
