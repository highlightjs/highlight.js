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
      if (!hasEsm) this.skip();
      const instance = hljs.newInstance();
      instance.configure({ grammarPath: pathToFileURL(esmLangDir).href });

      await instance.loadLanguage('rocq');

      should.exist(instance.getLanguage('coq'));
      should.exist(instance.getLanguage('rocq'));
    });

    it('rejects unknown languages and missing grammarPath', async () => {
      const instance = hljs.newInstance();
      await assert.rejects(instance.loadLanguage('not-a-real-grammar'), /Could not find/);
      await assert.rejects(instance.loadLanguage('odin'), /grammarPath/);
    });

    it('loads a registered URL alias and deduplicates concurrent loads', async function() {
      if (!hasEsm) this.skip();
      const instance = hljs.newInstance();
      const url = pathToFileURL(path.join(esmLangDir, 'python.js')).href;
      instance.registerAliases('zz_python_url', { languageName: 'zz_python', url });

      const first = instance.loadLanguage('zz_python_url');
      const second = instance.loadLanguage('zz_python');
      first.should.equal(second);
      await first;

      should.exist(instance.getLanguage('zz_python_url'));
      instance.highlight('def f():\n  pass', { language: 'zz_python' })
        .value.should.match(/hljs-keyword/);
    });
  });
}
