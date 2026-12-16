'use strict';

const {newTestCase, defaultCase, buildFakeDOM } = require('./test_case')

describe('plain browser', function() {

  it('should return relevance key', async function() {
    await buildFakeDOM.bind(this, defaultCase)();
    var out = this.hljs.highlight("", { language: "javascript" });
    out.relevance.should.equal(0);
  });

  it('can highlight the same text after a language is registered', async function() {
    await buildFakeDOM.bind(this, newTestCase({ html: '<pre><code>folioheader section</code></pre>' }))();
    const hljs = this.hljs.newInstance();

    hljs.highlightElement(this.block);
    this.block.classList.contains('hljs').should.be.true();
    this.block.classList.contains('language-undefined').should.be.false();

    hljs.registerLanguage('notebook', () => ({ keywords: 'folioheader' }));
    delete this.block.dataset.highlighted;
    hljs.highlightElement(this.block);

    this.block.classList.contains('language-notebook').should.be.true();
    this.block.innerHTML.should.equal('<span class="hljs-keyword">folioheader</span> section');
  });

  it('should highlight block', defaultCase.runner);
});
