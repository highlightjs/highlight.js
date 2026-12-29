#!/usr/bin/env node

const fs = require("fs");
const css = require("css");
const wcagContrast = require("wcag-contrast");
const Table = require('cli-table');
const csscolors = require('css-color-names');
const { cyan, green, yellow, magentaBright, hex } = require('ansis');

const CODE = {
  name: "program code",
  scopes: [
    "comment",
    "keyword",
    "built_in",
    "type",
    "literal",
    "number",
    "property",
    "regexp",
    "string",
    "subst",
    "symbol",
    // "class",
    // "function",
    "variable",
    "title",
    "params",
    "comment",
    "doctag",
    "meta",
    "attr",
    "attribute"
  ]
};

const OTHER = {
  name: "nice to haves (optional, but many grammars use)",
  scopes: [
    "meta keyword",
    "meta string"
  ]
};

const HIGH_FIDELITY = {
  name: "high fidelity highlighting (this is optional)",
  scopes: [
    "title.class",
    "title.class.inherited",
    "punctuation",
    "operator",
    "title.function",
    "char.escape",
    "variable.language"
  ]
};

const CONFIG = {
  required: true,
  name: "Config files",
  scopes: [
    "meta",
    "number",
    "string",
    "variable",
    "keyword",
    "section",
    "attribute"
  ]
};

const MARKUP = {
  required: true,
  name: "Markup (Markdown, etc)",
  scopes: [
    "section",
    "bullet",
    "code",
    "emphasis",
    "strong",
    "formula",
    "link",
    "quote"
  ]
};

const CSS = {
  name: "CSS/Less/etc",
  required: true,
  scopes: [
    "attribute",
    "string",
    "keyword",
    "built_in",
    "selector-tag",
    "selector-id",
    "selector-class",
    "selector-attr",
    "selector-pseudo"
  ]
};

const TEMPLATES = {
  name: "Templates/HTML/XML, etc.",
  required: true,
  scopes: [
    "tag",
    "name",
    "attr",
    "attribute",
    "template-tag",
    "template-variable"
  ]
};

const DIFF = {
  name: "Diff",
  required: true,
  scopes: [
    "meta",
    "comment",
    "addition",
    "deletion"
  ]
};

function matching_rules(selector, rules) {
  const found = [];
  rules.forEach(rule => {
    if (!rule.selectors) return;
    if (rule.selectors.includes(selector)) {
      found.push(rule);
    }
  });
  return found;
}

function has_rule(selector, rules) {
  if (matching_rules(selector, rules).length > 0) return true;

  return false;
}

function skips_rule(selector, rules) {
  return matching_rules(selector, rules)
    .some(rule => rule.declarations.length === 0);
}

const expandScopeName = (name, { prefix }) => {
  if (name.includes(".")) {
    const pieces = name.split(".");
    return [
      `${prefix}${pieces.shift()}`,
      ...(pieces.map((x, i) => `${x}${"_".repeat(i + 1)}`))
    ].join(".");
  }
  return `${prefix}${name}`;
};

function scopeToSelector(name) {
  return name.split(" ").map(n => expandScopeName(n, { prefix: ".hljs-" })).join(" ");
}

function check_group(group, rules) {
  const has_rules = group.scopes.map(scope => {
    const selector = scopeToSelector(scope);
    return [scope, has_rule(selector, rules), skips_rule(selector, rules)];
  });

  const doesNotSupport = has_rules.map(x => x[1]).includes(false);
  const skipped = has_rules.find(x => x[2]);
  if (doesNotSupport || skipped) {
    console.log(yellow(group.name));
    if (doesNotSupport) {
      console.log(magentaBright`- Theme does not fully support.`);
    }

    has_rules.filter(x => !x[1]).forEach(([scope]) => {
      const selector = scopeToSelector(scope);
      console.log(`- scope ${cyan(scope)} is not highlighted\n  (css: ${green(selector)})`);
    });
    has_rules.filter(x => x[2]).forEach(([scope]) => {
      console.log(` - scope ${cyan(scope)} [purposely] un-highlighted.`);
    });
    console.log();
  }
}

