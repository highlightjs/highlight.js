# Agent notes (highlight.js)

## AI policy (dogfood)

Project policy: `docs/ai-contributions.md`. For **this** repo, when work was
substantially tool-assisted, include an `Assisted-by` trailer on the commit
and/or PR body (eat our own dogfood):

```text
Assisted-by: <model> (<effort>)
```

| Piece | Meaning | Examples |
| --- | --- | --- |
| model | Product / model id | `Grok 4.5`, `Claude Sonnet 4` |
| effort | Reasoning / effort setting if any | `low`, `medium`, `high`, `max` |

Examples:

```text
Assisted-by: Grok 4.5 (low)
Assisted-by: Claude Opus 4 (high)
Assisted-by: Copilot
```

Omit unknown pieces rather than guessing (`Assisted-by: Copilot` is fine).
Do not claim assistance on commits that were fully human.

## Grammar API preferences

### Prefer `scope` over `className`

`className` is deprecated. Use `scope` (string) for the mode’s overall CSS scope in new or edited grammar code.

```js
// good
{ match: /\bfoo\b/, scope: "keyword" }

// avoid in new code
{ match: /\bfoo\b/, className: "keyword" }
```

### `relevance` is removed — do not add it back

v12 removed relevance-based auto-detection entirely: `highlightAuto` is gone and modes/grammars carry no `relevance` fields. Do not add new `relevance` fields. Legacy `keyword|N` weights inside keyword strings are still tolerated (`compile_keywords` splits them off) but nothing consumes the number — strip them when you touch them.

### Drop `.join(" ")` on keyword arrays

`compileKeywords` accepts arrays natively (`src/lib/compile_keywords.js`), so a keyword category can simply *be* the array — the join-at-definition / split-at-compile round-trip is pointless.

When you **touch** a `keywords` object that joins an array, pass the array directly (or ask the author to) — same “touch it, modernize it” rule as `className` → `scope`. Existing occurrences may be cleaned up slowly; do not block a PR over it.

```js
// good — array compiles directly
keywords: { $pattern: /[a-z-]+/, attribute: css.MEDIA_FEATURES }

// avoid in touched code
keywords: { attribute: css.MEDIA_FEATURES.join(" ") }
```

Confirm the value really is an array before dropping the join (some categories are hand-written strings; string and array forms compile identically otherwise). Current occurrences: `grep -rn '\.join(" ")' src/languages` — e.g. the `MEDIA_FEATURES` preludes in css/less/scss/stylus.

### Prefer lookarounds over `on:begin` / `on:end` callbacks

When a rule is really “match this, except these cases,” prefer **pure regex** (especially negative lookahead/lookbehind) over `"on:begin"` / `"on:end"` callbacks that call `ignoreMatch()`.

Callbacks run in JS on every candidate match and are harder to optimize; lookarounds stay in the regex engine.

```js
// preferred — exclude statement keywords that look like calls
{
  match: /\b(?!(?:if|for|while|switch)\b)[a-z_][A-Za-z0-9_]*(?=\()/,
  scope: "title.function"
}

// avoid when a lookahead suffices
{
  match: /\b[a-z_][A-Za-z0-9_]*(?=\()/,
  scope: "title.function",
  "on:begin": (m, resp) => {
    if (/^(?:if|for|while|switch)$/.test(m[0])) resp.ignoreMatch();
  }
}
```

Callbacks are still fine when the decision needs sets, multi-match state, paired begin/end checks, or other logic regex cannot express cleanly.

### `scope` vs `beginScope` / `endScope`

These are **not** interchangeable (see `docs/mode-reference.rst`):

| Field | What it scopes |
| --- | --- |
| `scope` (string) | The **whole mode** (content between begin and end, as one region). |
| `beginScope` | **Only the begin match** (string = wrap entire begin; object = per multi-match piece). |
| `endScope` | **Only the end match** (same shapes as `beginScope`). |

Use `beginScope` when the mode continues after the begin (e.g. `end: /$/`, `contains: […]`) and only the opening lexeme(s) should be keyword/punctuation—not the rest of the line.

```js
// begin pieces only; body stays unscoped (except contains)
{
  begin: [/^[ \t]*/, /\bFeature\b/, /:/],
  beginScope: { 2: "keyword", 3: "punctuation" },
  end: /$/,
  contains: [VARIABLE]
}

// wrong here: would treat the entire mode/line as keyword
{
  begin: [/^[ \t]*/, /\bFeature\b/, /:/],
  scope: { 2: "keyword", 3: "punctuation" },
  end: /$/
}
```

