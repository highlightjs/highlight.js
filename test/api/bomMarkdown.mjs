'use strict';

import { hljs } from "../../build/esm/all.js";

// Review finding from pv2cpa on #4691: a leading BOM shifted every token
// offset by one because micromark strips it internally while the grammar
// still sliced the original string. The grammar now emits the BOM once as
// plain text and parses the stripped copy, so this equality must hold.
export default function() {
  describe('markdown leading BOM', () => {
    const sources = [
      '# Heading\n',
      'Some **bold** and *emphasis*.\n',
      '```js\nvar x = 1;\n```\n',
      '- ~~~diff\n  -old\n  +new\n  ~~~\n',
      '> quote\n\npara with `inline code`\n',
      'crlf line\r\nsecond\r\n'
    ];

    sources.forEach((source, i) => {
      it(`renders BOM + source as BOM + highlight(source) (${i})`, () => {
        const withBom = hljs.highlight('\uFEFF' + source, { language: 'markdown' }).value;
        const plain = hljs.highlight(source, { language: 'markdown' }).value;
        withBom.should.equal('\uFEFF' + plain);
      });
    });

    it('does not eat a second or mid-document BOM', () => {
      const src = '\uFEFF\uFEFFabc a\uFEFFb';
      const out = hljs.highlight(src, { language: 'markdown' }).value;
      out.should.containEql('\uFEFF\uFEFF');
      out.should.containEql('a\uFEFFb');
    });
  });
}
