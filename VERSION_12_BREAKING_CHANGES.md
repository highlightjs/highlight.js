## Version 12 Breaking Changes

This is the complete list. For a short guide organized by how you use Highlight.js, start with [VERSION_12_UPGRADE.md](https://github.com/highlightjs/highlight.js/blob/main/VERSION_12_UPGRADE.md).

- [Node.js 22 or newer](#nodejs-22-or-newer)
- [Packaging and Imports](#packaging-and-imports)
  - [ESM only](#esm-only)
  - [Language files moved to `languages/`](#language-files-moved-to-languages)
  - [The default import registers no languages](#the-default-import-registers-no-languages)
  - [CDN and browser builds](#cdn-and-browser-builds)
- [DOM Highlighting](#dom-highlighting)
  - [`highlightElement` and `highlightAll` are async](#highlightelement-and-highlightall-are-async)
  - [Grammars load on demand](#grammars-load-on-demand)
  - [Unknown languages reject instead of falling back](#unknown-languages-reject-instead-of-falling-back)
  - [Pre-existing HTML always throws](#pre-existing-html-always-throws)
- [Language Detection and Relevance](#language-detection-and-relevance)
- [API changes](#api-changes)
  - [Old `highlight()` signature removed](#old-highlight-signature-removed)
  - [`ignoreIllegals` removed](#ignoreillegals-removed)
  - [Removed DOM APIs and plugin callbacks](#removed-dom-apis-and-plugin-callbacks)
  - [Changes to Result Data](#changes-to-result-data)
  - [Line endings and whitespace are normalized](#line-endings-and-whitespace-are-normalized)
- [Language Files](#language-files)
- [Styles and CSS](#styles-and-css)
  - [Function and class wrapper scopes](#function-and-class-wrapper-scopes)
- [Grammar Authors](#grammar-authors)
  - [Third-party grammar builds](#third-party-grammar-builds)
- [Building from source](#building-from-source)
- [TypeScript](#typescript)



### Node.js 22 or newer

The `engines` field now requires Node.js 22. The build/test tooling (`commander` 15, etc.) targets it, and CI runs on Node 22, 24, and 26.

Before (v11):

```json
"engines": { "node": ">=20.0.0" }
```

After (v12):

```json
"engines": { "node": ">=22.0.0" }
```

npm only warns about `engines` unless `engine-strict` is set. Older Node versions are no longer tested.


### Packaging and Imports

This would matter if you import Highlight.js from npm, deep-import grammar files, or load files from a CDN by path.

#### ESM only

The package is now `"type": "module"` and ships ES modules only. There is no CommonJS entry point and no `require` export condition.

Before (v11):

```js
const hljs = require('highlight.js');
```

After (v12):

```js
import hljs from 'highlight.js';
// also available as named exports
import { hljs, HighlightJS } from 'highlight.js';
```

`HighlightJS` creates a separate instance (`new HighlightJS()` or `HighlightJS()`).

#### Language files moved to `languages/`

Grammars are published as self-contained ES modules at `highlight.js/languages/<id>.js`. Each one has a default export (the language function). The `lib/` and `es/` paths are gone from the package export map.

Before (v11):

```js
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
hljs.registerLanguage('javascript', javascript);
```

After (v12):

```js
import hljs from 'highlight.js';
import javascript from 'highlight.js/languages/javascript.js';
hljs.registerLanguage('javascript', javascript);
```

The `.js` suffix is optional (`highlight.js/languages/javascript` maps to the same file). A `languages.json` manifest listing every built-in grammar (name, display name, categories, requirements) is also exported.

#### The default import registers no languages

In v11 `import hljs from 'highlight.js'` registered every language, and `highlight.js/lib/common` registered the common set. In v12 the package entry point is the core only. There is no `common` entry; the full set is available as an explicit `highlight.js/all` import (which pre-registers every built-in grammar), and individual grammars load on demand. The CDN build ships only the core and individual grammar files — there is no all-languages single-file build for the CDN. CDN users should load just the grammars they need or use async loading (`loadLanguage` / `highlightElement`).

DOM highlighting loads missing grammars for you (see [Grammars load on demand](#grammars-load-on-demand)). `highlight()` stays synchronous and does **not** load anything. Register or load a grammar before you call it.

Before (v11):

```js
import hljs from 'highlight.js';
hljs.highlight(code, { language: 'python' });
```

After (v12):

```js
import hljs from 'highlight.js';
await hljs.loadLanguage('python');
hljs.highlight(code, { language: 'python' });
```

#### Canonical package entries

The npm export map is deliberately small. These are the supported specifiers:

- `highlight.js`: the core only. Default-exported `hljs` instance plus the named `hljs` and `HighlightJS` exports.
- `highlight.js/all`, also spelled `highlight.js/all.js`: the eager bundle that pre-registers every built-in grammar.
- `highlight.js/languages/<id>`, with the `.js` suffix optional: one grammar, lazily loadable.
- `highlight.js/languages.json`: the grammar manifest.
- `highlight.js/themes/*` and `highlight.js/types/*`: theme CSS and declaration files.

One spelling pair was dropped during v12 development: there is no `highlight.js/highlight.js` filename-twin of the core entry. It resolved at runtime but had no matching type declaration, so TypeScript rejected it while Node accepted it (#4750). The bare specifier already covers the same module. The `all` spelling pair is kept because both forms are declared and mirror real file-path usage. A guard test (`test/api/exportsManifest.mjs`) snapshots the export-map key set so undeclared entries cannot creep back in silently.

#### CDN and browser builds

The ESM build (`tools/build_esm.js`) uses the same tree for npm and `@highlightjs/cdn-assets`: `highlight.js` / `highlight.min.js` (ESM core), `languages/<id>.js` / `languages/<id>.min.js`, and `themes/`. There is no separate `es/` directory. The CDN package has no export map, so load files by URL.

**`highlight.min.js` is no longer a classic script.** In v11 it set a global `hljs` and included the common languages. In v12 it is an ES module with no languages and no global. A plain `<script src>` tag pointing at it fails with a syntax error.

Before (v11):

```html
<script src="https://unpkg.com/@highlightjs/cdn-assets@11.13.0/highlight.min.js"></script>
<script>hljs.highlightAll();</script>
```

After (v12):

```html
<script type="module">
import hljs from 'https://unpkg.com/@highlightjs/cdn-assets@12.0.0/highlight.min.js';
window.hljs = hljs;          // only if other scripts expect the global
await hljs.highlightAll();   // grammars load as the page needs them
</script>
```

If you already used the v11 ES module build, the change is the path:

Before (v11):

```html
<script type="module">
import hljs from 'https://unpkg.com/@highlightjs/cdn-assets@11.13.0/es/highlight.min.js';
import go from 'https://unpkg.com/@highlightjs/cdn-assets@11.13.0/es/languages/go.min.js';
hljs.registerLanguage('go', go);
</script>
```

After (v12):

```html
<script type="module">
import hljs from 'https://unpkg.com/@highlightjs/cdn-assets@12.0.0/highlight.min.js';
await hljs.highlightAll(); // loads ./languages/go.js beside the core on demand
</script>
```

Custom classic-script builds are retired in v12: the `-t browser` IIFE bundle (`highlight.cjs.bundle.js[.min]`) no longer exists. Script-tag users consume the same ESM tree by URL, as shown earlier in this section, via `<script type="module">` imports.

The v11 classic grammar files (`languages/*.min.js` that register themselves on the global `hljs`) have no default export. The v12 loader cannot use them. For third-party grammars that ship only a classic build, see [Third-party grammar builds](#third-party-grammar-builds).


### DOM Highlighting

#### `highlightElement` and `highlightAll` are async

Both now return `Promise<void>`, because they may need to import a grammar first. Errors (load failures, `HTMLInjectionError`) are rejections, not synchronous throws. If you don't `await` or `.catch()` them, a failure becomes an unhandled promise rejection.

Before (v11):

```js
hljs.highlightElement(el);
doSomethingWith(el.innerHTML);

try { hljs.highlightAll(); } catch (e) { report(e); }
```

After (v12):

```js
await hljs.highlightElement(el);
doSomethingWith(el.innerHTML);

hljs.highlightAll().catch(report);
```

If the grammar is already registered, the element is updated before the promise is returned. Don't depend on that; `await` the call.

`highlightAll` still accepts `{ root }` (a `Document`, `Element`, `DocumentFragment`, or `ShadowRoot`). Only the main `document` waits for `DOMContentLoaded`. Blocks are highlighted concurrently. The returned promise rejects if any block fails, but other blocks keep going.

```js
await hljs.highlightAll({ root: widget.shadowRoot });
```

#### Grammars load on demand

When a block asks for a language that isn't registered, highlightElement calls `loadLanguage()`. That resolves the name through a built-in alias catalog (generated from the grammar sources, see `src/lib/grammar_aliases.js`) and dynamically `import()`s `grammarPath + canonicalId + ".js"`.

When `grammarPath` is unset, the loader uses a `languages/` directory next to the core module (`new URL('./languages/', import.meta.url)`). That matches the npm and CDN layout. Override it when grammars are hosted elsewhere:

Before (v11):

```html
<script src="/assets/highlight.min.js"></script>
<script src="/assets/languages/go.min.js"></script>
<script>hljs.highlightAll();</script>
```

After (v12):

```js
import hljs from '/assets/highlight.js';
hljs.configure({ grammarPath: '/assets/languages/' });
await hljs.highlightAll();
```

New loader APIs:

```js
await hljs.loadLanguage('ts');                          // resolves alias -> typescript.js
await hljs.loadLanguages(['rust', 'go'], { grammarPath: '/vendor/hljs/' });
```

- The loader always requests `<id>.js`, never `<id>.min.js`.
- Concurrent loads of the same grammar are deduplicated. A failed load is not cached and can be retried.
- Grammar modules must default-export a language function, or the load rejects.

`registerAliases` can now point third-party grammars at a module URL. It also throws if `languageName` is missing.

Before (v11):

```js
import unicorn from './unicorn.js';
hljs.registerLanguage('unicorn', unicorn);
hljs.registerAliases(['uc'], { languageName: 'unicorn' });
```

After (v12):

```js
hljs.registerAliases(['uc'], {
  languageName: 'unicorn',
  url: 'https://cdn.example/vendor/unicorn.js'   // takes precedence over grammarPath
});
await hljs.highlightAll(); // `language-uc` blocks import unicorn.js on demand
```

#### Unknown languages reject instead of falling back

In v11 a block with `language-foo` for an unregistered `foo` logged a warning and was treated as `no-highlight`. In v12 the loader is consulted. If `foo` isn't a built-in name/alias and hasn't been registered, `highlightElement` rejects with `Could not find the language 'foo'...` and leaves the block unchanged.

Before (v11):

```html
<pre><code class="language-foo">...</code></pre>   <!-- warned, skipped -->
```

After (v12):

```html
<pre><code class="language-plaintext">...</code></pre>  <!-- or nohighlight, or register `foo` -->
```

#### Pre-existing HTML always throws

A code block that already contains child elements is now always rejected with `HTMLInjectionError`, after the usual security warning is logged. The `ignoreUnescapedHTML` and `throwUnescapedHTML` options are gone; setting them does nothing.

The only exception: children that are all attribute-free `<mark>` elements whose content is plain text. These are not rejected, but they are **not preserved** either. Highlighting uses the block's `textContent`, so the `<mark>` tags are dropped.

Before (v11):

```js
hljs.configure({ ignoreUnescapedHTML: true });  // silence the warning
hljs.configure({ throwUnescapedHTML: true });   // opt in to throwing
```

After (v12):

```js
// Preferred: escape the code in your HTML (&lt; &gt; &amp;).

// Deliberate escape hatch: flatten markup before the check runs.
hljs.addPlugin({
  'before:highlightElement': ({ el }) => { el.textContent = el.textContent; }
});
```

`before:highlightElement` fires before the markup check, so a plugin can sanitize the element on purpose.


### Language Detection and Relevance

Auto-detection has been removed, and so has the relevance scoring that powered it. Every highlight now needs an explicit language.

- `highlightAuto()` removed.
- `autoDetection()` removed.
- `configure({ languages: [...] })` (the auto-detection subset) removed.
- `highlightElement`/`highlightAll` no longer guess. Blocks with no resolvable language are skipped silently and get no `hljs` class (so no theme background either).
- Grammar `relevance` and `disableAutodetect` keys are ignored.

Before (v11):

```js
const result = hljs.highlightAuto(code, ['js', 'python']);
console.log(result.language, result.relevance, result.secondBest);
```

After (v12):

```js
const result = hljs.highlight(code, { language: 'javascript' });
```

```html
<!-- before: <pre><code>...</code></pre> was auto-detected -->
<pre><code class="language-javascript">...</code></pre>
```

Built-in grammars that relied on detection for embedded content no longer highlight it:

- `http`: message bodies after the blank line are no longer highlighted by content sniffing; beta.2 highlights them only when a `Content-Type` header selects JSON or XML (see #4948; `text/html` uses the XML highlighter), otherwise plain text.
- `pgsql`: `$$...$$` / `$tag$...$tag$` bodies are plain text.

Before (v11):

```html
<span class="language-json"><span class="hljs-punctuation">{</span>...
```

After (v12), when the `Content-Type` header does not select JSON or XML:

```html
{&quot;status&quot;: &quot;ok&quot;}
```


### API changes

#### Old `highlight()` signature removed

The `highlight(language, code, ignoreIllegals)` form, deprecated in 10.7, is gone. The only signature is `highlight(code, { language })`. `options` is required.

Before (v11):

```js
hljs.highlight('vbscript', 'your code goes here');
```

After (v12):

```js
hljs.highlight('your code goes here', { language: 'vbscript' });
```

#### `ignoreIllegals` removed

The `ignoreIllegals` option is removed from `highlight()`. Grammar-level `illegal:` matches are now always ignored: the illegal text is kept as ordinary text in the current mode, and parsing continues. That is the same behavior as v11's default (`ignoreIllegals: true`). Passing `ignoreIllegals: false` no longer aborts. At runtime the key is simply ignored; in TypeScript it is an excess-property error.

`illegal:` rules in grammars are still valid and still compiled. `result.illegal` is kept for compatibility, but illegal matches no longer set it to `true`. Don't use it to validate input.

Before (v11):

```js
const r = hljs.highlight(code, { language: 'json', ignoreIllegals: false });
if (r.illegal) showPlainText();
```

After (v12):

```js
const r = hljs.highlight(code, { language: 'json' });
// r.illegal is false for illegal matches; use a real parser to validate
```

#### Removed DOM APIs and plugin callbacks

- `highlightBlock(el)` removed. Use `highlightElement(el)`.
- `initHighlighting()` / `initHighlightingOnLoad()` removed. Use `highlightAll()`.
- `before:highlightBlock` / `after:highlightBlock` plugin callbacks are no longer mapped to the element callbacks. Rename them.

Before (v11):

```js
hljs.initHighlightingOnLoad();
hljs.highlightBlock(el);
hljs.addPlugin({ 'after:highlightBlock': ({ block, result }) => {} });
```

After (v12):

```js
await hljs.highlightAll();
await hljs.highlightElement(el);
hljs.addPlugin({ 'after:highlightElement': ({ el, result }) => {} });
```

#### Changes to Result Data

- `result.relevance` and `result.secondBest` removed.
- Highlighted elements no longer get `el.secondBest`. `el.result` is now just `{ language }` (no `relevance` or `re`).
- `result.code` is the normalized source (see below), not the raw input.

Before (v11):

```js
el.result   // { language: 'xml', relevance: 12, re: 12 }
```

After (v12):

```js
el.result   // { language: 'xml' }
```

#### Line endings and whitespace are normalized

Before grammars run, `highlight()` converts `\r\n` and bare `\r` to `\n`, and replaces form feed (`\f`) and vertical tab (`\v`) with a single space each. This happens after `before:highlight` plugins run. It affects `result.value` and `result.code`.

Before (v11):

```js
hljs.highlight('a\r\nb', { language: 'plaintext' }).code   // "a\r\nb"
```

After (v12):

```js
hljs.highlight('a\r\nb', { language: 'plaintext' }).code   // "a\nb"

// if you truly need CRLF output, convert afterwards
const html = hljs.highlight(code, { language: 'ruby' }).value.replace(/\n/g, '\r\n');
```

Reference: [#3298](https://github.com/highlightjs/highlight.js/issues/3298), [#4686](https://github.com/highlightjs/highlight.js/issues/4686)

#### Mixed-case language names now fail loudly at registration

The registry stores language identifiers lowercase-only, and every lookup already normalizes its query (`getLanguage('PyThon')` resolves today). A mixed-case `registerLanguage()` call used to store the grammar under a spelling no lookup could ever reach: listed by `listLanguages()` yet unhighlightable by any name (#4827). Rather than patching normalization across every path, the write side now enforces the invariant: `registerLanguage()`, `registerAliases()` (the `languageName` option and each alias) and `unregisterLanguage()` throw a `TypeError` on any name containing an uppercase character (Unicode-aware). Lookups stay case-insensitive; only registration is strict.

Before (silently broken):

```js
hljs.registerLanguage('MyLang', myGrammar);        // stored, never findable
hljs.highlight(code, { language: 'mylang' });      // no such language
```

After (v12):

```js
hljs.registerLanguage('mylang', myGrammar);        // canonical: works everywhere
```

Migration: lowercase the identifier you register under. Nothing could have depended on the mixed-case spelling — those registrations were unreachable by design of the lookup normalization. Third-party grammars registering their own names and aliases inherit the rule.

Reference: [#4827](https://github.com/highlightjs/highlight.js/issues/4827)


### Language Files

This would matter if you use these languages, or import their files directly.

- `flix` has been removed. Use the separately maintained grammar at [flix/highlightjs-flix](https://github.com/flix/highlightjs-flix).
- `1c` (1C:Enterprise) has been removed. Use [highlightjs/highlightjs-1c-enterprise](https://github.com/highlightjs/highlightjs-1c-enterprise).
- `coq` has been renamed to `rocq`. `coq` remains an alias.
- `vbscript-html` has been renamed to `asp-vbscript` (Classic ASP with VBScript). `vbscript-html` remains an alias.

Removed grammars are not in the alias catalog, so `language-flix` / `language-1c` blocks reject until you register a grammar yourself.

Before (v11):

```js
import flix from 'highlight.js/lib/languages/flix';
import onec from 'highlight.js/lib/languages/1c';
```

After (v12):

Both repositories ship an ES module build in `dist/` (`flix.es.min.js`, `1c-enterprise.min.js`).

```js
import flix from './vendor/flix.es.min.js';
import onec from './vendor/1c-enterprise.min.js';
hljs.registerLanguage('flix', flix);
hljs.registerLanguage('1c', onec);
// or, for an ES module with a default export:
hljs.registerAliases([], { languageName: 'flix', url: '/vendor/flix.js' });
```

For Rocq, `language-coq` blocks, `getLanguage('coq')`, and `loadLanguage('coq')` keep working. The loader maps both names to `rocq.js`, and the canonical id reported by `listLanguages()` and the grammar manifest is `rocq`. Note that `result.language` echoes the name you passed in (`coq`), not the canonical id. Only a direct import of the old file breaks:

Before (v11):

```js
import coq from 'highlight.js/lib/languages/coq';
hljs.registerLanguage('coq', coq);
```

After (v12):

```js
import rocq from 'highlight.js/languages/rocq.js';
hljs.registerLanguage('rocq', rocq);   // registers the `coq` alias too
```


### Styles and CSS

#### `styles` renamed to `themes`; `scss` removed

The `styles` folder is now `themes` in the source tree and in every build. The `scss` folder (a verbatim `.scss` copy of `styles`) is gone; use the `.css` files.

Before (v11):

```js
import 'highlight.js/styles/github.css';
import 'highlight.js/scss/github.scss';
```

After (v12):

```js
import 'highlight.js/themes/github.css';
```

#### Explicit font size

Every built theme file now sets code blocks (`.hljs` inside `<pre>`) to 16px. Inline code still inherits its font size from the surrounding text. Before, blocks inherited their size from the page too.

Before (v11):

```css
/* no font-size; inherited from the page */
```

After (v12):

```css
:where(pre) .hljs { font-size: 16px; }

/* to restore inheritance, load after the theme: */
.hljs { font-size: inherit; }
```

#### Contrast changes

Some theme colors changed to improve legibility. If you use a built-in theme, check that you're still happy with how it looks.

- `default`: four colors darkened to clear WCAG AA (4.5:1) against its background.
- `dark`: string-group and comment-group colors lightened (about 60 Lc APCA).
- Comment colors in the other first-party, non-Base16 themes were raised toward about 60 Lc APCA, keeping their hue. Where a comment shared a selector with other scopes, the selector was split so only comments changed.
- `brown-paper`: comments are now `#000000`, which reaches only 57.26 Lc on its warm background (the maximum available).
- `equinox` is unchanged. It derives colors from `currentColor` and sets no fixed background, so its contrast depends on your page.
- Base16 themes are unchanged.

These are measured targets, not a guarantee for every scope or background.

Before (v11), `default.css`:

```css
.hljs-comment { color: #697070; }
.hljs-regexp, .hljs-symbol, .hljs-variable /* ... */ { color: #ab5656; }
.hljs-literal { color: #695; }
.hljs-meta .hljs-string { color: #38a; }
```

After (v12), `default.css`:

```css
.hljs-comment { color: #696f6f; }
.hljs-regexp, .hljs-symbol, .hljs-variable /* ... */ { color: #aa5454; }
.hljs-literal { color: #517944; }
.hljs-meta .hljs-string { color: #2d7795; }
```

`tools/checkTheme.js` now reports APCA Lc alongside WCAG 2 ratios:

```sh
node tools/checkTheme.js src/themes/default.css
```

#### Shebang scope

`hljs.SHEBANG()` now uses the scope `meta.shebang` instead of `meta`. Rules targeting `.hljs-meta` still match.

Before (v11):

```html
<span class="hljs-meta">#!/usr/bin/env bash</span>
```

After (v12):

```html
<span class="hljs-meta shebang_">#!/usr/bin/env bash</span>
```

#### Function and class wrapper scopes

Many grammars stopped wrapping a whole declaration in a `function` or `class` span. They now scope the name itself as `title.function` or `title.class`. A theme that styles `.hljs-function` or `.hljs-class` no longer matches anything in these grammars. `.hljs-title` still matches.

- `.hljs-function` is gone from: `bash`, `coffeescript`, `crystal`, `erlang`, `go`, `irpf90`, `kotlin`, `livecodeserver`, `lua`, `matlab`, `moonscript`, `openscad`, `php`, `protobuf`, `purebasic`, `scilab`, `zephir`, `aspectj`.
- `.hljs-class` is gone from: `aspectj`, `c`, `crystal`, `haskell`, `moonscript`, `objectivec`, `zephir`.

Before (v11), Go:

```html
<span class="hljs-function"><span class="hljs-keyword">func</span> <span class="hljs-title">main</span><span class="hljs-params">()</span></span>
```

After (v12):

```html
<span class="hljs-keyword">func</span> <span class="hljs-title function_">main</span><span class="hljs-params">()</span>
```

Style the name with `.hljs-title`, or `.hljs-title.function_` and `.hljs-title.class_` where the grammar adds the suffix.


### Grammar Authors

This would matter if you maintain a third-party grammar or plugin.

#### `classNameAliases` => `scopeAliases`

`classNameAliases` has been renamed to `scopeAliases`, and the old key is ignored. To support both v11 and v12, include both:

Before (v11):

```js
return { classNameAliases: SCOPE_ALIASES /* ... */ };
```

After (v12):

```js
return {
  classNameAliases: SCOPE_ALIASES, // v11
  scopeAliases: SCOPE_ALIASES,     // v12
  // ...
};
```

#### Relevance and detection keys are ignored

- `relevance` on modes and `disableAutodetect` on languages are no longer read. They're harmless, but can be removed.
- The `keyword|N` relevance suffix is still stripped for compatibility. The number is ignored.
- Keyword groups whose names start with `_` used to be "hint" buckets (counted for relevance, never emitted). They are now emitted like any other scope. Remove such groups.

Before (v11):

```js
keywords: { keyword: ['fn'], _hints: ['foo'] }   // `foo` stayed plain text
```

After (v12):

```js
keywords: { keyword: ['fn'] }                     // `_hints` would emit <span class="hljs-_hints">
```

#### Multiple `subLanguage` values

A `subLanguage` array used to auto-detect among its entries. Now only the first entry is used, and an empty array has no language to use. Use a single string.

Before (v11):

```js
{ subLanguage: ['javascript', 'css'] }
```

After (v12):

```js
{ subLanguage: 'javascript' }
```

#### `illegal` never aborts

`illegal` still compiles, but a match no longer stops parsing (see [`ignoreIllegals` removed](#ignoreillegals-removed)). Don't rely on it to rule a language out.

Before (v11):

```js
{ illegal: /</ }   // could abort when ignoreIllegals: false; also hinted detection
```

After (v12):

```js
{ illegal: /</ }   // matched text stays plain; parsing continues
```

#### Regex lookbehind is allowed

Grammars may now use `(?<=...)` / `(?<!...)`. The built-in `bash`, `cpp`, `gcode`, `haskell`, `ini`, `php`, `r`, `scala`, and `yaml` grammars now do. JavaScript engines without RegExp lookbehind (for example Safari before 16.4) will fail to parse those grammar files, and any bundle that includes them.

Before (v11):

```js
{ begin: /::/ },        // workaround mode to swallow scope operators
{ begin: /:/, /* initializer */ }
```

After (v12):

```js
{ begin: /(?<!:):(?!:)/, /* initializer */ }
```

#### `__emitTokens` is still private

`__emitTokens` (custom parsers) remains private/beta API in v12. It is not covered by semver or the published types.

```js
// v11 and v12: same status, use at your own risk
return { name: 'X', __emitTokens(code, emitter) { /* ... */ } };
```


### TypeScript

`types/index.d.ts` follows the v12 API.

- Removed: `highlightAuto`, `highlightBlock`, `initHighlighting`, `initHighlightingOnLoad`, `autoDetection`, `vuePlugin`/`VuePlugin`, `AutoHighlightResult`, the deprecated `highlight(languageName, code, ignoreIllegals)` overload, `HighlightResult.relevance`/`secondBest`, `HighlightOptions.ignoreIllegals`, `HLJSOptions.languages`/`ignoreUnescapedHTML`/`throwUnescapedHTML`, `LanguageDetail.disableAutodetect`/`classNameAliases`, `Mode.relevance`, and the `*:highlightBlock` plugin events.
- `newInstance` is no longer declared. It still exists at runtime; typed code should use `new HighlightJS()`.
- Added: `loadLanguage`, `loadLanguages`, `LoadLanguageOptions`, `RegisterAliasesOptions` (`url`), `HLJSOptions.grammarPath`, `HighlightJS`/`HighlightJSConstructor`, a named `hljs` export, and module declarations for `highlight.js/languages/*`, `highlight.js/languages/*.js`, and `highlight.js/all`.
- `highlightElement` and `highlightAll` return `Promise<void>`.

Before (v11):

```ts
import hljs from 'highlight.js';
const other = hljs.newInstance();
hljs.highlightElement(el);              // void
```

After (v12):

```ts
import hljs, { HighlightJS } from 'highlight.js';
const other = new HighlightJS();
await hljs.highlightElement(el);        // Promise<void>
```

#### Third-party grammar builds

ES modules are the canonical build for third-party grammars. Ship at least `dist/<name>.js` and `dist/<name>.min.js`, each with the grammar as its default export. Supporting v11 as well is your choice.

The [grammar template](https://github.com/highlightjs/highlightjs-grammar-template) builds these from one source file with Rollup, plus two optional CJS files for v11:

| File | Format | Required |
|---|---|---|
| `dist/<name>.js`, `dist/<name>.min.js` | ES module | yes |
| `dist/<name>.cjs`, `dist/<name>.min.cjs` | CJS, registers itself on the global `hljs` | no, v11 only |

On v12, use the ES module:

```js
hljs.registerAliases([], { languageName: 'example', url: '/vendor/example.min.js' });
```

If you publish releases, bump the major version when you move to this layout. See the [language contribution guide](https://highlightjs.readthedocs.io/en/latest/language-contribution.html) for details.

A grammar that only ships a classic build still works on v12 if the global exists before the script runs. `highlightAll()` must wait for it:

```html
<script type="module">
import hljs from '/assets/highlight.min.js';
window.hljs = hljs;
const script = document.createElement('script');
script.src = '/vendor/classic-grammar.min.js';
script.onload = () => hljs.highlightAll();
document.head.append(script);
</script>
```


### Building from source

`tools/build.js` and its `-t node`, `-t cdn`, and `-t browser` targets are gone. `tools/build_esm.js` (`npm run build`) is the only builder. It emits the core and one file per grammar; it does not concatenate a custom bundle.

The `extra/` folder is gone too. Third-party grammars are no longer built inside a highlight.js checkout; build them in their own repository (see [Third-party grammar builds](#third-party-grammar-builds)).

Before (v11):

```sh
node tools/build.js -t cdn python javascript
```

After (v12):

```sh
node tools/build_esm.js python javascript
```
