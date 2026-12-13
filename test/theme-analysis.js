const assert = require('node:assert/strict');
const css = require('css');
const analyze = require('../tools/lib/theme_analysis.js');
const rules = text => css.parse(text).stylesheet.rules;

describe('Theme contrast', () => {
  it('requires every rule in both schemes to meet the unrounded threshold', () => {
    const theme = `.hljs { color: light-dark(black,white); background: light-dark(white,black) }`;
    assert.deepEqual(analyze.badges(rules(theme)), ['Light', 'Dark', '≥4.5:1']);
    for (const color of ['white', 'var(--token)', '#777', 'light-dark(black,#111)']) {
      assert.deepEqual(analyze.badges(rules(`${theme} .token { color: ${color} }`)), ['Light', 'Dark']);
    }
    assert.deepEqual(analyze.badges(rules('.hljs { background: transparent }')), []);
  });

  it('keeps APCA polarity and measures both color schemes', async () => {
    const rows = await analyze.withAPCA(rules(`
      .hljs { color: light-dark(black, white); background: light-dark(white, black) }
      .token { color: red }
    `));
    assert.equal(rows[0].ratio, 21);
    assert.equal(Math.round(rows[0].lc), 106);
    assert.equal(Math.round(rows[2].lc), -108);
    assert.equal(rows[3].ratio, 5.252);
  });

  it('composites translucent backgrounds before foregrounds', () => {
    const [, token] = analyze(rules(`
      .hljs { background: white; color: black }
      .token { background: #0008; color: rgba(255,255,255,0.5) }
    `));
    assert.deepEqual(token.bg, [119, 119, 119]);
    assert.deepEqual(token.fg, [187, 187, 187]);
  });

  it('reports unknown contrast for unresolved colors and canvases', () => {
    for (const bg of ['transparent', 'var(--bg)', 'url(paper.png)']) {
      assert.equal(analyze(rules(`.hljs { background: ${bg}; color: black }`))[0].ratio, null);
    }
  });
});
