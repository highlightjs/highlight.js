'use strict';

import { hljs } from "../../build/esm/all.js";

export default function() {
  describe('.highlight()', () => {
    it('should highlight a mixed-case sublanguage', () => {
      const instance = hljs.newInstance();
      instance.registerLanguage('MyLang', () => ({ keywords: 'hello', contains: [] }));
      instance.registerLanguage('wrapper', () => ({ subLanguage: 'MyLang', contains: [] }));
      instance.highlight('hello', { language: 'wrapper' }).value.should.match(/hljs-keyword/);
    });

    it('should always ignore grammar-level illegal matches', () => {
      let code = "float # float";
      let result = hljs.highlight(code, { language: "java" });
      result.value.should.equal(`<span class="hljs-type">float</span> # <span class="hljs-type">float</span>`);
      result.illegal.should.equal(false);
    });
    it('should support passing options', () => {
      const code = "public void moveTo(int x, int y, int z);";
      const result = hljs.highlight(code, { language: "java" });

      result.value.should.equal(
        '<span class="hljs-keyword">public</span> ' +
        '<span class="hljs-type">void</span> <span class="hljs-title function_">moveTo</span>' +
        '<span class="hljs-params">(<span class="hljs-type">int</span> x, ' +
        '<span class="hljs-type">int</span> y, ' +
        '<span class="hljs-type">int</span> z)</span>;'
      );
    });
  });
}
