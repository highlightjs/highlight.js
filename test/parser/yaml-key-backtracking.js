'use strict';

const hljs = require('../../build');
hljs.debugMode(); // tests run in debug mode so errors are raised

// While the run of key characters in the YAML `KEY` rule was unbounded, a long
// line with no key took quadratic time to highlight: the engine retried the
// key at every word and scanned to the end of the line each time.  192 KB of
// it took ~4s.  See #4582.
describe("yaml key backtracking", function() {
  // 192 KB of words on one line, with no `:` to end a key.  The budget is
  // loose so a slow machine can't make this flaky.
  const attack = 'ab '.repeat(64 * 1024);
  const BUDGET_MS = 1000;

  it("should highlight a long line in linear time", function() {
    this.timeout(30000);

    const start = process.hrtime.bigint();
    hljs.highlight(attack, { language: 'yaml' });
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

    elapsed.should.be.below(BUDGET_MS,
      `highlighting ${attack.length} bytes took ${elapsed.toFixed(0)}ms `
      + `(budget ${BUDGET_MS}ms) - the key run is likely unbounded again`);
  });

  // YAML allows an implicit key of at most 1024 characters.
  it("should still highlight a key of the longest length YAML allows", function() {
    const key = 'k'.repeat(1024);

    const result = hljs.highlight(`${key}: value`, { language: 'yaml' });
    result.value.should.containEql(`<span class="hljs-attr">${key}:</span>`);
  });

  it("should not highlight a key longer than YAML allows", function() {
    const key = 'k'.repeat(1025);

    const result = hljs.highlight(`${key}: value`, { language: 'yaml' });
    result.value.should.not.containEql('hljs-attr');
  });

  // Review request on #4585 (joshgoebel): an over-1024-character implicit key
  // containing spaces.  The bounded KEY run can start mid-scalar, so without
  // the suffix guard the trailing slice of the run gets a misleading attr
  // scope while the earlier words stay plain strings.
  it("should not scope the suffix of an over-limit run containing spaces", function() {
    const run = 'word '.repeat(300) + 'tail'; // 1504 key characters

    const result = hljs.highlight(`${run}: value`, { language: 'yaml' });
    result.value.should.not.containEql('hljs-attr');
  });

  // The other side of the boundary: a multi-word key within the limit is
  // still a key.
  it("should still highlight a multi-word key within the limit", function() {
    const key = 'word '.repeat(170) + 'tail'; // 854 key characters

    const result = hljs.highlight(`${key}: value`, { language: 'yaml' });
    result.value.should.containEql(`<span class="hljs-attr">${key}:</span>`);
  });

  // The exact boundary with spaces in the run: 1024 key characters is still
  // a key, one more is not.  These pin the guard's arithmetic (T = 1025 -
  // keyChars) on both sides; the single-character cases above cannot, since
  // STRING's \S+ consumes an unbroken run before the guard ever sees it.
  it("should scope a multi-word key of exactly 1024 characters", function() {
    const key = 'word '.repeat(200) + 'x'.repeat(24); // 1024 key characters

    const result = hljs.highlight(`${key}: v`, { language: 'yaml' });
    result.value.should.containEql(`<span class="hljs-attr">${key}:</span>`);
  });

  it("should not scope a multi-word key of 1025 characters", function() {
    const key = 'word '.repeat(200) + 'x'.repeat(25); // 1025 key characters

    const result = hljs.highlight(`${key}: v`, { language: 'yaml' });
    result.value.should.not.containEql('hljs-attr');
  });

  // The guard's own worst shape: long walls of key characters ending in
  // colons, which exercise the bounded window probe at every candidate.
  it("should highlight walls of key characters ending in colons in linear time", function() {
    this.timeout(30000);

    const attack = ('word '.repeat(200) + ': ').repeat(192); // ~192 KB
    const start = process.hrtime.bigint();
    hljs.highlight(attack, { language: 'yaml' });
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

    elapsed.should.be.below(BUDGET_MS,
      `highlighting ${attack.length} bytes took ${elapsed.toFixed(0)}ms `
      + `(budget ${BUDGET_MS}ms) - the key suffix guard is likely quadratic`);
  });
});