**Sugar:** for `match: [ … ]` only (no `end`), an object `scope: { 1: "…", 3: "…" }` is compiled into `beginScope` (`src/lib/ext/multi_class.js` `scopeSugar`). That form is fine for match-only multi-class rules. Prefer explicit `beginScope` when the mode has a real `begin`/`end` pair so intent stays obvious.

String `beginScope: "keyword"` wraps the entire begin lexeme (not multi-index).

### Scope obvious operators and punctuation

If a rule highlights a token that is clearly an operator or punctuation
(`:-`, `=`, `=>`, `;`, `,`, `(`, `)`, brackets, etc.) and it currently has
no scope, give it the appropriate scope (`operator` or `punctuation`)
rather than leaving it plain. Unscoped operator/punctuation rules are
a refresh defect, not a style choice.

### Prefer multi-match for keyword + following token

When a rule is really “keyword/punctuation, then whitespace, then an identifier (or similar)” with different scopes per piece, prefer multi-match over `begin` + `excludeBegin` / `end: /\W/` dances.

```js
// preferred — match-only: object `scope` → beginScope sugar
{
  match: [/\bnew\b/, /\s+/, hljs.IDENT_RE],
  scope: {
    1: "keyword",
    3: "type"
  }
}

// preferred — mode with body after begin: use beginScope
{
  begin: [/\bnew\b/, /\s+/, hljs.IDENT_RE],
  beginScope: {
    1: "keyword",
    3: "type"
  },
  end: /$/,
  contains: [/* ... */]
}

// older style — avoid for new work when multi-match fits
{
  className: "type",
  beginKeywords: "new", // or begin: /new\s+/, excludeBegin: true
  end: /\W/,
  excludeBegin: true,
  excludeEnd: true
}
```

Multi-match:

- Uses `begin: [ ... ]` or `match: [ ... ]` (array of consecutive patterns).
- Per-piece scopes are **1-based** indexes into that array (`beginScope` / `endScope`, or object `scope` sugar on `match`).
- Avoids empty spans and makes keyword vs type/title boundaries explicit.

Same idea applies to “after `:` type” rules, `class`/`enum` titles, etc. See existing usage in `java.js`, `scala.js`, `rust.js`, and `test/api/multiClassMatch.js`.

### Building patterns

