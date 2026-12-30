'use strict';

import { hljs } from "../../build/esm/all.js";
hljs.debugMode(); // tests run in debug mode so errors are raised

import { parseRegex, regexFor } from './lib/util.js';
import {
  createCaches,
  checkOctalEscapes,
  checkExponentialBacktracking,
  checkPolynomialBacktracking,
  checkScslre
} from './lib/detection.js';

// Shared with tools/scan_regex.mjs — one detection implementation for both
// the suite and the standalone CLI (extracted 2026-12-28; behavior frozen).
const caches = createCaches();

function retrieveRules(language, { name }) {
  // first we need to get the language compiled so we have
  // access to the raw regex
  hljs.highlight("", {language: name});
  return regexFor(language, { context: name, depth: 0 });
}

function forEachPattern(list, fn) {
  const errors = [];
  for (const rule of list) {
    const ast = parseRegex(rule.re);
    fn({
      ast,
      pattern: rule.re,
      rulePath: rule.path,
      reportError: message => errors.push(message)
    });
  };
  if (errors.length > 0) {
    throw new Error(errors.map(e => String(e.message || e)).join('\n\n'));
  }
}

function testLanguage(languageName) {
  const language = hljs.getLanguage(languageName);
  const rules = retrieveRules(language, { name: languageName });
  count += rules.length;
  describe(languageName, function() {
    it("have a name", function() {
      language.name.should.not.equal(undefined);
    });

    it(`have ${rules.length} regex matchers`, () => {} );

    it('should not use octal escapes', function () {
      forEachPattern(rules, ({ ast, rulePath, reportError }) => {
        for (const message of checkOctalEscapes({ ast, rulePath })) {
          reportError(message);
        }
      });
    });

    it('should not cause exponential backtracking', function () {
      forEachPattern(rules, ({ pattern, ast, rulePath, reportError }) => {
        for (const message of checkExponentialBacktracking({ pattern, ast, rulePath, cache: caches.exp })) {
          reportError(message);
        }
      });
    });

    it('should not cause polynomial backtracking', function () {
      forEachPattern(rules, ({ pattern, ast, rulePath, reportError }) => {
        for (const message of checkPolynomialBacktracking({ pattern, ast, rulePath, cache: caches.poly })) {
          reportError(message);
        }
      });
    });

    it('should not cause super-linear backtracking (scslre)', function () {
      forEachPattern(rules, ({ pattern, rulePath, reportError }) => {
        for (const message of checkScslre({ pattern, rulePath })) {
          reportError(message);
        }
      });
    });
  });
}

let count = 0;
let languages = hljs.listLanguages();
if (process.env.ONLY_LANG) {
  languages = [process.env.ONLY_LANG];
}

for (const language of languages) {
  testLanguage(language);
}

describe("COMBINED: All grammars", () => {
  it(`have ${count} total regex`, () => {});
});