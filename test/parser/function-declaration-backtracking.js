'use strict';

const hljs = require('../../build');
hljs.debugMode(); // tests run in debug mode so errors are raised

// While the run of type tokens in `FUNCTION_DECLARATION` was unbounded, a long
// line of plain words took quadratic time to highlight: the engine retried the
// function name at every token boundary of the run, at every start offset.
// 32 KB of it took ~19s.  See #4362.
describe("function declaration backtracking", function() {
  const LANGUAGES = [
    'c',
    'cpp',
    'arduino' // inherits from cpp
  ];

  // 32 KB of words that never form a function declaration.  The budget is
  // loose so a slow machine can't make this flaky; the bug overshot it by 18x.
  const attack = 'a '.repeat(16 * 1024);
  const BUDGET_MS = 1000;

  LANGUAGES.forEach((language) => {
    it(`should highlight ${language} in linear time`, function() {
      this.timeout(30000);

      const start = process.hrtime.bigint();
      hljs.highlight(attack, {
        language,
        ignoreIllegals: true
      });
      const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

      elapsed.should.be.below(BUDGET_MS,
        `highlighting ${attack.length} bytes took ${elapsed.toFixed(0)}ms `
        + `(budget ${BUDGET_MS}ms) - the type token run is likely unbounded again`);
    });
  });

  // Bounding the type-token run (#4362) only covers words separated by
  // whitespace.  Unanchored begins in `FUNCTION_DECLARATION`, the
  // `IDENT_RE + '::'` rule, and `FUNCTION_TITLE` (whose optional namespace
  // prefix sat before `\b`) still retried at every character of a long word
  // run - quadratic in document length.  Anchoring all three with a leading
  // `\b` keeps highlighting linear.
  describe("bare identifier run", function() {
    const vectors = [
      { name: "bare identifier", input: 'a'.repeat(40 * 1024) },
      { name: "after function declaration", input: 'int foo() ' + 'a'.repeat(40 * 1024) + ';' },
      { name: "inside function declaration", input: 'int ' + 'a'.repeat(40 * 1024) + ' foo();' }
    ];
    const BUDGET_MS = 1000;

    LANGUAGES.forEach((language) => {
      vectors.forEach(({ name, input }) => {
        it(`should highlight ${language} (${name}) in linear time`, function() {
          this.timeout(30000);

          const start = process.hrtime.bigint();
          hljs.highlight(input, {
            language,
            ignoreIllegals: true
          });
          const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

          elapsed.should.be.below(BUDGET_MS,
            `highlighting ${input.length} bytes took ${elapsed.toFixed(0)}ms `
            + `(budget ${BUDGET_MS}ms) - an identifier-matching begin is likely unanchored again`);
        });
      });
    });
  });

  it("should still find the function title after many type tokens", function() {
    const declaration = 'static const volatile unsigned long long int * const * restrict fn(void);';

    const result = hljs.highlight(declaration, { language: 'c' });
    result.value.should.containEql('<span class="hljs-title function_">fn</span>');
  });

  it("should still highlight a namespaced function declaration", function() {
    const result = hljs.highlight('int ns::fn();', { language: 'cpp' });
    result.value.should.containEql('<span class="hljs-title">ns::fn</span>');
  });

  it("should still highlight a built-in namespace prefix", function() {
    const result = hljs.highlight('__int64::max()', { language: 'cpp' });
    result.value.should.containEql('<span class="hljs-built_in">__int64</span>');
  });
});