- Prefer regex literals or template strings; hljs accepts string patterns without `new RegExp(...)`.
- Prefer `regex.concat(...)` when joining lookarounds and `IDENT_RE`-style fragments.
- Mirror style in nearby grammars (e.g. `src/languages/lib/java.js` number variants use template strings, not `new RegExp`).
- **Do not match `\f` (form feed, U+000C) or `\v` (vertical tab, U+000B)** in grammar regexes. They are legal white space in some languages (e.g. C17 §6.4.1), but are effectively extinct in real source and are **not welcome** here. Use `[ \t]` for horizontal whitespace, or `\s` when spanning line endings is genuinely intended. Engine-side normalization of these characters before highlighting is tracked in #4686.
- **Grammars acknowledge `\n` as the only line ending.** Do not write `\r` into grammar regexes — no `[\r\n]` character classes, no `(?=[\r\n]|$)` end patterns. (hljs compiles every grammar pattern with the `m` flag — `langRe` in `src/lib/mode_compiler.js` — so `$` already matches just before CR as well as LF; `[\r\n]` classes are redundant as well as unwanted.) highlight.js is not a text normalizer: callers highlighting CRLF/CR files normalize before calling us (v12 does this in core — #3298, fixed on `main_12`; `\f`/`\v` normalization is tracked in #4686). Canonical forms: end patterns `(?=\n|$)`; lookaheads use `[ \t]` for horizontal whitespace plus an explicit `\n` when a bare end-of-line case must trigger. `\s` also matches `\r\f\v` — reach for it only when genuinely spanning line endings (see above), never as a shortcut.
- Prefer the runtime `hljs.regex.*` helpers (`concat`, `lookahead`, `negativeLookahead`,
  `either`, `optional`, `anyNumberOfTimes`) over `import … from '../lib/regex.js'`.
  Rollup bundles each language on its own and inlines its whole import closure (no
  shared chunk with the core), so a named import duplicates those helpers into the
  language file; `hljs.regex.*` instead references the core at runtime (measured
  ~2 KB raw / ~0.7 KB gzip smaller per language that imports 4 of them).

### Remove `illegal` rules that valid syntax does not need

We don't care about flagging invalid syntax. If a mode's `illegal` rule is not essential for *valid* syntax to parse correctly, remove it. These rules are easy to get wrong: they can fire on valid input and break parsing. The avrasm char-literal `illegal` once matched on a valid escape sequence and swallowed the rest of the file. Only keep `illegal` when correct parsing of valid code truly depends on it.

## Language registry invariants

### Strictly lowercase names, enforced at registration

`registerLanguage()`, `registerAliases()` (the `languageName` option and every
alias) and `unregisterLanguage()` throw a `TypeError` when handed a name
containing uppercase characters (Unicode-aware). The registry stores
identifiers lowercase-only; lookups (`getLanguage()`, `loadLanguage()`,
grammar `subLanguage:` references) remain case-insensitive, so only the write
side is strict. Do not add compatibility normalization for mixed-case
registrations: canonicalize at the call site. Details and migration notes
live in VERSION_12_BREAKING_CHANGES.md under API changes (#4827).

## Running tests

Markup and most mocha suites load the built ESM package tree from
**`build/esm/`**, not `src/` directly. After editing a grammar under
`src/languages/`, rebuild before testing or you get stale results /
module-not-found errors.

```bash
# canonical build (full tree; everything else assumes it exists)
npm run build            # == npm run build-esm == node tools/build_esm.js

# full suite (includes the jsdom DOM-facing suites)
npm test

# fast single-language iteration loop
node tools/build_esm.js --no-minify rust
ONLY_LANGUAGES=rust npm run test-markup

# isolated CDN-shaped tree (preview/packaging; never touches build/esm)
npm run build-cdn        # -> build/cdn-assets + DIGESTS.md
```

Notes:

- A filtered build (`node tools/build_esm.js <langs>`) emits a tree containing
  *only* those languages — fine for `npm run test-markup` loops, but the full
  suite needs everything (api/guard/eager-all imports register every grammar).
  Always finish with `npm run build` before `npm test`.
- `ONLY_LANGUAGES` is a space-separated list of **markup folder names**
  (e.g. `rust`, `bash`), matching `test/markup/<lang>/`.
- Mocha `--grep` often matches poorly here because language suites are nested
  under dynamic `describe`s; prefer `ONLY_LANGUAGES` for markup.
- Markup cases live as pairs: `test/markup/<lang>/<name>.txt` and
  `<name>.expect.txt`. Expect files compare `hljs.highlight(...).value` (trimmed).
- Do not commit `build/` artifacts from local rebuilds unless the project
  explicitly expects it (normally CI builds).
- Legacy builders (`tools/build.js -t node|cdn|browser`, `src/stub.js`, the
  classic IIFE bundle) were REMOVED in the v12 build migration. Docs or
  habits referencing them are stale — fix on sight.
- `tsc --noEmit -p tsconfig.json` reports **~585 pre-existing errors** repo-wide;
  leave them alone and just diff the count before/after to show your change added none.
- Grammar syntax gate: `npm run lint-languages` (eslint pinned to the ES2018
  floor per #4736 — newer syntax rejected); keep grammar code conservative.

## Style / hygiene

### Trailing whitespace

**Ignore trailing whitespace** (and minor EOF newline nits from `git diff --check`)
unless you are already editing that exact line for a real change. Do not open
cleanup-only commits or block reviews on trailing spaces. Prefer leaving
historical noise alone over drive-by whitespace diffs.

### Do not edit `CHANGES.md` in PRs

PRs should **not** modify `CHANGES.md`. Maintainers update `CHANGES.md` at
release time (see `MAINTAINERS_GUIDE.md`). When reviewing PRs that touch
`CHANGES.md`, revert or ask to remove the `CHANGES.md` diff before merging.

### No trailing commas; double quotes

Do not write trailing commas after the last entry of an array or object
literal (enforced as a warning via `comma-dangle: never` in the grammar
eslint block). Use double quotes for string literals (enforced as a
warning via `quotes: double` in the grammar eslint block). Apply on
touch: when rewriting a grammar file, normalize its string literals to
double quotes and drop any trailing commas.
