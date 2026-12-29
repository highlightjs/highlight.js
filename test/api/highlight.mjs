'use strict';

import { hljs } from "../../build/esm/all.js";

export default function() {
  describe('.highlight()', () => {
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
    it('should escape only the characters that need escaping (#4812)', () => {
      // text with nothing to escape skips escapeHTML(); output must be identical either way
      hljs.highlight(`a < b & c > d "e" 'f'`, { language: "plaintext" }).value
        .should.equal(`a &lt; b &amp; c &gt; d &quot;e&quot; &#x27;f&#x27;`);
      hljs.highlight(`plain text 123`, { language: "plaintext" }).value
        .should.equal(`plain text 123`);
    });
  });
}