function is_light_dark(value) {
  return typeof value === "string" && /^\s*light-dark\s*\(/i.test(value);
}

function get_colors_from_light_dark(value) {
  const m = String(value).match(
    /^\s*light-dark\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)\s*$/i
  );
  if (!m) throw new Error(`Invalid light-dark(): ${value}`);
  return [m[1], m[2]];
}

function colorSwatch(value) {
  return hex(value)('██') + ' ' + value;
}

const round2 = (x) => Math.round(x * 100) / 100;

// Parses the color forms themes actually use: #rgb, #rrggbb, #rgba,
// #rrggbbaa, and rgb()/rgba() with numeric components. Returns
// {r, g, b, a} (a in [0,1]) or null for anything else: var(), url(),
// inherit, percentage rgb(), etc. (Named colors are already resolved to
// hex upstream via css-color-names.)
function parseColor(value) {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  let m;
  if ((m = v.match(/^#([0-9a-f]{3,8})$/))) {
    const h = m[1];
    const digit = (s) => parseInt(s, 16);
    if (h.length === 3 || h.length === 4) {
      return {
        r: digit(h[0] + h[0]),
        g: digit(h[1] + h[1]),
        b: digit(h[2] + h[2]),
        a: h.length === 4 ? digit(h[3] + h[3]) / 255 : 1
      };
    }
    if (h.length === 6 || h.length === 8) {
      return {
        r: digit(h.slice(0, 2)),
        g: digit(h.slice(2, 4)),
        b: digit(h.slice(4, 6)),
        a: h.length === 8 ? digit(h.slice(6, 8)) / 255 : 1
      };
    }
    return null;
  }
  if ((m = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?\)$/))) {
    const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
    const a = m[4] === undefined ? 1 : Number(m[4]);
    if (r > 255 || g > 255 || b > 255 || !(a >= 0) || a > 1) return null;
    return { r, g, b, a };
  }
  return null;
}

function packed(color) {
  return (color.r << 16) | (color.g << 8) | color.b;
}

function compositeOver(fg, bg) {
  return packed({
    r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
    g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
    b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a))
  });
}

class CSSRule {
  constructor(rule, body) {
    this.rule = rule;
    if (rule.declarations) {
      this.bg = rule.declarations.find(x => x.property === "background-color")?.value;
      if (!this.bg) {
        this.bg = rule.declarations.find(x => x.property === "background")?.value;
      }
      this.fg = rule.declarations.find(x => x.property === "color")?.value;

      if (is_light_dark(this.bg)) {
        [this.bg, this.bg_dark] = get_colors_from_light_dark(this.bg);
      }
      if (is_light_dark(this.fg)) {
        [this.fg, this.fg_dark] = get_colors_from_light_dark(this.fg);
      }

      if (this.bg) {
        this.bg = csscolors[this.bg] || this.bg;
      }
      if (this.fg) {
        this.fg = csscolors[this.fg] || this.fg;
      }
      if (this.bg_dark) {
        this.bg_dark = csscolors[this.bg_dark] || this.bg_dark;
      }
      if (this.fg_dark) {
        this.fg_dark = csscolors[this.fg_dark] || this.fg_dark;
      }

      // inherit from body if we're missing fg or bg
      if (this.hasColor) {
        if (!this.bg) this.bg = body.background;
        if (!this.fg) this.fg = body.foreground;
        if (body?.hasLightDark) {
          if (!this.bg_dark) this.bg_dark = body.backgroundDark;
          if (!this.fg_dark) this.fg_dark = body.foregroundDark;
        }
      }
    }
  }

  get background() {
    return this.bg;
  }

  get foreground() {
    return this.fg;
  }

  get backgroundDark() {
    return this.bg_dark;
  }

  get foregroundDark() {
    return this.fg_dark;
  }

  get hasColor() {
    if (!this.rule.declarations) return false;
    return this.fg || this.bg;
  }

  get hasLightDark() {
    if (!this.rule.declarations) return false;
    return this.fg_dark || this.bg_dark;
  }

  toString() {
    if (this.hasLightDark) {
      return ` light: ${this.foreground} on ${this.background}, dark: ${this.foregroundDark} on ${this.backgroundDark}`;
    }
    return ` ${this.foreground} on ${this.background}`;
  }

