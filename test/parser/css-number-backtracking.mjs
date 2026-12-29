'use strict';

import { hljs } from "../../build/esm/all.js";
hljs.debugMode(); // tests run in debug mode so errors are raised

// A number may start with a dot, unless a name goes on after the digits. If a
// long run of digits or dots is refused as a number and nothing else takes it,
// the other rules are retried at every character and the time turns quadratic.
export default function() {
  const SIZE = 64 * 1024;
  const BUDGET_MS = 1000; // loose, so a slow machine can't make this flaky
  const attacks = {
    'dots between digits': '1' + '.'.repeat(SIZE) + '0',
    'a name after many digits': '.' + '5'.repeat(SIZE) + 'x',
    'many leading-dot numbers': '.5'.repeat(SIZE / 2)
  };

  for (const language of ['css', 'scss', 'less', 'stylus']) {
    for (const [name, attack] of Object.entries(attacks)) {
      it(`should highlight ${name} in linear time (${language})`, function() {
        this.timeout(30000);

        const start = process.hrtime.bigint();
        hljs.highlight(`a { width: ${attack}; }`, { language });
        const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

        elapsed.should.be.below(BUDGET_MS,
          `highlighting ${attack.length} bytes took ${elapsed.toFixed(0)}ms (budget ${BUDGET_MS}ms)`);
      });
    }
  }
}
