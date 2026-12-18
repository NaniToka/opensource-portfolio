# Open Source Contributions — `@NaniToka`

Static portfolio tracking merged pull requests, open pull requests, and assigned issues across CNCF Dapr, WasmEdge, Bytecode Alliance Wasmtime, Google `zerocopy`, MoFA, and OpenVINO.

## Structure

- `index.html` — Semantic page shell with strict Content Security Policy and `color-scheme` metadata
- `styles.css` — Light/dark CSS using `light-dark()` and system font/monospace stacks
- `theme-init.js` — Pre-paint theme preference initialization
- `app.js` — Safe DOM rendering (`createElement` + `textContent`) and instant filtering
- `data/contributions.json` — Structured list of verified PRs and assigned issues

## Local Preview

Serve the directory over HTTP (required for `fetch('data/contributions.json')`):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## GitHub Pages Deployment

1. Push this repository to `https://github.com/NaniToka/opensource-portfolio.git`.
2. In repository **Settings → Pages**, set **Source** to **Deploy from a branch**, select `main` / `/ (root)`, and save.
