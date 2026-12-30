
import { hljs } from "../../build/esm/all.js";
hljs.debugMode(); // tests run in debug mode so errors are raised

// Regression guards for the quadratic backtracking cases fixed for #4529.
// Each payload scales quadratically (seconds at 40-64 KB) without the fix and
// runs in milliseconds once anchored/bounded.
export default function() {
  const CASES = [
    {
      language: 'bash',
      label: 'long identifier run',
      attack: 'a'.repeat(40 * 1024)
    },
    {
      language: 'csharp',
      label: 'raw string + long identifier run',
      attack: '"""' + '\\\\'.repeat(30) + '"' + 'a'.repeat(40 * 1024) + '"' + '\\\\'.repeat(29)
    },
    {
      language: 'csharp',
      label: 'repeated type tokens without parens',
      attack: 'a '.repeat(20 * 1024)
    },
    {
      language: 'dart',
      label: 'long uppercase run',
      attack: 'A'.repeat(40 * 1024)
    },
    {
      language: 'fsharp',
      label: 'long whitespace run',
      attack: ' '.repeat(40 * 1024)
    },
    {
      language: 'perl',
      label: 'colon + long identifier run',
      attack: ':' + 'a'.repeat(40 * 1024)
    },
    {
      language: 'r',
      label: 'roxygen @param escaped backticks',
      attack: "#' @param " + '`\\'.repeat(16 * 1024)
    },
    {
      language: 'rust',
      label: 'repeated unclosed raw string openers',
      attack: 'r#"'.repeat(20 * 1024)
    },
    {
      language: 'scilab',
      label: 'long identifier run',
      attack: 'a'.repeat(40 * 1024)
    },
    {
      language: 'zephir',
      label: 'repeated :: operators',
      attack: '::'.repeat(20 * 1024)
    },
    {
      language: 'python',
      label: 'zero run defeating integer lookahead',
      attack: '0'.repeat(40 * 1024) + 'z'
    },
    {
      language: 'ruby',
      label: 'open heredoc with runaway blank lines',
      attack: "<<~'A'\n" + '\n'.repeat(40 * 1024)
    },
    {
      language: 'sas',
      label: 'datalines without terminator',
      attack: 'datalines;\n' + (' \n').repeat(32 * 1024)
    },
    {
      language: 'sas',
      label: 'blank-line runs (keyword-rule indent scan)',
      attack: (' \n').repeat(40 * 1024)
    }
  ];

  const BUDGET_MS = 1000;

  CASES.forEach(({ language, label, attack }) => {
    it(`should highlight ${language} (${label}) in linear time`, function() {
      this.timeout(30000);

      const start = process.hrtime.bigint();
      hljs.highlight(attack, {
        language,
      });
      const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

      elapsed.should.be.below(BUDGET_MS,
        `highlighting ${attack.length} bytes of ${language} (${label}) `
        + `took ${elapsed.toFixed(0)}ms (budget ${BUDGET_MS}ms)`);
    });
  });
}
