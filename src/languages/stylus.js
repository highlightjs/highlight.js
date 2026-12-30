/*
Language: Stylus
Author: Bryant Williams <b.n.williams@gmail.com>
Description: Stylus is an expressive, robust, feature-rich CSS language built for nodejs.
Website: https://github.com/stylus/stylus
Category: css, web
*/

import * as css from "./lib/css-shared.js";

/** @type LanguageFn */
export default function(hljs) {
  const modes = css.MODES(hljs);
  const { concat, either, lookahead } = hljs.regex;
  const trivia = /(?:\s|\/\*(?:[^*]|\*(?!\/))*\*\/|\/\/[^\r\n]*(?=[\r\n]))/;
  const block = lookahead(concat(trivia, '*', /\{/));

  const AT_MODIFIERS = "and or not only";
  const VARIABLE = {
    className: 'variable',
    begin: '\\$' + hljs.IDENT_RE
  };

  const PROPERTY_VALUE_MODES = [
    modes.HEXCOLOR,
    VARIABLE,
    hljs.APOS_STRING_MODE,
    hljs.QUOTE_STRING_MODE,
    modes.CSS_NUMBER_MODE,
    hljs.C_BLOCK_COMMENT_MODE,
    hljs.C_LINE_COMMENT_MODE,
    modes.IMPORTANT,
    modes.URL_FUNCTION,
    modes.FUNCTION_DISPATCH,
    // property values only; not @media or top-level numbers
    modes.CSS_IDENTIFIER
  ];

  const CUSTOM_PROPERTY_PARENS = {
    begin: /\(/,
    end: /\)/,
    contains: [ 'self', modes.CSS_VARIABLE, ...PROPERTY_VALUE_MODES ]
  };

  const AT_KEYWORDS = [
    'charset',
    'css',
    'debug',
    'extend',
    'font-face',
    'for',
    'import',
    'include',
    'media',
    'mixin',
    'page',
    'supports',
    'warn',
    'while'
  ];

  const regex = hljs.regex;
  const SELECTOR_IDENT_RE = css.SELECTOR_IDENT_RE('[a-zA-Z]', '[a-zA-Z0-9_-]');
  const LOOKAHEAD_TAG_END = /(?=[.\s\n[:,(])/;
  const TAG_RE = regex.either(...css.TAGS);

  const SELECTOR = (sigil, scope, boundary = '') => ({
    scope,
    begin: regex.concat(sigil, SELECTOR_IDENT_RE, boundary)
  });
  const TAG_SELECTOR = {
    scope: 'selector-tag',
    begin: regex.concat(/\b/, TAG_RE, LOOKAHEAD_TAG_END)
  };
  // Inside a compact chain, `>`, `+`, `~`, and `{` are legal followers, so the
  // top-level lookahead would miss `:hover` and `::before`.
  const COMPACT_PSEUDO = (sigil, names) => ({
    scope: 'selector-pseudo',
    begin: regex.concat(sigil, regex.either(...names))
  });

  const COMPACT_SELECTOR = {
    variants: [
      {
        // Keep the existing braced path for class- and ID-led chains.
        begin: regex.concat(
          /^[ \t]*[.#]/,
          /(?=[A-Za-z_\\-][^>\n+~{]*[>+~][^{\n]*{)/
        )
      },
      {
        // Without a brace, require a leading class next to the combinator
        // and a body on the next, more deeply indented line.
        begin: concat(
          /^([ \t]*)\./,
          lookahead(concat(
            SELECTOR_IDENT_RE,
            // \1 names the indent capture in the complete begin expression.
            '[>+~][ \\t]*(?=[.#*:_A-Za-z\\\\]|\\[)[^{};\\n]*\\n\\1[ \\t]+\\S'
          ))
        )
      }
    ],
    returnBegin: true,
    // Quoted attribute values and comments may themselves contain a brace.
    // End on the header line even when such a brace wasn't a block opener.
    end: /(?={)|$/,
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      SELECTOR(/\./, 'selector-class'),
      SELECTOR(/#/, 'selector-id'),
      {
        scope: 'selector-tag',
        match: regex.concat(/\b/, TAG_RE, /\b/)
      },
      COMPACT_PSEUDO(/&?:/, css.PSEUDO_CLASSES),
      COMPACT_PSEUDO(/&?:/, [css.STATE_PSEUDO_CLASS_PATTERN]),
      COMPACT_PSEUDO(/&?::?/, css.PSEUDO_ELEMENTS),
      modes.ATTRIBUTE_SELECTOR_MODE
    ]
  };

  // illegals
  const ILLEGAL = [
    '\\?',
    '(\\bReturn\\b)', // monkey
    '(\\bEnd\\b)', // monkey
    '(\\bend\\b)', // vbscript
    '(\\bdef\\b)', // gradle
    ';', // a whole lot of languages
    '#\\s', // markdown
    '\\*\\s', // markdown
    '===\\s', // markdown
    '\\|',
    '%' // prolog
  ];

  return {
    name: 'Stylus',
    aliases: [ 'styl' ],
    case_insensitive: false,
    keywords: 'if else for in',
    illegal: '(' + ILLEGAL.join('|') + ')',
    contains: [

      // strings
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,

      // comments
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,

      css.FONT_FEATURE_AT_RULE(hljs, { lineBounded: true }),

      // A namespace prefix can also be a tag name; keep it in the prelude.
      {
        begin: /@namespace(?=[ \t"'\n]|\/[*/]|$)/,
        beginScope: 'keyword',
        end: /;|(?=\n|$)/,
        contains: [
          hljs.QUOTE_STRING_MODE,
          hljs.APOS_STRING_MODE,
          hljs.C_BLOCK_COMMENT_MODE,
          hljs.C_LINE_COMMENT_MODE,
          modes.URL_FUNCTION
        ]
      },

      COMPACT_SELECTOR,

      // hex colors
      modes.HEXCOLOR,

      SELECTOR(/\./, 'selector-class', LOOKAHEAD_TAG_END),
      SELECTOR(/#/, 'selector-id', LOOKAHEAD_TAG_END),
      TAG_SELECTOR,

      // keyframe positions
      modes.KEYFRAME_POSITION,

      // psuedo selectors
      {
        scope: 'selector-pseudo',
        variants: [
          { begin: regex.concat(/&?:/, regex.either(...css.PSEUDO_CLASSES), LOOKAHEAD_TAG_END) },
          {
            begin: regex.concat(/&?:/, regex.either(css.STATE_PSEUDO_CLASS_PATTERN), /(?=[.#\s[:,(])/),
            'on:begin': (match, response) => {
              // Inspect only the preceding name, not the rest of the line.
              const input = match.input;
              let end = match.index;
              while (input[end - 1] === ' ' || input[end - 1] === '\t') end--;
              let start = end;
              while (start > 0 && /[a-zA-Z0-9_-]/.test(input[start - 1])) start--;
              const prefix = input[start - 1];
              if (end - start > 2 && input.startsWith('--', start)
                && prefix !== '.' && prefix !== '#' && prefix !== '\\') {
                response.ignoreMatch();
              }
            }
          }
        ]
      },
      {
        className: 'selector-pseudo',
        begin: regex.concat(/&?::?/, regex.either(...css.PSEUDO_ELEMENTS), LOOKAHEAD_TAG_END)
      },

      {
        match: /@property(?=\s+--)/,
        scope: 'keyword'
      },

      modes.ATTRIBUTE_SELECTOR_MODE,

      {
        // The first query may start on the next line; only scope the keyword.
        begin: [
          /@media\b/,
          /(?:[ \t]*\n)?/
        ],
        beginScope: { 1: 'keyword' },
        starts: {
          // An indented body need not have an opening brace.
          end: /[{;}\n]/,
          keywords: {
            $pattern: /[a-z-]+/,
            keyword: AT_MODIFIERS,
            attribute: css.MEDIA_FEATURES
          },
          contains: [
            // Stylus joins a query across these line breaks before parsing.
            {
              match: /[,(:\\][ \t]*\n|\n(?=[ \t]*[,)])/,
              skip: true
            },
            {
              // Comments may follow a continuation marker before the newline.
              begin: /[,(:](?=[ \t]*\/[*/])/,
              end: /\n|(?=[^ \t])/,
              contains: [ hljs.C_BLOCK_COMMENT_MODE, hljs.C_LINE_COMMENT_MODE ]
            },
            hljs.C_BLOCK_COMMENT_MODE,
            hljs.C_LINE_COMMENT_MODE,
            modes.CSS_NUMBER_MODE
          ]
        }
      },

      {
        scope: 'keyword',
        begin: /@container(?=[\s(]|\/\*|$)/,
        starts: {
          // Indentation can begin the body without an opening brace.
          end: /[{;}\r\n]/,
          keywords: {
            $pattern: /[a-z-]+/,
            keyword: AT_MODIFIERS,
            attribute: css.MEDIA_FEATURES
          },
          contains: [
            hljs.C_BLOCK_COMMENT_MODE,
            hljs.C_LINE_COMMENT_MODE,
            hljs.QUOTE_STRING_MODE,
            hljs.APOS_STRING_MODE,
            modes.CSS_NUMBER_MODE,
            modes.FUNCTION_DISPATCH
          ]
        }
      },

      // @keyframes / @layer: scope only the keyword, then park the prelude (the
      // name, any comments, variables) in a sub-mode so a name that collides
      // with a CSS property (e.g. `@keyframes animation`) is not captured by
      // the top-level attribute rule. `end` stops at `{`, `;`, or a newline --
      // the newline is load-bearing because Stylus allows a brace-less keyframe
      // body on the following line (see test/markup/stylus/keyframes.txt).
      {
        scope: 'keyword',
        begin: /@(?:(?:-(?:o|moz|ms|webkit)-)?keyframes\b|layer(?=[\s;{]|\/\*|$))/,
        starts: {
          end: /[{;\n]/,
          // The name alone is not a useful signal; keep the prelude unscoped.
          contains: [
            hljs.C_LINE_COMMENT_MODE,
            hljs.C_BLOCK_COMMENT_MODE,
            VARIABLE,
            hljs.QUOTE_STRING_MODE,
            hljs.APOS_STRING_MODE,
            modes.CSS_VARIABLE
          ]
        }
      },

      {
        match: /@starting-style(?=[\s{]|\/[*/]|$)/,
        scope: 'keyword'
      },

      // @ keywords
      {
        className: 'keyword',
        begin: '\@((-(o|moz|ms|webkit)-)?(' + AT_KEYWORDS.join('|') + '))\\b'
      },

      // In braced descriptor blocks a semicolon terminates a declaration.
      // Outside them it remains invalid Stylus syntax.
      {
        begin: either(
          concat(/@view-transition/, block),
          concat(/@font-palette-values/, lookahead(concat(trivia, '+', /--[\w-]+/, block)))
        ),
        beginScope: 'keyword',
        end: /\}/,
        illegal: /;/,
        contains: [
          hljs.C_BLOCK_COMMENT_MODE,
          hljs.C_LINE_COMMENT_MODE,
          {
            begin: /\b(?:navigation|types|font-family|base-palette|override-colors)(?=[ \t]*:)/,
            beginScope: 'attribute',
            end: /;|(?=\})/,
            contains: [
              hljs.C_BLOCK_COMMENT_MODE,
              hljs.QUOTE_STRING_MODE,
              hljs.APOS_STRING_MODE,
              VARIABLE,
              modes.CSS_NUMBER_MODE,
              modes.HEXCOLOR,
              modes.FUNCTION_DISPATCH
            ]
          }
        ]
      },
      css.MODERN_BLOCK_AT_RULE(hljs, { lineBounded: true }),

      // variables
      VARIABLE,

      css.COUNTER_STYLE_AT_RULE(hljs, modes, { lineComments: true }),
      {
        match: /@counter-style(?=[ \t]+[A-Za-z_\u0080-\uFFFF-])/,
        scope: 'keyword'
      },

      // dimension
      modes.CSS_NUMBER_MODE,
      // After the number, so that `.5em` stays one and only `.5column` gets here.
      SELECTOR(/\.\d+/, 'selector-class', LOOKAHEAD_TAG_END),

      // functions
      //  - only from beginning of line + whitespace
      {
        className: 'function',
        begin: '^[a-zA-Z][a-zA-Z0-9_\-]*\\(.*\\)',
        illegal: '[\\n]',
        returnBegin: true,
        contains: [
          {
            className: 'title',
            begin: '\\b[a-zA-Z][a-zA-Z0-9_\-]*'
          },
          {
            className: 'params',
            begin: /\(/,
            end: /\)/,
            contains: [
              modes.HEXCOLOR,
              VARIABLE,
              hljs.APOS_STRING_MODE,
              modes.CSS_NUMBER_MODE,
              modes.UNICODE_RANGE,
              hljs.QUOTE_STRING_MODE
            ]
          }
        ]
      },

      // Custom property declarations have a value, unlike bare references.
      // In Stylus, a function-valued declaration can omit the colon.
      {
        scope: 'attr',
        begin: hljs.regex.concat(modes.CSS_VARIABLE.match, /(?=[ \t]*:|[ \t]+[\w-]+\()/),
        starts: {
          end: /;|$|(?=})/,
          contains: [
            CUSTOM_PROPERTY_PARENS,
            modes.CSS_VARIABLE,
            ...PROPERTY_VALUE_MODES
          ]
        }
      },
      modes.CSS_VARIABLE,

      // attributes
      //  - only from beginning of line + whitespace
      //  - must have whitespace after it
      {
        scope: 'attribute',
        begin: '\\b(' + css.ATTRIBUTES.join('|') + ')\\b',
        starts: {
          // value container
          end: /;|$|(?=})/,
          contains: PROPERTY_VALUE_MODES,
          illegal: /\./
        }
      },
      modes.FUNCTION_DISPATCH
    ]
  };
}
