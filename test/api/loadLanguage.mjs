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

    it('finds a mixed-case registration without importing a module', async () => {
      const instance = hljs.newInstance();
      instance.registerLanguage('MyLang', () => ({ keywords: 'hello', contains: [] }));

      const language = instance.getLanguage('MyLang');
      should.exist(language);
      assert.equal(language.name, 'MyLang');
      assert.deepEqual(instance.listLanguages(), ['mylang']);
      assert.equal(instance.getLanguage('mylang'), language);
      assert.equal(await instance.loadLanguage('MYLANG'), language);
      instance.highlight('hello', { language: 'MyLang' }).value.should.match(/hljs-keyword/);
    });

    it('resolves and removes aliases of a mixed-case registration', async () => {
      const instance = hljs.newInstance();
      instance.registerLanguage('MyLang', () => ({ aliases: ['MyAlias'], contains: [] }));
      const language = await instance.loadLanguage('myalias');
      assert.equal(language, instance.getLanguage('MYLANG'));
      assert.equal(instance.getLanguage('MyAlias'), language);

      instance.unregisterLanguage('myLang');
      assert.deepEqual(instance.listLanguages(), []);
      await assert.rejects(instance.loadLanguage('myalias'), /Could not find the language/);
      instance.registerLanguage('mylang', () => ({ contains: [] }));
      should.not.exist(instance.getLanguage('myalias'));
    });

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
