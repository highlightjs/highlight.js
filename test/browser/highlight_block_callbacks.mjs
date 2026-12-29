'use strict';

import {promisify} from 'util';

import {newTestCase, defaultCase, buildFakeDOM } from './test_case.mjs';

class ContentAdder {
  constructor(params) {
    this.content = params.content;
  }

  'before:highlightElement'({ el, language}) {
    el.innerHTML += this.content;
  }
}

describe('callback system', function() {
  it("supports class based plugins", async function() {
    const testCase = newTestCase({
      code: "var b",
      language: "javascript",
      expect: `<span class="hljs-keyword">var</span> b = <span class="hljs-number">5</span>;`
    });
    await buildFakeDOM.bind(this)(testCase);

    this.hljs.addPlugin(new ContentAdder({content:" = 5;"}))
    await this.hljs.highlightElement(this.block);
    const actual = this.block.innerHTML;
    actual.should.equal(testCase.expect);

  })
})

describe('before:highlightElement', function() {
  it('is called', async function() {
    await buildFakeDOM.bind(this)(defaultCase);
    var called = false;
    this.hljs.addPlugin({
      'before:highlightElement': ({el, result}) => {
        called = true;
      }
    });
    await this.hljs.highlightElement(this.block);
    called.should.equal(true);
  })
  it('can modify block content before highlight', async function() {
    const testCase = newTestCase({
      code: "This is the original content.",
      language: "javascript"
    })
    await buildFakeDOM.bind(this)(testCase);

    this.hljs.addPlugin({
      'before:highlightElement': ({el, language}) => {
        language.should.equal("javascript")
        el.innerHTML = "var a;"
      }
    });

    await this.hljs.highlightElement(this.block);
    const actual = this.block.innerHTML;
    actual.should.equal(
      `<span class="hljs-keyword">var</span> a;`);
  });

})

describe('after:highlightElement', function() {
  it('is called', async function() {
    await buildFakeDOM.bind(this)(defaultCase);
    var called = false;
    this.hljs.addPlugin({
      'after:highlightElement': ({el, result}) => {
        called = true;
      }
    });
    await this.hljs.highlightElement(this.block);
    called.should.equal(true);
  })
  it('receives result data', async function() {
    await buildFakeDOM.bind(this)(defaultCase);

    this.hljs.addPlugin({
      'after:highlightElement': ({el, result}) => {
        result.language.should.equal("javascript")
        result.value.includes("hljs-keyword").should.equal(true)
      }
    });

    await this.hljs.highlightElement(this.block);
  });
  it('can override language if not originally provided (in class)', async function() {
    var test = newTestCase({
      code: "anothingstring",
      language: "java"
    });
    await buildFakeDOM.bind(this)(test);
    this.hljs.addPlugin({
      'after:highlightElement': ({el, result}) => {
        // scan class list and remove other languages
        el.classList.remove("language-java");
        el.classList.add("language-basic");
      }
    });

    await this.hljs.highlightElement(this.block);
    should(this.block.className).equal(`hljs language-basic`);

  })
  it('can modify element after render', async function() {
    var test = newTestCase({
      code: "var a = 4;",
      language: "javascript"
    })
    await buildFakeDOM.bind(this)(test);
    this.hljs.addPlugin({
      'after:highlightElement': ({el, result}) => {
        el.innerHTML = "redacted";
      }
    });

    await this.hljs.highlightElement(this.block);
    this.block.outerHTML.should.equal(`<code class="language-javascript hljs" data-highlighted="yes">redacted</code>`);
  })
})

describe('removePlugin', () => {
  it("can remove added plugin", async function() {
    const testCase = newTestCase({
      code: "This is the original content.",
      language: "javascript"
    });
    await buildFakeDOM.bind(this)(testCase);

    const plugin = {
      'before:highlightElement': ({ el, language }) => {
        language.should.equal("javascript");
        el.innerHTML = "var a;";
      }
    };
    this.hljs.addPlugin(plugin);

    await this.hljs.highlightElement(this.block);
    this.hljs.removePlugin(plugin);
    const actual = this.block.innerHTML;
    actual.should.equal(
      `<span class="hljs-keyword">var</span> a;`);

    this.block.innerHTML = "";
    this.hljs.removePlugin(plugin);
    await buildFakeDOM.bind(this)(testCase);
    await this.hljs.highlightElement(this.block);
    const origin = this.block.innerHTML;
    origin.should.equal(`<span class="hljs-title class_">This</span> is the original content.`);
  });
});
