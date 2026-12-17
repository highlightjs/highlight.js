'use strict';

import fs from "fs";
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { findLibrary } from './test_case.mjs';

async function createDOM(html) {
  const filePath = await findLibrary();
  const hljsSource = fs.readFileSync(filePath, 'utf8');
  const { window } = new JSDOM(`<script>${hljsSource}</script>${html}`, {
    runScripts: 'dangerously'
  });
  return { window, document: window.document, hljs: window.hljs };
}

describe('highlightAll', function() {
  const CODE = 'var say = "Hello";';
  const EXPECTED = '<span class="hljs-keyword">var</span> say = <span class="hljs-string">"Hello"</span>;';

  it('highlights all matching blocks in document by default', async function() {
    const { document, hljs } = await createDOM(
      `<div id="a"><pre><code class="language-javascript">${CODE}</code></pre></div>` +
      `<div id="b"><pre><code class="language-javascript">${CODE}</code></pre></div>`
    );

    await hljs.highlightAll();

    document.querySelector('#a code').innerHTML.should.equal(EXPECTED);
    document.querySelector('#b code').innerHTML.should.equal(EXPECTED);
  });

  it('scopes highlighting to a specific element root', async function() {
    const { document, hljs } = await createDOM(
      `<div id="inside"><pre><code class="language-javascript">${CODE}</code></pre></div>` +
      `<div id="outside"><pre><code class="language-javascript">${CODE}</code></pre></div>`
    );

    await hljs.highlightAll({ root: document.getElementById('inside') });

    document.querySelector('#inside code').innerHTML.should.equal(EXPECTED);
    document.querySelector('#outside code').innerHTML.should.equal(CODE);
  });

  it('scopes highlighting to a ShadowRoot without touching light DOM', async function() {
    const { document, hljs } = await createDOM(
      `<div id="host"></div>` +
      `<div id="light"><pre><code class="language-javascript">${CODE}</code></pre></div>`
    );

    const shadow = document.getElementById('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = `<pre><code class="language-javascript">${CODE}</code></pre>`;

    await hljs.highlightAll({ root: shadow });

    shadow.querySelector('code').innerHTML.should.equal(EXPECTED);
    document.querySelector('#light code').innerHTML.should.equal(CODE);
  });

  it('respects configured cssSelector within a custom root', async function() {
    const { document, hljs } = await createDOM(
      `<section id="scope">` +
        `<div class="custom-code language-javascript">${CODE}</div>` +
        `<pre><code class="language-javascript">${CODE}</code></pre>` +
      `</section>` +
      `<div id="other" class="custom-code language-javascript">${CODE}</div>`
    );

    hljs.configure({ cssSelector: '.custom-code' });
    await hljs.highlightAll({ root: document.getElementById('scope') });

    document.querySelector('#scope .custom-code').innerHTML.should.equal(EXPECTED);
    document.querySelector('#scope pre code').innerHTML.should.equal(CODE);
    document.querySelector('#other').innerHTML.should.equal(CODE);
  });

  it('highlights a custom root immediately even while document is still loading', async function() {
    const { window, document, hljs } = await createDOM(
      `<div id="widget"><pre><code class="language-javascript">${CODE}</code></pre></div>` +
      `<div id="page"><pre><code class="language-javascript">${CODE}</code></pre></div>`
    );

    Object.defineProperty(document, 'readyState', {
      configurable: true,
      get: () => 'loading'
    });

    // Custom root highlights immediately
    await hljs.highlightAll({ root: document.getElementById('widget') });
    document.querySelector('#widget code').innerHTML.should.equal(EXPECTED);
    document.querySelector('#page code').innerHTML.should.equal(CODE);

    // Default document call still defers until DOMContentLoaded
    const pending = hljs.highlightAll();
    document.querySelector('#page code').innerHTML.should.equal(CODE);

    Object.defineProperty(document, 'readyState', {
      configurable: true,
      get: () => 'interactive'
    });
    window.dispatchEvent(new window.Event('DOMContentLoaded'));
    await pending;
    document.querySelector('#page code').innerHTML.should.equal(EXPECTED);
  });

  it('leaves an element without a language unchanged', async function() {
    const { document, hljs } = await createDOM(`<pre><code>${CODE}</code></pre>`);
    const block = document.querySelector('code');

    await hljs.highlightElement(block);

    block.innerHTML.should.equal(CODE);
    block.hasAttribute('data-highlighted').should.equal(false);
  });

  it('rejects when a requested grammar cannot be loaded', async function() {
    const { document, hljs } = await createDOM(
      `<pre><code class="language-not-a-real-grammar">${CODE}</code></pre>`
    );

    await assert.rejects(hljs.highlightAll(), /Could not find/);
    document.querySelector('code').innerHTML.should.equal(CODE);
  });

  it('allows plain mark annotations', async function() {
    const { document, hljs } = await createDOM(
      `<pre><code class="language-javascript">var <mark>answer</mark> = 42;</code></pre>`
    );

    await hljs.highlightAll();
    document.querySelector('code').textContent.should.equal('var answer = 42;');
  });

  it('rejects other pre-existing markup', async function() {
    const { document, hljs } = await createDOM(
      `<pre><code class="language-javascript">var <span>answer</span> = 42;</code></pre>`
    );

    await assert.rejects(hljs.highlightAll(), /unescaped HTML/);
  });
});
