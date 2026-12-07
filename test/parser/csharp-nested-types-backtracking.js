'use strict';

const hljs = require('../../build');
hljs.debugMode(); // tests run in debug mode so errors are raised

// The return type in front of a C# method name may nest type arguments and
// tuples (`Task<IEnumerable<T>>`, `ValueTask<(int, string)>`).  Nesting is
// followed to a fixed depth only, and the run of words in front of the name is
// capped, so unclosed, deeply nested or very long input must not blow up.
// See #4603.
describe("csharp nested return types backtracking", function() {
  // The budget is loose so a slow machine can't make this flaky.
  const BUDGET_MS = 1000;

  const attacks = {
    'unclosed type arguments': 'a<'.repeat(64 * 1024),
    'a long nested run with no end': 'public Task<' + 'List<'.repeat(20000) + ' Run<T>() { }',
    'unclosed tuples in type arguments': 'Task<(int, '.repeat(32 * 1024),
    'a long run of words': 'a '.repeat(16 * 1024),
    'a long run of generic types': 'a<b> '.repeat(8 * 1024),
    'a long run of nested generic types': 'a<b<c>> '.repeat(8 * 1024),
    'a long run of tuples': '(a, b) '.repeat(8 * 1024)
  };

  Object.keys(attacks).forEach((name) => {
    it(`should highlight ${name} in linear time`, function() {
      this.timeout(30000);

      const start = process.hrtime.bigint();
      hljs.highlight(attacks[name], {
        language: 'csharp',
        ignoreIllegals: true
      });
      const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

      elapsed.should.be.below(BUDGET_MS,
        `highlighting ${attacks[name].length} bytes took ${elapsed.toFixed(0)}ms `
        + `(budget ${BUDGET_MS}ms) - the return type scan is likely unbounded`);
    });
  });
});
