'use strict';

import assert from 'node:assert/strict';
import { createInstance } from './test_case.mjs';

describe('highlightElement with an initially empty block', function() {
  it('leaves a bare code block untouched until a language class appears', async function() {
    const { document, hljs } = await createDOM('<pre><code></code></pre>');
    const element = document.querySelector('code');

    await hljs.highlightElement(element);
    assert.equal(element.className, '');
    assert.equal(element.dataset.highlighted, undefined);

    element.textContent = 'const answer = 42;';
    element.className = 'language-javascript';
    await hljs.highlightElement(element);
    assert.ok(element.classList.contains('language-javascript'));
    assert.match(element.innerHTML, /^<span class="hljs-keyword">const<\/span>/);
  });

  it('tags a language-less grammar result as language-plaintext', async function() {
    const { document, hljs } = await createDOM('<pre><code class="plaintext">x = 1;</code></pre>');
    const element = document.querySelector('code');
    hljs.addPlugin({
      'before:highlight': (context) => {
        if (context.language === 'plaintext') context.result = { value: '', language: undefined };
      }
    });

    await hljs.highlightElement(element);
    assert.ok(element.classList.contains('hljs'));
    assert.equal(element.innerHTML, '');
    assert.ok(!element.classList.contains('language-undefined'));
    assert.ok(element.classList.contains('language-plaintext'));
  });

  it('still emits callbacks and sets metadata for known-language blocks', async function() {
    const { document, hljs } = await createDOM('<pre><code class="language-javascript">var say = "Hello";</code></pre>');
    const element = document.querySelector('code');
    const calls = [];
    hljs.addPlugin({
      'before:highlightElement': ({ el, language }) => calls.push(['before', el === element, language]),
      'after:highlightElement': ({ el, result, text }) => calls.push(['after', el === element, result.language, text === 'var say = "Hello";'])
    });

    await hljs.highlightElement(element);
    assert.deepEqual(calls, [
      ['before', true, 'javascript'],
      ['after', true, 'javascript', true]
    ]);
    assert.equal(element.dataset.highlighted, 'yes');
  });
});

async function createDOM(html) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM(html);
  globalThis.document = dom.window.document;
  globalThis.window = dom.window;
  try {
    return { document: dom.window.document, hljs: await createInstance() };
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
}
