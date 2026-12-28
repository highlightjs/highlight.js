# highlight.js demo (v12, ESM-native)

Runtime-assembled showcase — this page has NO build step anymore. It
imports the ESM core straight from `build/esm/`, discovers grammars via
`languages.json`, pulls each language's sample from `test/markup/<lang>/`,
loads grammars (plus their catalog `requires` chains) on demand through
the v12 loader, and highlights everything with the async `highlightAll()`.

## Run

    npm run build-esm     # once per source change (core, languages, catalog, themes)
    npm run devtool       # npx http-server serving the repo root
    # then open http://localhost:8080/demo/index.html

`file://` will never work: ES module imports and fetch are CORS-blocked
there. If a prerequisite is missing, the page names it on screen instead
of dying silently.

## Notes

- Samples: `test/markup/<lang>/default.txt` preferred, else the first
  plain `.txt` in that folder (never `*.expect.txt`), else a "No sample
  yet." card. Fixture folders match canonical grammar names (the former
  `test/markup/coq` became `test/markup/rocq` with the #4639 migration);
  aliases never key a path or URL.
- Themes come from `build/esm/themes/` (compiled CSS shipped inside the
  ESM package tree), discovered via the server's directory listings,
  including nested folders such as `base16/`. Servers without listings
  degrade to the Default theme only.
- Grammar provisioning honors catalog `requires` chains client-side
  because `highlightAll()` does not consult them. Shared dependencies
  load once (the loader dedupes concurrent requests).
- The old build-time rendering (`build_browser.js` installDemo/renderIndex
  into `build/demo/`) is gone: it referenced pre-rename bundle names and
  read samples from the removed `test/detect` tree, so it could no longer
  produce a working page. The `-t browser` target still builds the custom
  classic-script bundle (`build/highlight.cjs.bundle.js[.min]`) — that
  artifact class survives in v12 by design; only the demo plumbing was
  retired with it.