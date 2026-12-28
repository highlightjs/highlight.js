'use strict';

import { hljs } from "../../build/lib/all.js";

export default function() {
  describe('line encoding', () => {
    it('highlight: should normalize CRLF to LF', () => {
      const text = "this is\r\na test";
      let result = hljs.highlight(text, {language: "plaintext"});
      result.value.should.equal("this is\na test");
    });

    it('highlight: should normalize bare CR to LF', () => {
      const text = "this is\ra test";
      let result = hljs.highlight(text, {language: "plaintext"});
      result.value.should.equal("this is\na test");
    });

    it('highlight: should normalize form feed and vertical tab to spaces', () => {
      const text = "a\fb\vc";
      let result = hljs.highlight(text, {language: "plaintext"});
      result.value.should.equal("a b c");
      result.code.should.equal("a b c");
    });

    // Token-boundary regression from #4754 (pv2cpa): replacing \f/\v with a
    // space must keep C tokens separated exactly as ordinary spaces do.
    it('highlight: should preserve C token boundaries around horizontal whitespace', () => {
      const source = "#define N 7\r\nint\fvalue = N;\r\nint get(void) { return\vvalue; }\r\n";
      const ordinary = "#define N 7\nint value = N;\nint get(void) { return value; }\n";
      let result = hljs.highlight(source, {language: "c"});
      result.value.should.equal(hljs.highlight(ordinary, {language: "c"}).value);
    });

    // https://github.com/highlightjs/highlight.js/issues/3298
    it('should correct highlight dos', () => {
      const s = "rem line1\r\nrem line2"
      let result = hljs.highlight(s, {language: "dos"})
      result.value.should.equal(
        `<span class="hljs-comment">rem line1</span>\n` +
        `<span class="hljs-comment">rem line2</span>`
        );
    })
  });
}
