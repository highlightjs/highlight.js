'use strict';

const hljs = require('../../build');
hljs.debugMode(); // raise errors instead of silently swallowing them

describe('yaml anchor lookback', function() {
  // Every alias in a flow mapping starts after a YAML indicator. The current
  // guard must inspect only a bounded amount of the preceding line per alias.
  const pairs = Array.from({ length: 64 * 1024 }, (_, i) =>
    `k${i}: ${i === 0 ? '&a value' : '*a'}`
  );
  const attack = `{${pairs.join(', ')}}`;
  const BUDGET_MS = 1000;

  it('should keep anchor checks bounded on a long flow mapping', function() {
    this.timeout(30000);

    const start = process.hrtime.bigint();
    hljs.highlight(attack, { language: 'yaml' });
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

    elapsed.should.be.below(BUDGET_MS,
      `highlighting ${attack.length} bytes took ${elapsed.toFixed(0)}ms `
      + `(budget ${BUDGET_MS}ms) - the anchor lookback may be unbounded`);
  });
});
