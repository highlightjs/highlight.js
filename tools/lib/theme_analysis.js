const colors = require('color-string');
const contrast = require('wcag-contrast');

function resolve(value, dark, backdrop) {
  if (!value) return null;
  const pair = /^light-dark\(([^,]+),\s*([^,]+)\)$/i.exec(value);
  const rgba = colors.get.rgb((pair ? pair[dark ? 2 : 1] : value).trim().toLowerCase());
  if (!rgba) return null;
  const alpha = rgba[3];
  if (alpha === 1) return rgba.slice(0, 3);
  // A translucent canvas depends on the embedding page.
  if (!backdrop) return null;
  return backdrop.map((channel, i) => Math.round(channel * (1 - alpha) + rgba[i] * alpha));
}

// Measure each explicit color rule against .hljs, not a simulated DOM.
function analyze(rules) {
  const entries = [];
  const base = {};
  let dual = false;
  for (const { selectors, declarations } of rules) {
    if (!selectors) continue;
    const values = {};
    for (const { property, value } of declarations) {
      if (property === 'color') values.fg = value;
      if (property === 'background' || property === 'background-color') values.bg = value;
    }
    if (!values.fg && !values.bg) continue;
    if (selectors.includes('.hljs')) Object.assign(base, values);
    else entries.push({ selectors, ...values });
    if ([values.fg, values.bg].some(v => /^light-dark\(/i.test(v))) dual = true;
  }
  return (dual ? ['light', 'dark'] : ['default']).flatMap(scheme => {
    const dark = scheme === 'dark';
    const canvas = resolve(base.bg, dark);
    return [{ selectors: ['.hljs'], ...base }, ...entries].map(entry => {
      const bg = entry.bg ? resolve(entry.bg, dark, canvas) : canvas;
      const fg = resolve(entry.fg || base.fg, dark, bg);
      const ratio = fg && bg ? contrast.rgb(fg, bg) : null;
      return { scheme, selectors: entry.selectors, fg, bg, ratio };
    });
  });
}

module.exports = analyze;
module.exports.badges = (rules) => {
  const rows = analyze(rules);
  const badges = new Set();
  for (const { selectors, bg } of rows) {
    if (!selectors.includes('.hljs') || !bg) continue;
    // Classify by which polarity offers greater contrast on the canvas.
    const light = contrast.rgb(bg, [0, 0, 0]) >= contrast.rgb(bg, [255, 255, 255]);
    badges.add(light ? 'Light' : 'Dark');
  }
  // Skip effects and conditional styles that this static check cannot evaluate.
  const unsupported = rules.some(rule => rule.rules || rule.type === 'import'
    || rule.declarations?.some(d => ['opacity', 'background-image', 'filter', 'mix-blend-mode'].includes(d.property)));
  if (!unsupported && rows.every(row => row.ratio >= 4.5)) badges.add('≥4.5:1');
  return [...badges];
};

module.exports.withAPCA = async(rules) => {
  const { APCAcontrast, sRGBtoY } = await import('apca-w3');
  return analyze(rules).map(row => ({
    ...row,
    // Keep polarity: negative Lc means light text on dark.
    lc: row.fg && row.bg ? APCAcontrast(sRGBtoY(row.fg), sRGBtoY(row.bg)) : null
  }));
};
