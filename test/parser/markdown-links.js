const hljs = require('../../build');

describe('Markdown links', () => {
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

  it('keeps text, destinations and labels on one line', () => {
    for (const separator of ['\n', '\r', '\u2028', '\u2029']) {
      for (const text of [`[a${separator}b](c)`, `[a](b${separator}c)`, `[a][b${separator}c]`]) {
        render(text).should.equal(text);
      }
    }
  });

  it('still matches links after an ignored comment opener', () => {
    render('Use \\<!-- **optional** --> to show the marker.');
    render('[text](https://example.com)').should.equal(
      '[<span class="hljs-string">text</span>](<span class="hljs-link">https://example.com</span>)'
    );
    render('# <!-- open [text](https://example.com)').should.equal(
      '<span class="hljs-section"># &lt;!-- open [<span class="hljs-string">text</span>](<span class="hljs-link">https://example.com</span>)</span>'
    );
  });
});
