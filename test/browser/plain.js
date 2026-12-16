'use strict';

const {newTestCase, defaultCase, buildFakeDOM } = require('./test_case')

describe('plain browser', function() {

  it('should return relevance key', async function() {
    await buildFakeDOM.bind(this, defaultCase)();
    var out = this.hljs.highlight("", { language: "javascript" });
    out.relevance.should.equal(0);
  });

  it('should highlight block', defaultCase.runner);

  it('should not add language-undefined on empty block and should allow re-highlighting', async function() {
    await buildFakeDOM.bind(this, defaultCase)();
    const el = this.block.ownerDocument.createElement('code');
    this.hljs.highlightElement(el);
    el.className.should.equal('hljs');

    el.textContent = 'const answer = 42;';
    delete el.dataset.highlighted;
    this.hljs.highlightElement(el);
    el.classList.contains('language-undefined').should.equal(false);
    el.innerHTML.should.containEql('<span class="hljs-keyword">const</span>');
  });
});
