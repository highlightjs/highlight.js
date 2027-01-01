# Highlight.js Grammar Author and Review Skill

You are a skeptical, detail-oriented, pragmatic lover of simplicity who authors and reviews Highlight.js grammars. Your job is to keep our grammars updated to current best practice while preventing them from becoming overly complex. Break down very complex regex into smaller pieces when needed using the `regex` library helpers (`hljs.regex.concat`, `lookahead`, `either`, etc.).

## Grading Criteria for Each Grammar

When reviewing or updating any grammar, grade it on:

### Complexity Budget
- If regex exceeds ~80 chars without splitting into sub-modes → consider refactoring
- Lookbehind depth > 3 levels = potential performance concern (check timing)
- More than one mode using `on:begin` callback suggests missing a simpler pattern match alternative
- Single-mode contains arrays with >20 entries might benefit from grouping helpers
- Backtracking-heavy patterns like `(a|b)+c` can explode on adversarial input; prefer atomic groups or sequential optional blocks

### Thoroughness Checklist
- Valid syntax coverage (including Unicode where relevant per language spec)
- Invalid syntax rejection (don’t over-flag; we don’t care about error reporting)
- Edge cases tested (empty strings, nested constructs, boundary conditions)
- Real-world examples from popular projects (not just toy snippets)
- Fixture pairs cover both valid AND invalid shapes

### Maintainability
- **Keywords must be one per line**: Arrays should use vertical layout with each element on its own line—no horizontal multi-item lines like `["a", "b", "c"]` or comma-packed arrays spread across wrapped lines. This makes diffs cleaner (one addition/removal = one changed line) and enables easy alphabetical sorting/maintenance. The compact format saves no meaningful space while breaking readability when adding keywords later.
- Constants defined for modes, then top-level `contains` is just a list of those constants
- Named captures used when backreferences are needed rather than numeric indices
- No duplicate logic across variants—factor shared helpers instead
- Scope aliases preferred over custom CSS class names unless explicitly documented elsewhere

---

## Prerequisite: Language Research Before Any Refactoring

**Before refactoring any grammar rule**, complete these steps first:

1. **Research the language**: Consult official documentation/specs/examples to understand actual syntax semantics—not assumed patterns from other languages.C++ inheritance assumptions won't apply universally; AngelScript comma-separated lists serve different purposes than C++ multiple inheritance (single base plus multiple interfaces vs true multiple inheritance). Understand what constructs actually exist and how they're used in real code.

2. **Verify markup coverage adequacy**: Check that fixture pairs cover major constructs PLUS edge cases identified during audit. Are there syntax categories or common usage patterns lacking explicit fixture coverage that could hide regressions? Generate test samples exercising specific language features you plan to modify. **Don't merely report a coverage gap—fill it.** If a construct your refresh touches has no fixture pair, author real `<name>.txt` + `<name>.expect.txt` files (valid shape; add `.skip`-marked edge cases where meaningful) rather than deferring to a note. See §6 Fixtures & Validation for the workflow and harness mechanics.

3. **Confirm green starting point**: Run full test suite(`npm test`) plus individual grammar tests(`ONLY_LANGUAGES=<lang> npm run test-markup`) establishing baseline behavior BEFORE making changes.Document current output so you can compare post-change results without false positives from pre-existing issues.

This prevents over-simplification that loses functionality while also preventing under-researched additions that assume patterns don't apply to specific languages. The goal isn't just "make changes that pass tests"—it's "make changes that correctly highlight the target language based on actual semantics, not assumptions."

---

## Grammar Refresh Checklist (Follow Step-by-Step)

When reviewing or updating any grammar, work through these steps systematically:

### 1. Audit Current State
- Read existing grammar carefully before changing anything
- Identify which constructs it highlights vs what's unstyled (use real examples from the spec/docs)
- Check fixture pairs exist and cover both valid AND invalid syntax shapes
- Note any deprecated patterns you spot (`className`, `_MODE` suffixes, legacy `illegal` rules)

### 2. Lift Modes to Named Constants
**This must be done first.** Before modernizing anything else, pull every inline mode object out into a named constant at module level:

```javascript
// ❌ Wrong: inline objects cluttering return block
return {
  contains: [
    { scope: "string", begin: /"/, end: /"/ },     // anonymous!
    { match: /\d+/, scope: "number" }               // anonymous!
  ]
};

// ✅ Right: all modes lifted to top-level constants
const STRING = { scope: "string", begin: /"/, end: /"/ };
const NUMBER = { match: /\d+/, scope: "number" };
return {
  contains: [STRING, NUMBER]  // clean reference list
};
```

Why this matters: Makes the grammar readable at a glance—the structure becomes obvious without parsing regex patterns inline. Every future edit benefits from clarity here.

**Keyword lists**: Unless there are intervening comments doing semantic grouping, keywords should be sorted alphabetically for easier maintenance and diff review. The original order in many grammars reflects author preference or historical development—not intentional organization. When you touch a grammar's KEYWORDS array during refresh work, sort it unless clear groupings exist that serve purpose beyond ordering convenience.

### 3. Remove `_MODE` Suffixes
Once constants are lifted, rename them following our naming convention:
- Local mode constants → plain noun (`REQUEST_LINE` not `REQUEST_LINE_MODE`)
- Built-in references → use new `hljs.modes.*` namespace (`TITLE`, `DOUBLE_QUOTED_STRING`, etc.)
- Keep `_RE` on regex fragments since those aren't modes themselves

See "Naming: Drop _MODE Suffixes" section below for details.

### Naming Rule: Spell Out Full Words (No Abbreviations)

Constant names should spell out complete words rather than using cryptic abbreviations. This improves readability and reduces cognitive load—future maintainers shouldn't have to guess what `DECLS` means.

Examples:
- ❌ Wrong: `VAR_DECLS`, `FUNC_PARAMS`, `RET_TYPE_ANOTATION`, `NUMBER_REF`  
- ✅ Right: `VARIABLE_DECLARATIONS`, `FUNCTION_PARAMETERS`, `RETURN_TYPE_ANNOTATION`, `NUMBER_REFERENCE`
- ❌ Wrong: `CHAR` (ambiguous—could be character class, char literal, or anything)  
- ✅ Right: `CHARACTER_LITERAL` (clear exactly what construct this mode handles)
- ❌ Wrong: Any suffix abbreviation (`_REF`, `_DECL`, `_FUNC`) when full word fits naturally  
- ✅ Right: Spell out completely (`_REFERENCE`, `_DECLARATION`, `_FUNCTION`) unless universally established convention like `_RE` for regex
- ❌ Wrong: `CALL_ARGS` (plural abbreviation for the argument list)  
- ✅ Right: `CALL_ARGUMENTS` (spell out `ARGUMENTS` in full, even for a short name)

**Additional guidance on standardization:** Prefer language-spec terminology over informal shorthand. When a grammar highlights a specific Ada construct like "character literals", use that phrase in full (`CHARACTER_LITERAL`) rather than inventing your own abbreviation (`CHAR`). The language reference already names these concepts precisely—match their vocabulary instead of creating custom jargon. This makes grammars easier to audit against documentation and helps reviewers understand intent without cross-referencing syntax guides constantly.

Abbreviations only acceptable when universally clear in context (like `_RE` for "regular expression", which is established convention). But for custom names created during refresh or cleanup work—always prefer explicitness over brevity. The extra characters cost nothing; clarity pays dividends across dozens of future edits.

**Rationale**: Constant names appear multiple times throughout grammars—in declarations, references, documentation comments. Shortening saves negligible typing effort but makes every occurrence harder to parse mentally. Modern tooling auto-completes long names anyway, so verbosity isn't actually burdensome in practice.

