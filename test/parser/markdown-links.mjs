import { hljs } from "../../build/esm/all.js";

export default function() {
  const render = text => hljs.highlight(text, { language: 'markdown' }).value;

  it('does not reuse link positions across documents', () => {
    const link = '[guide](./manual)';
    const html = '[<span class="hljs-string">guide</span>](<span class="hljs-link">./manual</span>)';
    render(link).should.equal(html);
    render('[guide] text').should.equal('[guide] text');
    render(link).should.equal(html);
  });

  it('handles repeated incomplete links promptly (#4631)', function() {
    this.timeout(30000);
    const text = '[a]('.repeat(2000);
    const start = process.hrtime.bigint();
    const html = render(text);
    const elapsed = Number(process.hrtime.bigint() - start) / 1e6;

    elapsed.should.be.below(2000, `highlighting took ${elapsed.toFixed(0)}ms`);
    html.should.equal(text);
  });

  it('leaves following markup available after an incomplete link', () => {
    render('[guide]( **more**').should.equal('[guide]( <span class="hljs-strong">**more**</span>');
  });

  // CommonMark: an inline-link LABEL may span lines (only a blank line
  // breaks it); a bare DESTINATION may not contain line endings; a
  // multi-line reference label resolves to nothing here and stays plain.
  // The old grammar kept every one of these plain because its regex rules
  // were single-line only (#4631-era matrix); micromark implements the
  // spec instead. U+2028/U+2029 are not line endings to CommonMark at all,
  // so they ride along inside otherwise-valid constructs.
  // v12: \r is normalized to \n upstream (#3298) — grammars never see it,
  // so it is not part of this matrix (covered by the normalizeLineEncoding tests).
  it('follows CommonMark when link components span lines', () => {
    const linkText = (inner) => `<span class="hljs-string">${inner}</span>`;
    const linkDest = (inner) => `<span class="hljs-link">${inner}</span>`;

    for (const separator of ['\n', '\u2028', '\u2029']) {
      // label may span lines -> real inline link
      render(`[a${separator}b](c)`).should.equal(
        `[${linkText(`a${separator}b`)}](${linkDest('c')})`
      );
      // unresolved reference label stays plain under every separator
      render(`[a][b${separator}c]`).should.equal(`[a][b${separator}c]`);
    }

    // a bare destination cannot contain a line ending
    render('[a](b\nc)').should.equal('[a](b\nc)');
    // ...but U+2028/U+2029 are ordinary characters to CommonMark, so the
    // construct stays valid and scopes as a link
    for (const separator of ['\u2028', '\u2029']) {
      render(`[a](b${separator}c)`).should.equal(
        `[${linkText('a')}](${linkDest(`b${separator}c`)})`
      );
    }
  });
}
