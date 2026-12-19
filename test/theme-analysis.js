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

  it('splits light-dark only between nested color functions', () => {
    const rows = analyze(rules(`
      .hljs { background: light-dark(white, black) }
      .token { color: light-dark(rgba(0,0,0,.5), rgba(255,255,255,.5)) }
    `));
    assert.deepEqual(rows[1].fg, [128, 128, 128]);
    assert.deepEqual(rows[3].fg, [128, 128, 128]);
  });

  it('applies opacity to text and background across separate rules', () => {
    const [, token, operator] = analyze(rules(`
      .hljs { color: black; background: white }
      .token { color: red; background: black }
      .token, .operator { opacity: 50% }
    `));
    assert.deepEqual(token.fg, [255, 128, 128]);
    assert.deepEqual(token.bg, [128, 128, 128]);
    assert.deepEqual(operator.fg, [128, 128, 128]);
  });

  it('withholds both scores on unresolved canvases and inherited backgrounds', async () => {
    for (const effect of ['background-image: linear-gradient(red, blue)', 'opacity: .8']) {
      const rows = await analyze.withAPCA(rules(`
        .hljs { background: white; color: black }
        .hljs { ${effect} }
        .token { color: red }
      `));
      assert.ok(rows.every(row => row.ratio === null && row.lc === null));
    }
  });

  it('reports unknown contrast for unresolved colors and canvases', () => {
    for (const bg of ['transparent', 'var(--bg)', 'url(paper.png)']) {
      assert.equal(analyze(rules(`.hljs { background: ${bg}; color: black }`))[0].ratio, null);
    }
  });
});
