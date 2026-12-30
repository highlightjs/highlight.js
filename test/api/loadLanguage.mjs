'use strict';

import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'url';
import should from 'should';
import { hljs } from '../../build/esm/all.js';

export default function() {
  describe('loadLanguage / registerAliases loader', () => {
    // Legacy node build emits grammars beside core.js.
    const langDir = path.resolve('build/esm/languages');
    const hasLangs = fs.existsSync(path.join(langDir, 'javascript.js'));

    it('loads an absent grammar through the baked alias map and grammarPath', async function() {
      if (!hasLangs) this.skip();
      const instance = hljs.newInstance();
      should.not.exist(instance.getLanguage('odin'));
      const language = await instance.loadLanguage('odinlang', {
        grammarPath: pathToFileURL(langDir + path.sep).href
      });
      should.exist(language);
      should.exist(instance.getLanguage('odin'));
      should.exist(instance.getLanguage('odinlang'));
    });

    it('returns a registered grammar with no aliases or loadable module', async () => {
      const instance = hljs.newInstance();
      instance.registerLanguage('notes', () => ({ keywords: 'record' }));
      const registered = instance.getLanguage('notes');

      should.strictEqual(await instance.loadLanguage('notes'), registered);
      const [mixedCase] = await instance.loadLanguages(['NOTES']);
      should.strictEqual(mixedCase, registered);
    });

    it('loads Rocq through its canonical id and Coq alias', async function() {
      if (!hasLangs) this.skip();
      const instance = hljs.newInstance();
      instance.configure({ grammarPath: pathToFileURL(langDir + path.sep).href });
      await instance.loadLanguage('rocq');
      should.exist(instance.getLanguage('rocq'));
      should.exist(instance.getLanguage('coq'));

      const aliasInstance = hljs.newInstance();
      aliasInstance.configure({ grammarPath: pathToFileURL(langDir + path.sep).href });
      await aliasInstance.loadLanguage('coq');
      should.exist(aliasInstance.getLanguage('rocq'));
      should.exist(aliasInstance.getLanguage('coq'));
    });

    it('rejects unknown languages and invalid grammarPath', async () => {
      const instance = hljs.newInstance();
      await assert.rejects(instance.loadLanguage('not-a-real-grammar'), /Could not find|language/i);
      await assert.rejects(
        instance.loadLanguage('odin', { grammarPath: 'file:///not-a-real-directory/' }),
        /Cannot find|ENOENT|not found/i
      );
    });

    it('loads a registered URL alias and deduplicates concurrent loads', async function() {
      if (!hasLangs) this.skip();
      const instance = hljs.newInstance();
      const url = pathToFileURL(path.join(langDir, 'python.js')).href;
      instance.registerAliases('zz_python_url', { languageName: 'zz_python', url });
      const first = instance.loadLanguage('zz_python_url');
      const second = instance.loadLanguage('zz_python');
      first.should.equal(second);
      await first;
      should.exist(instance.getLanguage('zz_python_url'));
      instance.highlight('def f():\n  pass', { language: 'zz_python' })
        .value.should.match(/hljs-keyword/);
    });

    it('loads a grammar from the default sibling languages directory', async function() {
      if (!hasLangs) this.skip();
      const { HighlightJS } = await import('../../build/esm/highlight.js');
      const core = HighlightJS();
      await core.loadLanguage('xml');
      should.exist(core.getLanguage('xml'));
      core.highlight('<a/>', { language: 'xml' }).value.should.match(/hljs-tag|hljs-name/);
    });
  });
}