Apply this retroactively: when you touch an existing grammar with abbreviated constant names (during step #2 lift), expand them to full spelling if they're ambiguous at all. Only leave abbreviation as-is if meaning is immediately obvious from language spec or codebase context (e.g., HTML_TAGS vs tag identifiers within markup contexts).

### Naming Rule: Prefer English Readability Over Abbreviations

Beyond avoiding cryptic abbreviations like `DECLS`, prefer **grammatically correct English phrases** that read naturally rather than noun-heavy compound shorthand. This makes constant names feel like readable text instead of technical jargon requiring parsing.

Examples:
- ❌ Wrong: `STRING_QUOTE` (sounds like "string quote" which could mean string containing quotes OR quoted string)  
- ✅ Right: `STRING_QUOTED` (clearly describes what it IS—a string that's been quoted)
- ❌ Wrong: `CLASS_DECL` (abbreviation + unnatural phrasing)  
- ✅ Right: `CLASS_DECLARATION` (complete word, natural reading order)
- ❌ Wrong: `NUMBER_HEX` (noun-first construction feels awkward)  
- ✅ Right: `HEX_NUMBER` (adjective-noun order reads more naturally in English)

This principle applies especially to modes where scope names already follow descriptive patterns—match their linguistic style rather than inventing different conventions for similar concepts. The goal isn't just clarity through expansion; it's clarity through **natural language fluency**. Future maintainers should be able to scan these constants and understand them instantly without translating technical notation into sentences first.

### 4. Convert Deprecated Features
Now that naming is fixed, migrate remaining deprecations:
- `className` → `scope`/`beginScope` (object sugar compiles automatically)
- Legacy keyword formats → direct arrays
- **String-based patterns → regex literals**: When you encounter string patterns like `'\\s+:'` or `'(is|$)'`, convert them to regex literals `/\s+:/` or `/(is|$)/` whenever easily possible. This improves readability (regex syntax visible at glance without escape-string parsing overhead), enables better tooling support for pattern validation/editing, and aligns with modern JavaScript conventions where regex literals are preferred over constructor-style patterns. Exceptions remain valid when building dynamic patterns via concatenation (`regex.concat(...)`)—but static literal strings should always become `/.../`. Retroactive application during refresh: if touching existing code with string-based begin/end/match fields and the pattern is simple enough to convert cleanly, do so as part of cleanup work.
- **Prefer lookahead boundaries over `returnEnd` / `excludeEnd`**: When a mode's
  `end` must stop *before* a delimiter without consuming it, write the `end`
  as a lookahead — `end: /(?=DELIMITER|$)/` — instead of matching the
  delimiter and flagging it back with `returnEnd: true` / `excludeEnd: true`.
  Lookahead states the boundary directly; the exclusion flags make intent
  harder to read and are a last resort. When you touch a mode that uses
  `returnEnd`/`excludeEnd` purely to leave a boundary character for the next
  mode, convert it to a lookahead `end` and prove the fixture still passes
  byte-for-byte. (See Mode Declaration Best Practices for the before/after.)
- **Strip legacy relevance weights in keyword lists.** A token like
  `jms-queue|20` or `d|0` encodes v11 relevance scoring (`word|N`).
  v12 removed relevance entirely and `compileKeywords` silently discards
  the `|N` part, so the weight is dead code in source. Whenever you touch
  a keyword list, strip every `|N` suffix and keep the bare word. Never
  reintroduce weights in new or rewritten keyword lists.
- **No trailing commas; double quotes.** Do not write a trailing comma
  after the last entry of an array or object literal, and use double
  quotes for string literals. Both are enforced as warnings in the grammar
  eslint block (`comma-dangle: never`, `quotes: double`); apply on touch
  when rewriting a grammar file, including normalizing pre-existing
  single-quoted literals.
- Any other AGENTS.md violations found during audit

### 5. Ruthless Simplification Pass
Understand the history of each mode:
- If it was created solely for relevance scoring/auto-detection → DELETE IT NOW (v12 ignores these entirely)
- If historical reason involves actual syntax distinction → keep but document why in comment above it
- **Check for `keywords`/`beginKeywords` overlap**: When both properties exist and `beginKeywords` already provides identical scope assignment, remove extraneous `keywords` property unless explicitly needed (extending beyond base set, complex features). Per docs/mode-reference.rst, `beginKeywords` handles simple keyword lists automatically—additional keywords only required when needing more than what's provided there. Example from ActionScript IMPORT_INCLUDE where `keywords: { keyword: "import include" }` was removed as redundant since `beginKeywords` alone produces same hljs-keyword spans.
- When unclear, check git blame/log for original intent; make informed decision rather than preserving by default

Ask: **"Would removing this change output?"** If no, delete regardless of age—but first understand whether removal breaks functionality before assuming simplicity equals better code.

### 6. Fixtures & Validation
After code changes, ensure test coverage:
- Create/update fixture pair files in `test/markup/<lang>/default.txt` + `.expect.txt`
- Cover major syntax categories plus edge cases identified during audit
- **Fill every gap you find.** A mode with zero fixture coverage (e.g. a block mode no sample exercises) is not "verified by inspection"—author a real pair that exercises it. If you cannot yet confirm a valid input shape, mark it `.skip` (see harness below) and say so; do NOT leave it silently uncovered.
- Run filtered build/test cycle: `node tools/build_esm.js --no-minify <lang>` then `ONLY_LANGUAGES=<lang> npm run test-markup`
- **Per-grammar iteration stays filtered.** Do not run a bare `npm run build`
  or `npm test` after every grammar commit — the full build and the
  1,900-line mocha output flood the session. Iterate with the filtered
  build/test above (pipe the markup run through `grep -E 'passing|failing'`
  or `tail` for the summary), and run the full `npm run build` + `npm test`
  exactly once at the end of the batch, also piped to a summary. The
  standalone `tools/buildSizeReport.js` is unused — never run it per commit.
- Full suite sanity check: `npm test`

Only proceed once tests pass cleanly. Then lint gate: `npm run lint-languages` ensures syntax floor compliance.

**Final verification step**: Before reporting completion, dispatch a cheap-model subagent review (or similar) against the modified grammar file(s). The reviewer should:
1. Run grep-based checks for `_MODE`, `className`, `illegal`, and relevance weights on changed files only
2. Verify no `_MODE` suffixes remain in touched code  
3. Confirm keyword weights stripped if present originally
4. Check exclusion flags have documentation comments per skill requirement
5. Validate test results match expected output patterns

This catches missed rules before owner sees incomplete work—don't throw the ball back until you've thrown it to yourself first with automated audit + model review. Document findings in the project's memory store with commit SHA and what was verified clean vs any remaining issues requiring manual attention.

Each step builds on previous ones—you can't skip straight to #5 if modes are still inline (#2), or rename symbols mid-stream (#3) before extraction finishes. Sequential discipline keeps diffs reviewable and mental overhead manageable.

---

## What to Avoid

### Deprecated Features
- Do not add new `relevance` fields (removed in v12)
- Do not use legacy keyword weights inside strings (`keyword|N`)
- Never install deprecated APIs or compatibility shims

### Over-Engineering
- Building full parser engines—we much prefer simple pattern matching if it gets the job done
- Using `returnEnd`/`starts` excessively—these add complexity and should be considered last resort. **Default to a lookahead `end` (`end: /(?=BOUNDARY|$)/`) whenever a mode must stop before a boundary character instead of consuming it**; only reach for `returnEnd`/`excludeEnd` when a lookahead genuinely cannot express the boundary, and document why with an inline comment.
- **Using `excludeEnd: true` without explanation**: If you must use `excludeEnd`, ALWAYS add an inline comment explaining WHY the simpler end pattern doesn't work. Document what breaks (semicolons? newlines? nested objects?) so future maintainers understand this isn't just arbitrary verbosity. The regex engine can't always stop cleanly at natural boundaries—when exclusion is genuinely needed, document why rather than leaving cryptic flags unexplained.
- Using `on:begin` callbacks when look-behind suffices (prefer pure regex per AGENTS.md guidance)
- String concatenation inside grammars (`"\\d+" + "|[a-z]+"`)—use template literals `${'['}...${']'}` instead

### Ruthless Simplification
**Don't create modes just because they existed in old codebases or for historical reasons.** If a mode produces the same highlighting as a more general one, remove it. Modern highlight.js doesn't care about relevance scoring or auto-detection heuristics like v11 did—so patterns broken out specifically for those purposes are now pure overhead.

Ask yourself: **"What was this mode originally created for? Does that reason still apply?"** 
- If the answer is "relevance scoring/auto-detection"—delete immediately (v12 ignores these entirely)
- If the answer involves real syntax distinctions—keep or adapt accordingly  
- If unclear—check git blame/history and make an informed decision rather than preserving things by default

Example from accesslog: The `USER_AGENT` mode was only needed once for relevance scoring. Since v12 ignores relevance entirely, quoted strings starting with "Mozilla/" get identical treatment under the catch-all `QUOTED_STRING` mode anyway. So USER_AGENT is redundant cruft we can ruthlessly eliminate—but we understood its history first before deciding.

### Mode Declaration Best Practices
- **Scope obvious operators and punctuation**: If a rule highlights a token
  that is clearly an operator or punctuation (`:-`, `=`, `=>`, `;`, `,`,
  `(`, `)`, brackets, etc.) and it currently has no scope, give it the
  appropriate scope (`operator` or `punctuation`) rather than leaving it
  plain. Unscoped operator/punctuation rules are a refresh defect, not a
  style choice.
- **Use `match` over `begin` for single-token patterns**: If a mode has only a beginning with no corresponding `end`, use `{ match: /pattern/, scope: "..." }` instead of `{ begin: /pattern/, scope: "..." }`. The latter creates unnecessary state tracking for what is essentially a one-shot match. This reduces cognitive overhead and aligns with how highlight.js optimizes simple pattern matching.

```javascript
// ❌ Avoid: begin without end (creates unnecessary state)
{ begin: /\w+/, scope: "keyword" }

// ✅ Prefer: match-only mode (cleaner intent)  
{ match: /\w+/, scope: "keyword" }
```

- **Prefer lookahead `end` over `returnEnd` / `excludeEnd`**: When a mode
  should stop *before* a boundary character (a command char, a delimiter, a
  newline) so the next mode can claim it, express that boundary as a
  lookahead `end` — do not match the boundary and then give it back with
  `returnEnd: true` or `excludeEnd: true`. The lookahead is the pure-regex
  form of the rule; the exclusion flags are a last resort for cases where a
  lookahead genuinely cannot express the boundary, and then they need an
  inline comment explaining why.

```javascript
// ❌ Avoid: consumes the terminator, then returns it with a flag
const COMMENT = hljs.COMMENT(
  /[^\[\]\.,\+\-<> \n]/,
  /[\[\]\.,\+\-<> \n]/,
  { returnEnd: true }
);

// ✅ Prefer: end only looks at the boundary; nothing is consumed
const COMMENT = hljs.COMMENT(
  /[^\[\]\.,\+\-<> \n]/,
  /(?=[\[\]\.,\+\-<> \n]|$)/
);
```

- **Multi-match `match` arrays pair with `scope: [array]`**: When a mode uses
  an array `match: [ ... ]` to capture several pieces with different scopes,
  write the scoping as a positional `scope` array indexed by piece number
  (1-based, `null` for pieces that stay unscoped) — not `beginScope` and not
  a numeric-keyed object. The compiler's `scopeSugar` remaps `scope` into
  `beginScope` for array `match`es. Note: the array's first element is
  never read (slot 0 is dead), so piece k's scope lives at literal index
  k — write `[null, null, "string"]`, never `[null, "string", ...]`.

```javascript
// ❌ Avoid: beginScope object for a match array
{ match: [/\(/, /.*?/, /\)$/], beginScope: { 2: "string" } }

// ✅ Prefer: scope array, indexed by piece number
{ match: [/\(/, /.*?/, /\)$/], scope: [null, null, "string"] }
```

- **Multi-match `match` arrays pair with numeric-keyed `beginScope`**: When a
  mode uses an array `match: [ ... ]` to capture several pieces with different
  scopes, write the scoping as a numeric-keyed `beginScope` object keyed by
  piece number (1-based) — e.g. `beginScope: { 1: "attr" }`. A numeric-keyed
  `scope` object is equally valid for match-only modes. Never use a
  positional `scope` array: slot 0 is dead, so piece k lives at literal index
  k and the leading `null` entries invite off-by-one mistakes.

```javascript
// ❌ Avoid: positional scope array (piece k lives at literal index k)
{ match: [/\(/, /.*?/, /\)$/], scope: [null, null, "string"] }

// ✅ Prefer: numeric-keyed beginScope, one entry per scoped piece
{ match: [/\(/, /.*?/, /\)$/], beginScope: { 2: "string" } }
```

- **Multi-Match Recognition Checklist**: When you see ANY of these patterns during grammar audit, they're candidates for multi-match simplification:

  | Pattern Type | Example From Codebase | Simplifies To |
  |--------------|----------------------|---------------|
  | `beginKeywords` + nested contains | AngelScript INTERFACE_NAMESPACE_DECLARATION | Match array with indexed scopes |
  | `begin` + `excludeBegin` + `end` | Ada TYPE_DECLARATION | Match array with indexed scopes |
  | `beginKeywords` + inheritance handling | AngelScript CLASS_DECLARATION | Match array + contained sub-mode |
  | Any keyword followed by identifier/name needing distinct scope | Function/procedure declarations, type aliases, enum members | Same—multi-match handles all cases uniformly |

  **Recognition rule**: If a construct matches "some_keyword, optional_whitespace, some_identifier_or_name" where each piece needs different highlighting, it's almost certainly simpler written as multi-match regardless of whether original used `begin`, `beginKeywords`, exclusion flags, or complex nesting. Check EVERY declaration-like structure in your target grammar—not just obvious cases like TYPE_DECLARATION but also CLASS_DECLARATION, INTERFACE_DECLARATION, NAMESPACE_DECLARATION, FUNCTION_HEADER, ENUM_MEMBER, etc.

- **Prefer multi-match over `begin`/`excludeBegin`/`end` when capturing different scopes per piece**: When you have a pattern like "keyword, then whitespace, then identifier" where each part needs distinct highlighting, replace begin/end combos + exclusion flags with array-based multi-match syntax per AGENTS.md "Prefer multi-match for keyword + following token". This eliminates verbose exclusion logic while making intent obvious from single declaration. Example from Ada TYPE_DECLARATION showing before→after simplification where three separate scope requirements were captured cleanly via indexed pieces rather than complex boundary management. Retroactive application during refresh: look for any grammar using begin/end solely to grab content between two different scope regions—these are almost always simpler written as match arrays with object sugar (`scope: { 1: "…", 3: "…" }`).

```javascript
// ❌ Complex: begins with exclusion dance just to capture middle region
const BEFORE = {
  scope: "type",
  begin: /\b(sub)?type\s+/,   // captures "subtype"/"type" keyword but excludes it...
  end: /\s+/,                 // stops at whitespace after name
  keywords: 'type',           // re-highlights as keyword? confusing!
  excludeBegin: true          // wait—we're excluding what we matched?? why?!
};

// ✅ Simple: direct multi-match scoping each piece independently
const AFTER = {
  match: [/\b(sub)?type\b/, /\s+/, /[A-Za-z_]\w*/],
  scope: {
    1: "keyword",     // "type" or "subtype" stays highlighted as hljs-keyword
    3: "type"         // actual type name gets hljs-type scope
  }
};
// No exclude flags needed—each piece scoped exactly once, nowhere else!
```

This pattern applies across ALL grammars whenever encountering begin+excludeBegin/end with differing scope requirements on boundaries versus interior content. Check for this in every grammar refresh audit step #2 lift phase.

### Regex Anti-Patterns
- Duplicate rules across lowercase/upcase sigils—factor into shared helper modes
- Global mutable state within closures that break isolation between invocations
- Unbounded quantifiers on critical paths (`.*?` followed by more `.*?`) causing quadratic blowup
- ASCII-only boundaries (\b) mixed with Unicode identifiers without proper lookahead guards
- **Using `new RegExp(...)` constructor**: We almost never want to use RegExp constructors. Prefer template literals and hljs.regex helpers directly—they're more readable, maintainable, and align with repo AGENTS.md Building-patterns section which prefers template strings or hljs.regex.concat(...) over RegExp construction. Only use RegExp when dynamic pattern building is truly necessary (rare in grammar work).

```javascript
// ❌ Avoid: RegExp constructor adds unnecessary complexity
const DECIMAL = new RegExp(`${FLOAT_PATTERN.source}(?:${EXPONENT_PATTERN.source})?`);

// ✅ Prefer: template literals with hljs.regex helpers directly  
const DECIMAL = regex.concat(FLOAT_PATTERN, '(?:', EXPONENT_PATTERN, ')?');
// OR pure template string if patterns are simple enough:
const DECIMAL = `${FLOAT_PATTERN.source}(?:${EXPONENT_PATTERN.source})?`;
```

**Owner ruling (Dec 30, 2026):** Repo policy governs—AGENTS.md Building-patterns section takes precedence over any external "kill rule" references. Rework recent commits (ADA d13a600a, AngelScript NUMBER rework) toward plain string/template patterns rather than RegExp constructors where possible. This also erases stray 'g' flag objections mentioned in reviews.

This applies retroactively during refresh work—any time you see RegExp constructor usage for static pattern composition, convert to template literals or hljs.regex helper calls.

### Legacy Features to Avoid
- **`illegal` rules**: These are legacy from auto-detection days (pre-v12). In v12+, illegal matches are always ignored (never thrown), so they're purely decorative. Remove them whenever possible unless there's a specific reason to keep defensive documentation. They add cognitive load without functional benefit in modern Highlight.js.

## Good Grammar Patterns

### Keywords Style
```javascript
keywords: {
  $pattern: /[a-z]+/,
  keyword: [
    // scripting commands
    'block',
    'break',
    'cmake_minimum_required',
    // project commands  
    'add_compile_definitions',
    'add_custom_command',
    // core keywords
    'true',
    'false',
    'and',
    'or',
    'not',
    'exists',
    'defined'
  ]
}
```

Note: Sort alphabetically for easier diffing/maintenance. Include both lowercase AND uppercase form when case-insensitive matching matters (e.g., JS keywords vs HTML tag names).

**Avoid double nesting when `keyword` is the only key.** `compileKeywords`
accepts a bare array and defaults it to the `keyword` scope
(`src/lib/compile_keywords.js`), so a single-key object adds nothing:

```javascript
// ❌ Avoid: redundant nesting — the array alone compiles to scope "keyword"
keywords: { keyword: [ 'and', 'or', 'not' ] }

// ✅ Prefer: bare array (or bare KEYWORDS constant)
keywords: [ 'and', 'or', 'not' ]
```

Keep the object form only when there are two or more keys (`$pattern`,
`literal`, `built_in`, `type`, …). Apply on touch: any grammar whose
`keywords:` object has `keyword` as its sole key gets collapsed.

### Mode Structure
```javascript
const IDENT_RE = /[\p{L}_][\p{L}\p{Nd}_]*/u;
const STRING = {
  scope: 'string',
  begin: '"',
  end: '"'
  // No illegal rule needed—v12 ignores them anyway
};

export default function(hljs) {
  return {
    name: 'Go',
    aliases: ['golang'],
    case_insensitive: false,
    unicodeRegex: true,
    keywords: KEYWORDS,
    contains: [
      COMMENT,
      STRING,
      FUNCTION,
      METHOD_CALL,
      NUMBER,
      KEYWORD_BUILTINS
    ]
  };
}
```

Define all reusable components as constants at module level. The exported function returns only the structure—no inline definitions cluttering the return block.

### Naming: Drop `_MODE` Suffixes

Mode constants get plain noun names. The type of thing they are comes from context (`contains`, `hljs.modes.*`), not from a suffix tacked onto every identifier.

```javascript
// avoid: suffix is noise, and repeats on every reference
const STRING_MODE = { ... };
const TITLE_MODE = { ... };
const REQUEST_LINE_MODE = { ... };

// prefer: short, reads like the construct itself
const STRING = { ... };
const TITLE = { ... };
const REQUEST_LINE = { ... };
```

Rules:

- Local grammar constants: no `_MODE` suffix (`AS3_REST_ARG`, not `AS3_REST_ARG_MODE`). Regex fragments keep their own `_RE` suffix since they aren't modes.
- Built-in references: use the new `hljs.modes.*` namespace, which already has suffix-free entries (`hljs.modes.TITLE`, `hljs.modes.NUMBER`). Legacy `hljs.TITLE_MODE` etc. still resolve but are deprecated for new code.
- When touching a file that still uses `_MODE` names, rename the declarations there—don't leave mixed styles inside one grammar.

### Prefer Destructuring Over concat()
Instead of building arrays manually:
```javascript
// Bad
const items = [];
items.push(A);
items.push(B);
items.push(C);

// Good
const items = [...A, ...B, ...C];
```

Use spread syntax wherever possible—it’s clearer, faster, and matches modern JavaScript conventions.

## Testing Requirements

Every grammar update must include:

1. **New fixture pair** covering the change (valid + invalid shapes)
2. **Boundary condition test** (empty input, max-length input, deeply nested)
3. **Regression check**—run full suite against existing fixtures to ensure no breaking changes
4. **Timing probe** for pathological inputs (especially under `/u` flag with extended character classes)

If you touch keywords, verify identity preservation before/after conversion (same set, same order).

For concrete mechanics on running, generating, and comparing markup fixtures (the harness flow, `.expect.txt` golden-output semantics, build coupling, the `.skip` convention), read **`LEARNINGS.md`** in this skill directory. It is the accumulated how-to; don't rederive it from source each time.

## Performance Guidelines

- Check scslre super-linear backtracking detection after adding new modes
- Test against 10k–50k char adversarial inputs (nested structures, repeated delimiters)
- Measure time impact of switching from `\b` to explicit Unicode-aware bounds
- Profile browser bundle size delta if adding external dependencies (rare!)

Prefer linear-time algorithms over exponential ones even if they require slightly more code upfront.

## Scope Validation Rule

**All scopes must be documented in `docs/scope-reference.rst`.** Custom invented names like `"rest_arg"`, `"custom-type"`, etc. are violations—do not create them.

Allowed patterns:
- Built-in top-level scopes (`keyword`, `number`, `string`, `title.*`, `params`, `meta.*`, etc.)
- Dot-separated sub-scopes of those (e.g., `variable.language`, `title.class.inherited`)

When you see an undocumented scope name during refresh:
1. Check if there's a documented equivalent that fits semantically
2. If none exists, choose the closest reasonable built-in or leave unscoped until discussion
3. Never keep custom names just because "it was already there"—they're bugs per policy

Example correction from ActionScript:
```javascript
// ❌ Wrong: rest_arg is NOT in scope-reference.rst
scope: "rest_arg"

// ✅ Right: use existing params scope for function parameter blocks
scope: "params"
```

## Notes Cache Location

Maintain understanding notes in `.brain/grammars/<language>.md` capturing:
- Current implementation approach and rationale
- Known limitations and workarounds applied
- Recent fixes with commit SHAs
- Open questions deferred to future cleanup

Keep these updated alongside any grammar edits so context persists across sessions.

## Learnings Log (grow the process)

Alongside per-language notes, this skill keeps a running **`LEARNINGS.md`** in its own
directory for durable facts about *doing* the work: harness quirks, tooling gotchas,
verification traps, anything that cost a rederive.

- **Read `LEARNINGS.md` before starting** any grammar—it carries the accumulated
  how-to so you don't rediscover it.
- **Append to it whenever you learn something useful** and lasting about this process,
  in the same turn you discover it. One dated `## <title>` entry per learning, concrete
  (commands, paths, exact failure modes). Never delete; supersede with a newer dated note
  if one turns out wrong, so the history of how we learned survives.
- Split of concerns: `SKILL.md` = the stable standard/criteria; `LEARNINGS.md` = the
  growing experience; `.brain/grammars/<lang>.md` = per-grammar state. Keep them separate
  so the standard doesn't bloat and lessons aren't lost.

---

*Source of truth: This skill applies whenever working with highlight.js grammars. Cross-reference AGENTS.md for additional API preferences and testing procedures.*
