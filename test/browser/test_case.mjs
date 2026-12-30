'use strict';

// v12 build migration (step 2B): these suites used to obtain window.hljs by
// injecting BUNDLE TEXT into a jsdom script tag — which silently gave every
// test a PRISTINE highlighter instance per realm. Importing the shared
// eager-all module instead would leak mutable state across cases (plugins,
// configure({cssSelector}), ...), so each case builds its own fully
// registered instance from cached language modules (~fast: grammar code is
// evaluated once per process, re-instantiated per case).
//
// Realm wiring: core reads document/window at CALL time (src/highlight.js
// highlightAll), so swapping globals around each case is sufficient — the
// same idiom test/special/index.mjs uses for document.

import { readFile } from 'fs/promises';
import { JSDOM } from 'jsdom';
import { HighlightJS } from '../../build/esm/highlight.js';

const SAVED_DOCUMENT = globalThis.document;
const SAVED_WINDOW = globalThis.window;

const manifestUrl = new URL('../../build/esm/languages.json', import.meta.url);
const MANIFEST = JSON.parse(await readFile(manifestUrl, 'utf8'));

/** A fresh highlighter with every built-in grammar registered (old-realm parity). */
async function createInstance() {
  const instance = HighlightJS();
  await Promise.all(MANIFEST.languages.map(async (entry) => {
    const mod = await import(`../../build/esm/languages/${entry.name}.js`);
    instance.registerLanguage(entry.name, mod.default);
  }));
  return instance;
}

/** Fresh jsdom page + fresh instance per case; exposes core's globals-bound view. */
export async function createDom(html) {
  const { window } = new JSDOM(html);
  // Allows hljs to use document (and window for the DOMContentLoaded path)
  globalThis.document = window.document;
  globalThis.window = window;
  const hljs = await createInstance();
  return { window, document: window.document, hljs };
}

/** Restore pre-suite realm globals (registered once, root-level, in index). */
export function releaseDom() {
  globalThis.document = SAVED_DOCUMENT;
  globalThis.window = SAVED_WINDOW;
}

function newTestCase(opts) {
  var test = {};
  test.code = opts.code;
  test.language = opts.language;
  // quotes not encoded because we're testing the value returned by innerHTML
  // where the browser helpfully reencodes &quot; to " for us...
  test.html = opts.html || `<pre><code class='language-${test.language}'>${test.code}</code></pre>`;
  test.expect = opts.expect;
  test.runner = async function () {
    await buildFakeDOM.bind(this, test)();
    await this.hljs.highlightElement(this.block);
    const actual = this.block.innerHTML;
    actual.should.equal(test.expect);
  };
  return test;
}

// Historical call shape preserved: buildFakeDOM.bind(this, data)()
const buildFakeDOM = async function (data) {
  const dom = await createDom(data.html);
  this.block = dom.document.querySelector('pre code');
  this.hljs = dom.hljs;
};

const defaultCase = newTestCase({
  code: 'var say = "Hello";',
  language: 'javascript',
  expect: '<span class="hljs-keyword">var</span> say = <span class="hljs-string">"Hello"</span>;'
});

export { newTestCase, defaultCase, buildFakeDOM, createInstance };