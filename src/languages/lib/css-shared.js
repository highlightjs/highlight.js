/**
 * A CSS escape sequence: a backslash followed either by up to six hex digits
 * (with an optional single trailing space) or by any one character that is not
 * a hex digit. Newlines cannot be escaped.
 *
 * The hex branches are kept disjoint so the sequence cannot be split more than
 * one way, which would let the surrounding quantifier backtrack exponentially.
 * A run of six digits is only taken when a seventh follows, since a hex escape
 * stops after six; every shorter run has to reach a non-hex character.
 *
 * https://www.w3.org/TR/css-syntax-3/#escaping
 */
export const ESCAPE_RE = '\\\\(?:'
  // The first six hex digits of a longer run; the seventh belongs to the name.
  + '[\\da-fA-F]{6}(?=[\\da-fA-F])'
  // A complete run of one to six hex digits, optionally followed by one space.
  + '|[\\da-fA-F]{1,6}(?![\\da-fA-F]) ?'
  // A non-hex escape such as \:; CR and LF cannot follow the backslash.
  + '|[^\\da-fA-F\\r\\n]'
  + ')';

// CSS Syntax 3's non-ASCII identifier code points. Match supplementary-plane
// characters as UTF-16 pairs so this also works in modes built without /u/.
// https://www.w3.org/TR/css-syntax-3/#non-ascii-ident-code-point
export const NON_ASCII_IDENT_RE =
  '[\\u00b7\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u037d\\u037f-\\u1fff'
  + '\\u200c\\u200d\\u203f\\u2040\\u2070-\\u218f\\u2c00-\\u2fef'
  + '\\u3001-\\ud7ff\\uf900-\\ufdcf\\ufdf0-\\ufffd]'
  + '|[\\ud800-\\udbff][\\udc00-\\udfff]';

const ESCAPABLE_IDENT_RE = (first, rest) =>
  '(?:' + first + '|' + ESCAPE_RE + ')(?:' + rest + '|' + ESCAPE_RE + ')*';

/**
 * Builds a selector name pattern that accepts non-ASCII code points and CSS
 * escapes, without changing the caller's ASCII selector rules.
 *
 * @param {string} first ASCII character class the name may begin with
 * @param {string} rest ASCII character class the remaining characters may use
 */
export const SELECTOR_IDENT_RE = (first, rest) =>
  ESCAPABLE_IDENT_RE(first + '|' + NON_ASCII_IDENT_RE, rest + '|' + NON_ASCII_IDENT_RE);

