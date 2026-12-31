# Upgrading to Version 12.0

Welcome to version 12.0. This is a major release and therefore contains breaking changes.

## Breaking Changes

Minor releases try never to break anything. Breaking changes are held for major releases, and this one has more than usual: Highlight.js is now ESM only, and language auto-detection is gone.

See [VERSION_12_BREAKING_CHANGES.md](https://github.com/highlightjs/highlight.js/blob/main/VERSION_12_BREAKING_CHANGES.md) for the complete list with before and after examples. Here is a summary. If you use:

### A `<script>` tag from a CDN

You need to change your HTML.

- `highlight.min.js` is now an ES module. Load it with `<script type="module">` and `import`. There is no global `hljs` unless you set one.
- No languages are included. `highlightAll()` loads the grammar each code block asks for.
- Every block needs a language class such as `language-python`. Blocks without one are skipped.
- `styles/` is now `themes/`.

```html
<link rel="stylesheet" href="https://unpkg.com/@highlightjs/cdn-assets@12.0.0/themes/default.min.css">
<script type="module">
import hljs from 'https://unpkg.com/@highlightjs/cdn-assets@12.0.0/highlight.min.js';
await hljs.highlightAll();
</script>
```

### Highlight.js via NPM and only the public API

- Node.js 22 or newer is required.
- Replace `require('highlight.js')` with `import hljs from 'highlight.js'`.
- The default import registers no languages. Call `await hljs.loadLanguage(name)` before `highlight()`, or import `highlight.js/all` to get everything.
- `highlightAuto()` is gone. Pass the language: `hljs.highlight(code, { language })`.
- `highlightElement()` and `highlightAll()` now return promises.

### NPM with a custom integration

Read the complete list carefully, plus everything above.

- `lib/` and `es/` paths are gone. Grammars are at `highlight.js/languages/<id>.js`.
- The old `highlight(language, code)` signature, `ignoreIllegals`, `highlightBlock()`, and `initHighlighting*()` are removed.
- `relevance` and `secondBest` are gone from results.
- Code blocks containing HTML now throw `HTMLInjectionError`.
- `flix` and `1c` were removed, and `coq` is now `rocq` (`coq` still works as an alias). `vbscript-html` is now `asp-vbscript` (`vbscript-html` still works as an alias).

### A custom theme

- Many grammars no longer emit `.hljs-function` or `.hljs-class`. Style the names with `.hljs-title` instead.

### A third-party grammar or plugin

- Ship ES module builds (readable and minified). Supporting v11 too is your choice. The [grammar template](https://github.com/highlightjs/highlightjs-grammar-template) shows how to do both.
- If you publish releases, bump the major version when you change your `dist/` files.
- `classNameAliases` is now `scopeAliases`.
- `relevance` and `disableAutodetect` are ignored, and `illegal` no longer stops parsing.

### Highlight.js source code from our GitHub repo

All bets are off, since we only try to guarantee stability of our NPM and CDN builds and the public API. Read all the breaking changes and perhaps skim the commit history.

- `tools/build.js` was replaced by `tools/build_esm.js`.
- The `extra/` folder is gone.
- The `styles/` source folder is now `themes/`.

### Upgrading from Version 10 or older

Read the earlier guides too:

- [VERSION_11_UPGRADE.md](https://github.com/highlightjs/highlight.js/blob/main/VERSION_11_UPGRADE.md)
- [VERSION_10_UPGRADE.md](https://github.com/highlightjs/highlight.js/blob/main/VERSION_10_UPGRADE.md)

## Enjoy and good luck.

As always, if you have any questions or issues, jump on the [GitHub Issues](https://github.com/highlightjs/highlight.js/issues).
