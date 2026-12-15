'use strict';

const hljs = require('../../build');
hljs.debugMode(); // tests run in debug mode so errors are raised

describe("Oxygene raw string backtracking", function() {
  // A long run of '#' without a quote must not make the raw-string opener
  // retry its '#' quantifier from every position.
  const attack = '#'.repeat(128 * 1024);
  const BUDGET_MS = 1000;

  it("should highlight a long hash run in linear time", function() {
    this.timeout(30000);

    const start = process.hrtime.bigint();
    hljs.highlight(attack, {
      language: 'oxygene',
      ignoreIllegals: true
    });
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

    elapsed.should.be.below(BUDGET_MS,
      `highlighting ${attack.length} hashes took ${elapsed.toFixed(0)}ms `
      + `(budget ${BUDGET_MS}ms) - the raw-string opener likely scans the run repeatedly`);
  });
});
