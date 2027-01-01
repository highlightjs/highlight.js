# Language-Review Skill — Learnings Log

Append-only scratchpad for hard-won facts about *doing* the grammar-refresh work:
harness quirks, tooling gotchas, verification traps, things that cost a rederive.
This is not the standard (that's `SKILL.md`); it's the accumulated experience that
makes each pass faster and safer. `SKILL.md` points here—read it before starting a
grammar, and append anything durable you discover so the next session inherits it.

Format: one `## <short title>` per learning, dated, concrete (commands, file paths,
exact failure modes). Never delete an entry; supersede it with a newer dated note if
it turns out wrong, so the history of how we learned stays intact.

---

## Markup harness mechanics (how `.expect.txt` is produced and compared) — 2026-12-30

Stop rederiving this each time; the whole flow lives in `test/markup/index.mjs`:

- Runner: `npm run test-markup` → `mocha test/markup`. Filter to one grammar with
  the env var: `ONLY_LANGUAGES=<lang> npm run test-markup`.
- Discovery: for each language dir the loader globs `test/markup/<lang>/*.expect.txt`.
  The basename minus `.expect.txt` is the test name; the source file is the same path
  with `.expect` removed (`<name>.txt` feeds `<name>.expect.txt`).
- Comparison: it runs `hljs.highlight(source, { language }).value` from
  `build/esm/all.js`, then compares against the `.expect.txt` contents
  (whitespace-trimmed). Any byte difference fails. So fixtures are golden-output, not
  semantic assertions—regenerating them changes what "pass" means.
- Generation: there is a commented-out generator line (~index.mjs:35) that writes
  current output back into `.expect.txt`. Use it ONLY to bootstrap a brand-new fixture,
  then eyeball the emitted HTML for correctness—never blindly commit regenerated output
  for an existing fixture, since a behavior change would silently bless itself.
- Build coupling: the tests import from `build/esm/all.js`, which is stale until you
  rebuild. Always run `node tools/build_esm.js --no-minify <lang>` AFTER editing the
  grammar and BEFORE the markup test, or you'll test old code. For grammar-only edits a
  filtered build suffices; run full `npm run build` + `npm test` as the final gate.
- Skip convention: `name.skip.txt` + `name.skip.expect.txt` marks a known-unsupported
  edge case; the loader registers it via `it.skip` (listed, non-failing) so CI stays
  green while the gap is documented. See `docs/building-testing.rst`.

## The write tool strips trailing EOF newlines — 2026-12-30

The `write` tool drops the final newline of any file it creates/overwrites. Every
grammar file and fixture must end with exactly one `\n` or lint/diff checks flag it
(caught on mizar, ldif, brainfuck, subunit). Guard after every write:

```javascript
const fs=require('fs');
let t=fs.readFileSync(p,'utf8');
if(!t.endsWith('\n')) fs.writeFileSync(p,t+'\n');
```

Run this as part of the post-edit verification step, before lint. Prefer generating
keyword-heavy files through a Node builder script anyway—it guarantees the newline and
lets you assert set/order identity in the same pass.

## Illegal rules are behavior-neutral in v12 — 2026-12-30

v12 core ignores illegal matches ("remain ordinary text"); `result.illegal` is hardcoded
false and no throw site produces an Illegal message. So dropping a decorative
`illegal: '...'` rule cannot change emitted output—removal is provably safe, and the
skill says strip legacy illegals. Confirmed reading src/highlight.js (~606–626, ~700–728)
while refreshing rib. If empirical proof is ever wanted, a HEAD-vs-new highlight diff on
a sample containing the illegal token settles it, but the semantics already guarantee it.

## Keyword lists are order-independent; arrays are presentational — 2026-12-30

`compile_keywords.js` splits keyword strings into a flat word→scope map; matching is by
word, not position. Converting a concatenated string to a vertical array therefore never
changes highlighting—only readability—*provided the set is identical*. Always prove set
identity programmatically before/after (same words, count equal), and preserve existing
order when converting so the diff stays reviewable. Do not code-unit re-sort unless the
list was already sorted; some grammars rely on incidental ordering that a sort would flip.

## Behavior-preserving A/B probe technique — 2026-12-30

For any behavior-preserving refresh, don't settle for "fixtures pass" alone when
coverage is thin (e.g. fix has ONE fixture). Prove equivalence empirically:

1. Save the modernized file, `git show HEAD:<path> > <path>` to swap in the old
   grammar, filtered-build, run a probe script that highlights N edge-case inputs
   through `build/esm/all.js` and writes JSONL `{i, html}` lines.
2. Restore the new file, rebuild, rerun the same probes to a second JSONL.
3. `cmp` the two files — identical means behavior-preserving beyond dispute.

Probe set should cover shapes fixtures miss: empty input, lone/unpaired delimiters,
consecutive delimiters (empty regions), delimiter characters inside values, missing
terminators, embedded newlines. Caveats: ESM imports resolve relative to the SCRIPT's
directory, not cwd — put the probe script in the repo or use absolute import paths.
Also beware naive regex-literal text-diffing: comments containing `/` fool it, and
hoisting constants legitimately reorders literals; compare compiled semantics
(A/B outputs), not source text.

## Authoring fixtures: settle source bytes FIRST, then generate expect — 2026-12-30

Order matters or the golden output mismatches: the EOF-newline guard mutates the
source AFTER generation, and a trailing `\n` can land inside a string span, changing
the highlight. Correct sequence: (1) write source, (2) run the EOF guard / any
byte-mutating step, (3) confirm bytes settled (hexdump), (4) generate `.expect.txt`
from the settled source, (5) never touch the source again. Hit on fix/edge-cases:
generated expect, then the guard appended `\n`, test failed on a span-boundary diff.

## `$pattern` is live core config; audit every keyword group for firing — 2026-12-30

Two q-refresh facts worth carrying:

- A `keywords` object may carry `$pattern` (custom word matcher). mode_compiler.js
  (~:320) reads it, shallow-copies the keywords object before deleting the key
  ("compiled multiple times" hazard), and uses it as the identifier regex. It is
  NOT dead config — preserve it on refresh. In q its optional-backtick capture
  exists so backtick-prefixed TYPE tokens (`` `long$ ``) match as single words;
  backtick-prefixed KEYWORDS (`` `select``) deliberately stay plain.
- Probe that each keyword group actually FIRES before writing fixtures around it.
  Numeric-looking keywords can be shadowed by number modes: q's entire `literal`
  group (`0b`, `1b`) is dead in baseline — C_NUMBER scopes the digit and leaves `b`
  bare, so `hljs-literal` never appears. If a group is dead, do not bless the
  shadowed rendering as a passing fixture; use `.skip` + flag for owner (leave /
  drop-dead-config / real-fix-separate-PR).
- Case-sensitivity check belongs in the A/B probe set: languages WITHOUT
  `case_insensitive` must leave UPPER-case tokens plain (q: `SELECT` → no scope).
- `compileKeywords` splits string form on single spaces only; mirroring that with
  `.split(' ')` in a builder and proving `array.join(' ') === original` gives
  byte-identity for string→array conversions (AGENTS.md prefers arrays passed
  directly — no join/split round-trip).

## Never bless buggy output as golden — use the .skip convention — 2026-12-30

If an edge-case probe reveals output that looks WRONG (not just unusual), do not
commit it as a passing fixture — that cements the bug and makes the eventual real
fix fail CI. Instead put the shape in `name.skip.txt` + `name.skip.expect.txt` so
the harness lists it as pending (documented, non-failing), and file the bug for the
owner. Found on fix: empty-valued fields (`2=\x01`) corrupt the next field's span
because the TAG end pattern demands ≥1 char after `=`; hexdump-proved the separator
byte hiding inside an attr span. Baseline-identical (A/B), so pre-existing, flagged
not fixed. Diagnose "looks wrong" cases by hexdumping the emitted HTML before
deciding bless-vs-skip.
