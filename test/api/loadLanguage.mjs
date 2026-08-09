'use strict';

import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'url';
import should from 'should';
import { hljs } from '../../build/lib/all.js';

export default function() {
  describe('loadLanguage / registerAliases loader', () => {
    const esmLangDir = path.resolve('build/esm/languages');
    const hasEsm = fs.existsSync(path.join(esmLangDir, 'odin.js'));

<<<<<<< HEAD
    it('loads an absent grammar through the baked alias map and grammarPath', async function() {
      if (!hasEsm) this.skip();
      const instance = hljs.newInstance();
      should.not.exist(instance.getLanguage('odin'));

      const language = await instance.loadLanguage('odinlang', {
        grammarPath: pathToFileURL(esmLangDir).href
      });

      should.exist(language);
      should.exist(instance.getLanguage('odin'));
      should.exist(instance.getLanguage('odinlang'));
    });

    it('uses configured grammarPath', async function() {
=======
    it('rejects unknown language name', async () => {
      let err = null;
      try {
        await hljs.loadLanguage('zz_totally_unknown_lang_xyz');
      } catch (e) {
        err = e;
      }
      should.exist(err);
      String(err.message).should.match(/language/i);
    });

    it('default grammarPath is unused when url is provided', async function() {
>>>>>>> e18db3ec ((feat) default grammarPath from import.meta.url)
      if (!hasEsm) this.skip();
      const instance = hljs.newInstance();
      instance.configure({ grammarPath: pathToFileURL(esmLangDir).href });

<<<<<<< HEAD
      await instance.loadLanguage('rocq');

      should.exist(instance.getLanguage('coq'));
      should.exist(instance.getLanguage('rocq'));
=======
      const url = pathToFileURL(path.join(esmLangDir, 'javascript.js')).href;
      hljs.registerAliases('zz_js_via_url', { languageName: 'javascript', url });
      const lang = await hljs.loadLanguage('zz_js_via_url');
      should.exist(lang);
>>>>>>> e18db3ec ((feat) default grammarPath from import.meta.url)
    });

    it('rejects unknown languages and missing grammarPath', async () => {
      const instance = hljs.newInstance();
      await assert.rejects(instance.loadLanguage('not-a-real-grammar'), /Could not find/);
      await assert.rejects(instance.loadLanguage('odin'), /grammarPath/);
    });

<<<<<<< HEAD
    it('loads a registered URL alias and deduplicates concurrent loads', async function() {
      if (!hasEsm) this.skip();
      const instance = hljs.newInstance();
=======
>>>>>>> e18db3ec ((feat) default grammarPath from import.meta.url)
      const url = pathToFileURL(path.join(esmLangDir, 'python.js')).href;
      instance.registerAliases('zz_python_url', { languageName: 'zz_python', url });

<<<<<<< HEAD
      const first = instance.loadLanguage('zz_python_url');
      const second = instance.loadLanguage('zz_python');
      first.should.equal(second);
      await first;

      should.exist(instance.getLanguage('zz_python_url'));
      instance.highlight('def f():\n  pass', { language: 'zz_python' })
        .value.should.match(/hljs-keyword/);
=======
      await hljs.loadLanguage('zz_pyy');
      should.exist(hljs.getLanguage('zz_pyy'));
      should.exist(hljs.getLanguage('zz_python_dyn'));
      const r = hljs.highlight('def f():\n  pass', { language: 'zz_python_dyn' });
      r.value.should.match(/hljs-keyword/);
>>>>>>> e18db3ec ((feat) default grammarPath from import.meta.url)
    });

    it('loadLanguage with explicit grammarPath loads built-in by alias', async function() {
      if (!hasEsm) this.skip();

      // Use a name that is not already registered under a unique alias path —
      // load via grammarPath pointing at esm languages (canonical javascript).
      const grammarPath = pathToFileURL(esmLangDir + path.sep).href;
      // bash may already be in all.js; loading again is fine (short-circuit).
      await hljs.loadLanguage('bash', { grammarPath });
      should.exist(hljs.getLanguage('bash'));
    });
  });
}
