const colors = require('color-string');
const contrast = require('wcag-contrast');

function schemeColor(value, dark) {
  if (!/^light-dark\(/i.test(value)) return value;
  const args = value.slice(11, -1);
  let depth = 0;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '(') depth++;
    if (args[i] === ')') depth--;
    if (args[i] === ',' && depth === 0) return dark ? args.slice(i + 1) : args.slice(0, i);
  }
  return '';
}

function blend(rgb, alpha, backdrop) {
  if (!rgb || !Number.isFinite(alpha)) return null;
  if (alpha >= 1) return rgb;
  if (!backdrop) return null;
  return backdrop.map((channel, i) => Math.round(channel * (1 - alpha) + rgb[i] * alpha));
}

function resolve(value, dark, backdrop) {
  if (!value) return null;
  const rgba = colors.get.rgb(schemeColor(value, dark).trim().toLowerCase());
  if (!rgba) return null;
  return blend(rgba.slice(0, 3), rgba[3], backdrop);
}

// Measure each explicit color rule against .hljs, not a simulated DOM.
function analyze(rules) {
  const entries = new Map([['.hljs', {}]]);
  let dual = false;
  for (const { selectors, declarations } of rules) {
    if (!selectors) continue;
    const values = {};
    for (const { property, value } of declarations) {
      if (property === 'color') values.fg = value;
      if (property === 'background' || property === 'background-color') values.bg = value;
      if (property === 'background-image') values.image = value !== 'none';
      if (property === 'background') values.image = /(?:gradient|url|image(?:-set)?)\(/i.test(value);
      if (property === 'opacity') {
        const alpha = value.endsWith('%') ? Number(value.slice(0, -1)) / 100 : Number(value);
        values.opacity = Math.max(0, Math.min(1, alpha));
      }
    }
    if (!Object.keys(values).length) continue;
    for (const selector of selectors) {
      entries.set(selector, { ...entries.get(selector), ...values });
    }
    if ([values.fg, values.bg].some(v => /^light-dark\(/i.test(v))) dual = true;
  }
  return (dual ? ['light', 'dark'] : ['default']).flatMap(scheme => {
    const dark = scheme === 'dark';
    const base = entries.get('.hljs');
    const canvas = base.image || (base.opacity ?? 1) !== 1 ? null : resolve(base.bg, dark);
    return Array.from(entries, ([selector, entry]) => {
      const selectors = [selector];
      const backdrop = selector === '.hljs' ? null : canvas;
      const surface = entry.image ? null : entry.bg ? resolve(entry.bg, dark, backdrop) : backdrop;
      // CSS opacity composites the entire painted element, not just its text.
      const alpha = entry.opacity ?? 1;
      const bg = blend(surface, alpha, backdrop);
      const fg = blend(resolve(entry.fg || base.fg, dark, surface), alpha, backdrop);
      const ratio = fg && bg ? contrast.rgb(fg, bg) : null;
      return { scheme, selectors, fg, bg, ratio };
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
