'use strict';

const { readFile } = require('fs').promises;
const path = require('path');
const should = require('should');
const css = require('css');
const wcagContrast = require('wcag-contrast');

// The default theme ships as the library's look "out of the box", so keep its
// literal green at WCAG 2.1 AA contrast against the theme background (#3392).
const DEFAULT_THEME = path.join(__dirname, '..', '..', 'src', 'styles', 'default.css');
const AA_CONTRAST = 4.5;

const round2 = (x) => Math.round(x * 100) / 100;

// Exact-selector matching, as in tools/checkTheme.js.
const declarationsOf = (rules, selector) =>
  rules.flatMap(rule =>
    (rule.selectors || []).includes(selector) ? rule.declarations || [] : []
  );

const valueOf = (declarations, property) =>
  (declarations.find(declaration => declaration.property === property) || {}).value;

describe('default theme literal contrast', function() {
  let rules;

  before(async function() {
    const content = await readFile(DEFAULT_THEME, 'utf-8');
    rules = css.parse(content, {}).stylesheet.rules;
  });

  it('should keep the literal color at WCAG AA contrast (#3392)', function() {
    const background = valueOf(declarationsOf(rules, '.hljs'), 'background-color')
      || valueOf(declarationsOf(rules, '.hljs'), 'background');
    const color = valueOf(declarationsOf(rules, '.hljs-literal'), 'color');

    should.exist(background, '.hljs must set the theme background');
    should.exist(color, '.hljs-literal must set a color');

    const ratio = wcagContrast.hex(color, background);
    ratio.should.be.greaterThanOrEqual(AA_CONTRAST,
      `.hljs-literal ${color} on ${background} is ${round2(ratio)}:1, ` +
      `below the ${AA_CONTRAST}:1 WCAG AA minimum`);
  });
});
