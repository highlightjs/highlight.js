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
});
