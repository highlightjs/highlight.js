'use strict';

const hljs   = require('../../build');
const should = require('should');

describe('.highlight()', () => {
  it('should support ignoreIllegals (old API)', () => {
    let code = "float # float";
    let result = hljs.highlight("java", code, true);
    result.value.should.equal(`<span class="hljs-type">float</span> # <span class="hljs-type">float</span>`);

    code = "float # float";
    result = hljs.highlight("java", code, false);
    result.value.should.equal("float # float");
    result.illegal.should.equal(true);
  });
  it('should support ignoreIllegals (new API)', () => {
    let code = "float # float";
    let result = hljs.highlight(code, { language: "java", ignoreIllegals: true });
    result.value.should.equal(`<span class="hljs-type">float</span> # <span class="hljs-type">float</span>`);

    code = "float # float";
    result = hljs.highlight(code, { language: "java", ignoreIllegals: false });
    result.value.should.equal("float # float");
    result.illegal.should.equal(true);

    // defaults to true
    code = "float # float";
    result = hljs.highlight(code, { language: "java" });
    result.value.should.equal(`<span class="hljs-type">float</span> # <span class="hljs-type">float</span>`);
    result.illegal.should.equal(false);
  });
  it('should use new API with options', () => {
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
  for (const language of ['css', 'scss']) {
    for (const [name, whitespace] of [['LF', '\n'], ['CRLF', '\r\n'], ['CR', '\r'], ['FF', '\f']]) {
      it(`keeps the ${language} import URL after ${name} before the following rule`, () => {
        const url = 'https://example.invalid/styles.css';
        const code = `@import${whitespace}url(${url}); .card { color: red; }`;
        const result = hljs.highlight(code, { language });
        result.value.should.equal(
          `<span class="hljs-keyword">@import</span>${whitespace}`
          + `<span class="hljs-built_in">url</span>(<span class="hljs-string">${url}</span>); `
          + '<span class="hljs-selector-class">.card</span> { <span class="hljs-attribute">color</span>: red; }'
        );
      });
    }
  }

  it('should works without continuation', () => {
    const code = "public void moveTo(int x, int y, int z);";
    const result = hljs.highlight(code, { language: 'java' });

    result.value.should.equal(
      '<span class="hljs-keyword">public</span> ' +
      '<span class="hljs-type">void</span> <span class="hljs-title function_">moveTo</span>' +
      '<span class="hljs-params">(<span class="hljs-type">int</span> x, ' +
      '<span class="hljs-type">int</span> y, ' +
      '<span class="hljs-type">int</span> z)</span>;'
    );
  });
});