  contrastRatio() {
    if (!this.foreground) return "unknown (no fg)";
    if (!this.background) return "unknown (no bg)";
    if (this.hasLightDark) {
      const lightRatio = round2(wcagContrast.hex(this.foreground, this.background));

      let darkRatio = "unknown";
      if (!this.foregroundDark) darkRatio = "unknown (no fg)";
      else if (!this.backgroundDark) darkRatio = "unknown (no bg)";
      else darkRatio = round2(wcagContrast.hex(this.foregroundDark, this.backgroundDark));

      return [lightRatio, darkRatio];
    }

    return round2(wcagContrast.hex(this.foreground, this.background));
  }

  apcaContrast(calcAPCA) {
    // apca-w3's own parser (colorParsley) rejects rgba() strings and silently
    // fabricates a value for anything it cannot parse, so colors are parsed
    // and alpha-composited here and only packed 0xRRGGBB integers are passed.
    const apca = (fg, bg) => {
      const f = parseColor(fg);
      const b = parseColor(bg);
      if (!f || !b) return "unknown";
      const packedFg = f.a < 1 ? compositeOver(f, b) : packed(f);
      return calcAPCA(packedFg, packed(b));
    };
    if (!this.foreground || !this.background) return "unknown";
    if (this.hasLightDark) {
      const light = apca(this.foreground, this.background);
      const dark = this.foregroundDark && this.backgroundDark
        ? apca(this.foregroundDark, this.backgroundDark)
        : "unknown";
      return [typeof light === "number" ? round2(light) : light, typeof dark === "number" ? round2(dark) : dark];
    }
    const value = apca(this.foreground, this.background);
    return typeof value === "number" ? round2(value) : value;
  }
}

function contrast_report(rules, calcAPCA) {
  console.log(yellow`Accessibility Report`);

  const hljs = rules.find(x => x.selectors && x.selectors.includes(".hljs"));
  const body = new CSSRule(hljs);
  const head = body.hasLightDark
    ? ['ratio light', 'ratio dark', 'APCA light', 'APCA dark', 'selector', 'fg light', 'bg light', 'fg dark', 'bg dark']
    : ['ratio', 'APCA', 'selector', 'fg', 'bg'];
  const colWidths = body.hasLightDark
    ? [13, 12, 13, 12, 40, 12, 12, 12, 12]
    : [7, 10, 40, 12, 12];

  const table = new Table({
    chars: { mid: '', 'left-mid': '', 'mid-mid': '', 'right-mid': '' },
    head,
    colWidths,
    style: {
      head: ['grey']
    }
  });

  rules.forEach(rule => {
    const color = new CSSRule(rule, body);
    if (!color.hasColor) return;
    if (color.hasLightDark) {
      table.push([
        ...color.contrastRatio(),
        ...color.apcaContrast(calcAPCA),
        rule.selectors,
        colorSwatch(color.foreground),
        colorSwatch(color.background),
        colorSwatch(color.foregroundDark),
        colorSwatch(color.backgroundDark)
      ]);
    } else {
      table.push([
        color.contrastRatio(),
        color.apcaContrast(calcAPCA),
        rule.selectors,
        colorSwatch(color.foreground),
        colorSwatch(color.background)
      ]);
    }
    // console.log(r.selectors[0], color.contrastRatio(), color.toString());
  });
  console.log(table.toString());
}

function validate(data, calcAPCA) {
  const rules = data.stylesheet.rules;

  check_group(DIFF, rules);
  check_group(TEMPLATES, rules);
  check_group(CONFIG, rules);
  check_group(CSS, rules);
  check_group(MARKUP, rules);
  check_group(CODE, rules);
  check_group(OTHER, rules);
  check_group(HIGH_FIDELITY, rules);


  contrast_report(rules, calcAPCA);
}

async function main() {
  const { calcAPCA } = await import('apca-w3');
  process.argv.shift();
  process.argv.shift();
  const file = process.argv[0];
  const content = fs.readFileSync(file).toString();
  const parsed = css.parse(content, {});
  validate(parsed, calcAPCA);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
