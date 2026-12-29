'use strict';

// Minified-artifact smoke test (regression guard).
//
// The v12 build minifies every module with terser. A minification bug can
// break the .min.js files at import time while the unminified .js still works,
// because the rest of the suite only ever imports the unminified tree. Real
// example from the v12 line: terser's `unsafe_arrows` rewrote the exported
// `HighlightJS` constructor into a non-constructable arrow function, so
// `highlight.min.js` and `all.min.js` threw `J is not a constructor` the
// instant they were imported, while every unminified import (and the whole
// test suite) stayed green.
//
// This guard imports the MINIFIED build/esm artifacts directly and proves the
// core is constructable, the eager-all bundle yields a working core with all
// grammars pre-registered, and every language file default-exports a
// LanguageFn. Highlighting CORRECTNESS is the unminified suite's job; this is
// strictly "does the minified build load and run."

import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const langDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'build', 'esm', 'languages');

export default function () {
  describe('minified build artifacts', function () {
    it('core highlight.min.js loads and new HighlightJS() is constructable', async function () {
      const mod = await import('../../build/esm/highlight.min.js');
      const inst = new mod.HighlightJS();
      for (const name of ['getLanguage', 'registerLanguage', 'highlight', 'highlightAll', 'highlightElement']) {
        should.exist(inst[name], `minified core is missing API method ${name}`);
      }
    });

    it('eager-all all.min.js exposes a working core with grammars pre-registered', async function () {
      const mod = await import('../../build/esm/all.min.js');
      const hljs = mod.hljs;
      should.exist(hljs, 'all.min.js exposes no hljs instance');
      hljs.listLanguages().length.should.be.above(0);
      // v12 signature is highlight(code, { language }); the unminified suite
      // covers correctness, this only proves the minified pipeline runs.
      const result = hljs.highlight('const x = 1;', { language: 'javascript' });
      should.exist(result.value, 'all.min.js highlight returned no value');
      (typeof result.value).should.equal('string', 'all.min.js highlight value is not a string');
      result.value.length.should.be.above(0);
    });

    it('every languages/*.min.js default-exports a LanguageFn', async function () {
      const files = readdirSync(langDir).filter((f) => f.endsWith('.min.js'));
      files.length.should.be.above(0);
      for (const f of files) {
        const mod = await import(pathToFileURL(join(langDir, f)).href);
        should.exist(mod.default, `${f} has no default export`);
        (typeof mod.default).should.equal('function', `${f} default export is not a function`);
      }
    });
  });
}