// CSS preprocessors share these directives. End before the block (or a Stylus
// indentation line) so a dashed name in the header is not parsed as a selector.
export const MODERN_BLOCK_AT_RULE = (hljs, { lineBounded = false } = {}) => ({
  begin: /@(?:view-transition|position-try|font-palette-values)(?!\s*[:(])(?=[\s{]|\/[*/]|$)/,
  beginScope: 'keyword',
  // Indented Stylus treats the next line as the body; Less waits for a delimiter.
  end: lineBounded ? /(?=[{;}\r\n]|$)/ : /(?=[{;}])/,
  contains: [ hljs.C_BLOCK_COMMENT_MODE, hljs.C_LINE_COMMENT_MODE ]
});

// Longest first. A shorter alternative wins if it is listed earlier (`s` before `svmin`).
const CSS_LENGTH_UNITS = [
  'svmin', 'svmax',
  'lvmin', 'lvmax',
  'dvmin', 'dvmax',
  'cqmin', 'cqmax',
  'vmin', 'vmax',
  'dpcm', 'dppx',
  'grad', 'turn',
  'svw', 'svh', 'svi', 'svb',
  'lvw', 'lvh', 'lvi', 'lvb',
  'dvw', 'dvh', 'dvi', 'dvb',
  'cqw', 'cqh', 'cqi', 'cqb',
  'rcap', 'cap',
  'rem', 'rex', 'rch', 'ric', 'rlh',
  'dpi', 'kHz',
  'deg', 'rad',
  'em', 'ex', 'ch', 'ic', 'lh', 'fr',
  'vw', 'vh', 'vi', 'vb',
  'cm', 'mm', 'in', 'pt', 'pc', 'px',
  'Hz', 'ms',
  '%', 's', 'Q'
];

export const MODES = (hljs) => {
  const regex = hljs.regex;
  const CSS_UNIT = regex.optional(regex.either(...CSS_LENGTH_UNITS));

  return {
    IMPORTANT: {
      scope: 'meta',
      begin: '!important'
    },
    BLOCK_COMMENT: hljs.C_BLOCK_COMMENT_MODE,
    HEXCOLOR: {
      scope: 'number',
      begin: /#(([0-9a-fA-F]{3,4})|(([0-9a-fA-F]{2}){3,4}))\b/
    },
    UNICODE_RANGE: {
      scope: 'number',
      begin: /\b[Uu]\+[0-9A-Fa-f][0-9A-Fa-f?]{0,5}(-[0-9A-Fa-f][0-9A-Fa-f]{0,5})?/
    },
    FUNCTION_DISPATCH: {
      className: "built_in",
      begin: /[\w-]+(?=\()/
    },
    // url() and Less data-uri() take a quoted string or an unquoted URL token.
    // The name is scoped here so it is not eaten before FUNCTION_DISPATCH, and
    // the opening parenthesis is consumed but not scoped. Quoted arguments stay
    // real strings, including data-uri's two-string form. An unquoted token may
    // contain commas (data URLs). A comma does not start a token, so it stays
    // plain between data-uri's quoted arguments. The mode also ends at a newline
    // so a missing ')' cannot consume the next rule.
    URL_FUNCTION: {
      begin: [/\b(?:url|data-uri)\b/, /\(/],
      beginScope: { 1: 'built_in' },
      end: /\)|\n/,
      // A missing ')' must not scan into the next rule for a later parenthesis.
      endsWithParent: true,
      contains: [
        hljs.APOS_STRING_MODE,
        hljs.QUOTE_STRING_MODE,
        {
          scope: 'string',
          // Do not start on a brace; that belongs to the surrounding rule.
          begin: /[^)\s,'"{}]/,
          end: /(?=[)\s'"{}])/
        }
      ]
    },
    ATTRIBUTE_SELECTOR_MODE: {
      scope: 'selector-attr',
      begin: /\[/,
      end: /\]/,
      illegal: '$',
      contains: [
        hljs.APOS_STRING_MODE,
        hljs.QUOTE_STRING_MODE
      ]
    },
    CSS_NUMBER_MODE: {
      scope: 'number',
      begin: regex.either(
        regex.concat(hljs.NUMBER_RE, CSS_UNIT),
        // Numbers may drop the leading zero (`.5em`), but not right after a word
        // character (`a.5`), in a Stylus range (`1..5`), or when a name goes on
        // after the digits (`.5column`).
        regex.concat(
          /(?<![\w.])\.\d+(?:[eE][-+]?\d+)?/,
          CSS_UNIT,
          /(?!\d|-*[a-zA-Z_])/
        )
      )
    },
    // Consume identifiers before CSS_NUMBER_MODE can split a digit after '-'.
    // preserve-3d / --gray-500 start at a letter; --3d starts at '--', before
    // the number rule can match the digit.
    CSS_IDENTIFIER: {
      match: /[a-zA-Z_][a-zA-Z0-9_-]*|--[0-9][a-zA-Z0-9_-]*/,
    },
    CSS_VARIABLE: {
      // A dashed identifier can start with another hyphen or a digit after '--'.
      scope: "attr",
      match: /--[A-Za-z0-9_-]+/
    },
    // `from` / `to` keyframe selectors (scoped like CSS does it). Only a whole
    // word whose next token is `{`, `,`, end of line, or the start of a
    // comment. Comment rules already in the grammar consume the comment; do
    // not lex it here. Leave `to right`, `@for $i from 1 through 3`, and
    // `&-leave-to {}` alone.
    KEYFRAME_POSITION: {
      match: [
        /(?:^|[\s,{}])/,
        /(?:from|to)(?=\s*(?:\/\*|\/\/|[{,]|$))/
      ],
      scope: { 2: "selector-tag" }
    }
  };
};

const HTML_TAGS = [
  'a',
  'abbr',
  'address',
  'article',
  'aside',
  'audio',
  'b',
  'blockquote',
  'body',
  'button',
  'canvas',
  'caption',
  'cite',
  'code',
  'dd',
  'del',
  'details',
  'dfn',
  'div',
  'dl',
  'dt',
  'em',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hgroup',
  'html',
  'i',
  'iframe',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'legend',
  'li',
  'main',
  'mark',
  'menu',
  'nav',
  'object',
  'ol',
  'optgroup',
  'option',
  'p',
  'picture',
  'q',
  'quote',
  'samp',
  'section',
  'select',
  'source',
  'span',
  'strong',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'textarea',
  'tfoot',
  'th',
  'thead',
  'time',
  'tr',
  'ul',
  'var',
  'video'
];

const SVG_TAGS = [
  'defs',
  'g',
  'marker',
  'mask',
  'pattern',
  'svg',
  'switch',
  'symbol',
  'feBlend',
  'feColorMatrix',
  'feComponentTransfer',
  'feComposite',
  'feConvolveMatrix',
  'feDiffuseLighting',
  'feDisplacementMap',
  'feFlood',
  'feGaussianBlur',
  'feImage',
  'feMerge',
  'feMorphology',
  'feOffset',
  'feSpecularLighting',
  'feTile',
  'feTurbulence',
  'linearGradient',
  'radialGradient',
  'stop',
  'circle',
  'ellipse',
  'image',
  'line',
  'path',
  'polygon',
  'polyline',
  'rect',
  'text',
  'use',
  'textPath',
  'tspan',
  'foreignObject',
  'clipPath'
];

const FONT_FEATURE_AT_RULES = [
  'annotation',
  'character-variant',
  'font-feature-values',
  'ornaments',
  'styleset',
  'stylistic',
  'swash'
];

// Keep font names and comments in the header rather than treating them as selectors.
export const FONT_FEATURE_AT_RULE = (hljs, { lineBounded = false } = {}) => ({
  begin: hljs.regex.either(
    /@font-feature-values(?=["'])/,
    hljs.regex.concat(
      /@/,
      '(?:' + FONT_FEATURE_AT_RULES.join('|') + ')',
      /(?!\s*[:(])(?=[\s{]|\/\*|$)/
    )
  ),
  beginScope: 'keyword',
  // Only Stylus uses the newline itself to end an indented header.
  end: lineBounded ? /(?=[{;}\r\n]|$)/ : /(?=[{;}])/,
  contains: [
    hljs.QUOTE_STRING_MODE,
    hljs.APOS_STRING_MODE,
    hljs.C_BLOCK_COMMENT_MODE,
    hljs.C_LINE_COMMENT_MODE
  ]
});

export const TAGS = [
  ...HTML_TAGS,
  ...SVG_TAGS,
];

// Root and limit selectors live in the @scope prelude, not in a declaration.
export const SCOPE_AT_RULE = (hljs, modes, {
  lineComments = false,
  selectorInterpolation,
  scssInterpolation = false
} = {}) => {
  const regex = hljs.regex;
  const comments = lineComments
    ? [ hljs.C_BLOCK_COMMENT_MODE, hljs.C_LINE_COMMENT_MODE ]
    : [ hljs.C_BLOCK_COMMENT_MODE ];
  const ident = SELECTOR_IDENT_RE('[a-zA-Z_-]', '[a-zA-Z0-9_-]');
  const id = SELECTOR_IDENT_RE('[a-zA-Z0-9_-]', '[a-zA-Z0-9_-]');
  const selectorTokens = [
    ...comments,
    modes.ATTRIBUTE_SELECTOR_MODE,
    ...(selectorInterpolation ? [selectorInterpolation] : []),
    { match: regex.concat(/\./, ident), scope: 'selector-class' },
    { match: regex.concat(/#/, id), scope: 'selector-id' },
    {
      match: regex.concat(/::?/, '(?:' + PSEUDO_SELECTORS.join('|') + ')', /(?![\w-])/),
      scope: 'selector-pseudo'
    }
  ];
  // Functional pseudos can have non-selector arguments (e.g. :lang(tr)).
  const nestedParens = {
    begin: /\(/,
    end: /\)/,
    contains: [ ...selectorTokens, 'self' ]
  };
  const typeIdent = SELECTOR_IDENT_RE('[a-zA-Z_\\u0080-\\uffff-]', '[a-zA-Z0-9_\\u0080-\\uffff-]');
  /** @type {import("highlight.js").Mode} */
  const selectorGroup = {
    begin: /\(/,
    end: /\)/,
    keywords: {
      // Include a namespace separator in the token so its prefix stays plain.
      $pattern: regex.concat(typeIdent, regex.optional(/\|(?!\|)/)),
      'selector-tag': TAGS
    },
    contains: [ ...selectorTokens, nestedParens ]
  };
  if (scssInterpolation) {
    // Keep dynamic selector groups on the original path. Quoted text and
    // comments may contain parentheses or a literal interpolation opener.
    const markers = /\\[\s\S]|\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|#\{|[(){};]/g;
    selectorGroup['on:begin'] = (match, response) => {
      markers.lastIndex = match.index + match[0].length;
      let depth = 1;
      let marker;
      while ((marker = markers.exec(match.input))) {
        const token = marker[0];
        if (token === '#{' || token === '{' || token === '}' || token === ';') break;
        if (token === '(') depth++;
        if (token === ')' && --depth === 0) return;
      }
      // An interpolated or incomplete group keeps its previous markup.
      response.ignoreMatch();
    };
  }
  return {
    // Less may use this name for a variable, a ruleset call, or a map lookup.
    begin: /@scope(?!\s*(?::|\[|\(\s*\)))(?=[\s({]|\/\*|$)/,
    beginScope: 'keyword',
    end: /(?=[{};])/,
    keywords: { $pattern: /[a-z-]+/, keyword: 'to' },
    contains: [ ...comments, selectorGroup, ...(scssInterpolation ? [nestedParens] : []) ]
  };
};

// Sorting, then reversing makes sure longer attributes/elements like
// `font-weight` are matched fully instead of getting false positives on say `font`

export const MEDIA_FEATURES = [
  'any-hover',
  'any-pointer',
  'aspect-ratio',
  'color',
  'color-gamut',
  'color-index',
  'device-aspect-ratio',
  'device-height',
  'device-width',
  'display-mode',
  'dynamic-range',
  'forced-colors',
  'grid',
  'height',
  'hover',
  'inverted-colors',
  'monochrome',
  'orientation',
  'overflow-block',
  'overflow-inline',
  'pointer',
  'prefers-color-scheme',
  'prefers-contrast',
  'prefers-reduced-data',
  'prefers-reduced-motion',
  'prefers-reduced-transparency',
  'resolution',
  'scan',
  'scripting',
  'update',
  'video-dynamic-range',
  'width',
  // TODO: find a better solution?
  'min-width',
  'max-width',
  'min-height',
  'max-height'
].sort().reverse();

// https://developer.mozilla.org/en-US/docs/Web/CSS/Pseudo-classes
export const PSEUDO_CLASSES = [
  'active',
  'any-link',
  'blank',
  'checked',
  'current',
  'default',
  'defined',
  'dir', // dir()
  'disabled',
  'drop',
  'empty',
  'enabled',
  'first',
  'first-child',
  'first-of-type',
  'fullscreen',
  'future',
  'focus',
  'focus-visible',
  'focus-within',
  'has', // has()
  'host', // host or host()
  'host-context', // host-context()
  'hover',
  'indeterminate',
  'in-range',
  'invalid',
  'is', // is()
  'lang', // lang()
  'last-child',
  'last-of-type',
  'left',
  'link',
  'local-link',
  'not', // not()
  'nth-child', // nth-child()
  'nth-col', // nth-col()
  'nth-last-child', // nth-last-child()
  'nth-last-col', // nth-last-col()
  'nth-last-of-type', //nth-last-of-type()
  'nth-of-type', //nth-of-type()
  'only-child',
  'only-of-type',
  'optional',
  'out-of-range',
  'past',
  'placeholder-shown',
  'read-only',
  'read-write',
  'required',
  'right',
  'root',
  'scope',
  'target',
  'target-within',
  'user-invalid',
  'valid',
  'visited',
  'where' // where()
].sort().reverse();

const DETAIL_AND_FORM_CONTROL_PSEUDO_ELEMENTS = [
  'checkmark',
  'details-content',
  'file-selector-button',
  'picker',
  'picker-icon'
];

// https://developer.mozilla.org/en-US/docs/Web/CSS/Pseudo-elements
export const PSEUDO_ELEMENTS = [
  ...DETAIL_AND_FORM_CONTROL_PSEUDO_ELEMENTS,
  'after',
  'backdrop',
  'before',
  'cue',
  'cue-region',
  'first-letter',
  'first-line',
  'grammar-error',
  'highlight',
  'marker',
  'part',
  'placeholder',
  'search-text',
  'selection',
  'slotted',
  'spelling-error',
  'target-text',
  'view-transition',
  'view-transition-group',
  'view-transition-group-children',
  'view-transition-image-pair',
  'view-transition-old',
  'view-transition-new',
].sort().reverse();

export const ATTRIBUTES = [
  'accent-color',
  'align-content',
  'align-items',
  'align-self',
  'alignment-baseline',
  'all',
  'anchor-name',
  'anchor-scope',
  'animation',
  'animation-composition',
  'animation-delay',
  'animation-direction',
  'animation-duration',
  'animation-fill-mode',
  'animation-iteration-count',
  'animation-name',
  'animation-play-state',
  'animation-range',
  'animation-range-end',
  'animation-range-start',
  'animation-timeline',
  'animation-timing-function',
  'appearance',
  'aspect-ratio',
  'backdrop-filter',
  'backface-visibility',
  'background',
  'background-attachment',
  'background-blend-mode',
  'background-clip',
  'background-color',
  'background-image',
  'background-origin',
  'background-position',
  'background-position-x',
  'background-position-y',
  'background-repeat',
  'background-size',
  'baseline-shift',
  'block-size',
  'border',
  'border-block',
  'border-block-color',
  'border-block-end',
  'border-block-end-color',
  'border-block-end-style',
  'border-block-end-width',
  'border-block-start',
  'border-block-start-color',
  'border-block-start-style',
  'border-block-start-width',
  'border-block-style',
  'border-block-width',
  'border-bottom',
  'border-bottom-color',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'border-bottom-style',
  'border-bottom-width',
  'border-collapse',
  'border-color',
  'border-end-end-radius',
  'border-end-start-radius',
  'border-image',
  'border-image-outset',
  'border-image-repeat',
  'border-image-slice',
  'border-image-source',
  'border-image-width',
  'border-inline',
  'border-inline-color',
  'border-inline-end',
  'border-inline-end-color',
  'border-inline-end-style',
  'border-inline-end-width',
  'border-inline-start',
  'border-inline-start-color',
  'border-inline-start-style',
  'border-inline-start-width',
  'border-inline-style',
  'border-inline-width',
  'border-left',
  'border-left-color',
  'border-left-style',
  'border-left-width',
  'border-radius',
  'border-right',
  'border-right-color',
  'border-right-style',
  'border-right-width',
  'border-spacing',
  'border-start-end-radius',
  'border-start-start-radius',
  'border-style',
  'border-top',
  'border-top-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-top-style',
  'border-top-width',
  'border-width',
  'bottom',
  'box-align',
  'box-decoration-break',
  'box-direction',
  'box-flex',
  'box-flex-group',
  'box-lines',
  'box-ordinal-group',
  'box-orient',
  'box-pack',
  'box-shadow',
  'box-sizing',
  'break-after',
  'break-before',
  'break-inside',
  'caption-side',
  'caret-color',
  'clear',
  'clip',
  'clip-path',
  'clip-rule',
  'color',
  'color-interpolation',
  'color-interpolation-filters',
  'color-profile',
  'color-rendering',
  'color-scheme',
  'column-count',
  'column-fill',
  'column-gap',
  'column-rule',
  'column-rule-color',
  'column-rule-style',
  'column-rule-width',
  'column-span',
  'column-width',
  'columns',
  'contain',
  'contain-intrinsic-block-size',
  'contain-intrinsic-height',
  'contain-intrinsic-inline-size',
  'contain-intrinsic-size',
  'contain-intrinsic-width',
  'container',
  'container-name',
  'container-type',
  'content',
  'content-visibility',
  'corner-bottom-left-shape',
  'corner-bottom-right-shape',
  'corner-shape',
  'corner-top-left-shape',
  'corner-top-right-shape',
  'counter-increment',
  'counter-reset',
  'counter-set',
  'cue',
  'cue-after',
  'cue-before',
  'cursor',
  'cx',
  'cy',
  'direction',
  'display',
  'dominant-baseline',
  'empty-cells',
  'enable-background',
  'field-sizing',
  'fill',
  'fill-opacity',
  'fill-rule',
  'filter',
  'flex',
  'flex-basis',
  'flex-direction',
  'flex-flow',
  'flex-grow',
  'flex-shrink',
  'flex-wrap',
  'float',
  'flood-color',
  'flood-opacity',
  'flow',
  'font',
  'font-display',
  'font-family',
  'font-feature-settings',
  'font-kerning',
  'font-language-override',
  'font-optical-sizing',
  'font-palette',
  'font-size',
  'font-size-adjust',
  'font-smooth',
  'font-smoothing',
  'font-stretch',
  'font-style',
  'font-synthesis',
  'font-synthesis-position',
  'font-synthesis-small-caps',
  'font-synthesis-style',
  'font-synthesis-weight',
  'font-variant',
  'font-variant-alternates',
  'font-variant-caps',
  'font-variant-east-asian',
  'font-variant-emoji',
  'font-variant-ligatures',
  'font-variant-numeric',
  'font-variant-position',
  'font-variation-settings',
  'font-weight',
  'forced-color-adjust',
  'gap',
  'glyph-orientation-horizontal',
  'glyph-orientation-vertical',
  'grid',
  'grid-area',
  'grid-auto-columns',
  'grid-auto-flow',
  'grid-auto-rows',
  'grid-column',
  'grid-column-end',
  'grid-column-start',
  'grid-gap',
  'grid-row',
  'grid-row-end',
  'grid-row-start',
  'grid-template',
  'grid-template-areas',
  'grid-template-columns',
  'grid-template-rows',
  'hanging-punctuation',
  'height',
  'hyphenate-character',
  'hyphenate-limit-chars',
  'hyphens',
  'icon',
  'image-orientation',
  'image-rendering',
  'image-resolution',
  'ime-mode',
  'initial-letter',
  'initial-letter-align',
  'inline-size',
  'inset',
  'inset-area',
  'inset-block',
  'inset-block-end',
  'inset-block-start',
  'inset-inline',
  'inset-inline-end',
  'inset-inline-start',
  'isolation',
  'justify-content',
  'justify-items',
  'justify-self',
  'kerning',
  'left',
  'letter-spacing',
  'lighting-color',
  'line-break',
  'line-height',
  'line-height-step',
  'list-style',
  'list-style-image',
  'list-style-position',
  'list-style-type',
  'margin',
  'margin-block',
  'margin-block-end',
  'margin-block-start',
  'margin-bottom',
  'margin-inline',
  'margin-inline-end',
  'margin-inline-start',
  'margin-left',
  'margin-right',
  'margin-top',
  'margin-trim',
  'marker',
  'marker-end',
  'marker-mid',
  'marker-start',
  'marks',
  'mask',
  'mask-border',
  'mask-border-mode',
  'mask-border-outset',
  'mask-border-repeat',
  'mask-border-slice',
  'mask-border-source',
  'mask-border-width',
  'mask-clip',
  'mask-composite',
  'mask-image',
  'mask-mode',
  'mask-origin',
  'mask-position',
  'mask-repeat',
  'mask-size',
  'mask-type',
  'masonry-auto-flow',
  'math-depth',
  'math-shift',
  'math-style',
  'max-block-size',
  'max-height',
  'max-inline-size',
  'max-width',
  'min-block-size',
  'min-height',
  'min-inline-size',
  'min-width',
  'mix-blend-mode',
  'nav-down',
  'nav-index',
  'nav-left',
  'nav-right',
  'nav-up',
  'none',
  'normal',
  'object-fit',
  'object-position',
  'offset',
  'offset-anchor',
  'offset-distance',
  'offset-path',
  'offset-position',
  'offset-rotate',
  'opacity',
  'order',
  'orphans',
  'outline',
  'outline-color',
  'outline-offset',
  'outline-style',
  'outline-width',
  'overflow',
  'overflow-anchor',
  'overflow-block',
  'overflow-clip-margin',
  'overflow-inline',
  'overflow-wrap',
  'overflow-x',
  'overflow-y',
  'overlay',
  'overscroll-behavior',
  'overscroll-behavior-block',
  'overscroll-behavior-inline',
  'overscroll-behavior-x',
  'overscroll-behavior-y',
  'padding',
  'padding-block',
  'padding-block-end',
  'padding-block-start',
  'padding-bottom',
  'padding-inline',
  'padding-inline-end',
  'padding-inline-start',
  'padding-left',
  'padding-right',
  'padding-top',
  'page',
  'page-break-after',
  'page-break-before',
  'page-break-inside',
  'paint-order',
  'pause',
  'pause-after',
  'pause-before',
  'perspective',
  'perspective-origin',
  'place-content',
  'place-items',
  'place-self',
  'pointer-events',
  'position',
  'position-anchor',
  'position-area',
  'position-try',
  'position-try-fallbacks',
  'position-try-order',
  'position-visibility',
  'print-color-adjust',
  'quotes',
  'r',
  'resize',
  'rest',
  'rest-after',
  'rest-before',
  'right',
  'rotate',
  'row-gap',
  'ruby-align',
  'ruby-position',
  'scale',
  'scroll-behavior',
  'scroll-margin',
  'scroll-margin-block',
  'scroll-margin-block-end',
  'scroll-margin-block-start',
  'scroll-margin-bottom',
  'scroll-margin-inline',
  'scroll-margin-inline-end',
  'scroll-margin-inline-start',
  'scroll-margin-left',
  'scroll-margin-right',
  'scroll-margin-top',
  'scroll-padding',
  'scroll-padding-block',
  'scroll-padding-block-end',
  'scroll-padding-block-start',
  'scroll-padding-bottom',
  'scroll-padding-inline',
  'scroll-padding-inline-end',
  'scroll-padding-inline-start',
  'scroll-padding-left',
  'scroll-padding-right',
  'scroll-padding-top',
  'scroll-snap-align',
  'scroll-snap-stop',
  'scroll-snap-type',
  'scroll-timeline',
  'scroll-timeline-axis',
  'scroll-timeline-name',
  'scrollbar-color',
  'scrollbar-gutter',
  'scrollbar-width',
  'shape-image-threshold',
  'shape-margin',
  'shape-outside',
  'shape-rendering',
  'speak',
  'speak-as',
  'src', // @font-face
  'stop-color',
  'stop-opacity',
  'stroke',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-opacity',
  'stroke-width',
  'tab-size',
  'table-layout',
  'text-align',
  'text-align-all',
  'text-align-last',
  'text-anchor',
  'text-combine-upright',
  'text-decoration',
  'text-decoration-color',
  'text-decoration-line',
  'text-decoration-skip',
  'text-decoration-skip-ink',
  'text-decoration-style',
  'text-decoration-thickness',
  'text-emphasis',
  'text-emphasis-color',
  'text-emphasis-position',
  'text-emphasis-style',
  'text-indent',
  'text-justify',
  'text-orientation',
  'text-overflow',
  'text-rendering',
  'text-shadow',
  'text-size-adjust',
  'text-transform',
  'text-underline-offset',
  'text-underline-position',
  'text-wrap',
  'text-wrap-mode',
  'text-wrap-style',
  'timeline-scope',
  'top',
  'touch-action',
  'transform',
  'transform-box',
  'transform-origin',
  'transform-style',
  'transition',
  'transition-behavior',
  'transition-delay',
  'transition-duration',
  'transition-property',
  'transition-timing-function',
  'translate',
  'unicode-bidi',
  'unicode-range',
  'user-modify',
  'user-select',
  'vector-effect',
  'vertical-align',
  'view-timeline',
  'view-timeline-axis',
  'view-timeline-inset',
  'view-timeline-name',
  'view-transition-class',
  'view-transition-group',
  'view-transition-name',
  'view-transition-scope',
  'visibility',
  'voice-balance',
  'voice-duration',
  'voice-family',
  'voice-pitch',
  'voice-range',
  'voice-rate',
  'voice-stress',
  'voice-volume',
  'white-space',
  'white-space-collapse',
  'widows',
  'width',
  'will-change',
  'word-break',
  'word-spacing',
  'word-wrap',
  'writing-mode',
  'x',
  'y',
  'z-index',
  'zoom'
].sort().reverse();

const COUNTER_STYLE_DESCRIPTORS = [
  'additive-symbols', 'fallback', 'negative', 'pad', 'prefix',
  'range', 'speak-as', 'suffix', 'symbols', 'system'
];

export const COUNTER_STYLE_AT_RULE = (hljs, modes, { lineComments = false } = {}) => {
  const regex = hljs.regex;
  const comments = lineComments
    ? [ hljs.C_BLOCK_COMMENT_MODE, hljs.C_LINE_COMMENT_MODE ]
    : [ hljs.C_BLOCK_COMMENT_MODE ];
  const trivia = /(?:[\t\n\f\r ]|\/\*(?:[^*]|\*(?!\/))*\*\/)/;
  const ident = ESCAPABLE_IDENT_RE('[a-zA-Z_\\u0080-\\uffff-]', '[a-zA-Z0-9_\\u0080-\\uffff-]');
  const values = [
    ...comments,
    hljs.QUOTE_STRING_MODE,
    hljs.APOS_STRING_MODE,
    modes.CSS_NUMBER_MODE,
    modes.FUNCTION_DISPATCH
  ];
  const parameters = {
    begin: /\(/,
    end: /\)/,
    contains: [ ...values, 'self' ]
  };
  return {
    begin: regex.concat(
      /@counter-style/,
      regex.lookahead(regex.concat(trivia, '+', ident, trivia, '*', /\{/))
    ),
    beginScope: 'keyword',
    end: /\}/,
    contains: [
      ...comments,
      {
        begin: [
          /(?:^|[\s;{])/,
          regex.either(...COUNTER_STYLE_DESCRIPTORS),
          regex.lookahead(regex.concat(trivia, '*', /:/))
        ],
        beginScope: { 2: 'attribute' },
        end: /(?=[;}])/,
        contains: [ ...values, parameters ]
      }
    ]
  };
};

// some grammars use them all as a single group
export const PSEUDO_SELECTORS = PSEUDO_CLASSES.concat(PSEUDO_ELEMENTS).sort().reverse();

export const STATE_PSEUDO_CLASS_PATTERN = '(?:modal|open|popover-open)(?![\\w-])|state(?=\\()';
// Consume a custom declaration's colon before trying a state selector.
export const ADJACENT_STATE_VALUE_COLON = ':(?=' + STATE_PSEUDO_CLASS_PATTERN + ')';
export const PSEUDO_CLASS_RE = PSEUDO_CLASSES.join('|') + '|' + STATE_PSEUDO_CLASS_PATTERN;
export const PSEUDO_SELECTOR_RE = PSEUDO_SELECTORS.join('|') + '|' + STATE_PSEUDO_CLASS_PATTERN;
