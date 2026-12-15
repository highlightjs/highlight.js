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

  const LOOKAHEAD_TAG_END = '(?=[.\\s\\n[:,(])';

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

      // hex colors
      modes.HEXCOLOR,

      // class tag
      {
        begin: '\\.' + css.SELECTOR_IDENT_RE('[a-zA-Z]', '[a-zA-Z0-9_-]') + LOOKAHEAD_TAG_END,
        className: 'selector-class'
      },

      // id tag
      {
        begin: '#' + css.SELECTOR_IDENT_RE('[a-zA-Z]', '[a-zA-Z0-9_-]') + LOOKAHEAD_TAG_END,
        className: 'selector-id'
      },

      // tags
      {
        begin: '\\b(' + css.TAGS.join('|') + ')' + LOOKAHEAD_TAG_END,
        className: 'selector-tag'
      },

      // keyframe positions
      modes.KEYFRAME_POSITION,

      // psuedo selectors
      {
        className: 'selector-pseudo',
        begin: '&?:(' + css.PSEUDO_CLASSES.join('|') + ')' + LOOKAHEAD_TAG_END
      },
      {
        className: 'selector-pseudo',
        begin: '&?:(:)?(' + css.PSEUDO_ELEMENTS.join('|') + ')' + LOOKAHEAD_TAG_END
      },

      {
        match: /@property(?=\s+--)/,
        scope: 'keyword'
      },

      modes.ATTRIBUTE_SELECTOR_MODE,

      {
        className: "keyword",
        begin: /@media/,
        starts: {
          end: /[{;}]/,
          keywords: {
            $pattern: /[a-z-]+/,
            keyword: AT_MODIFIERS,
            attribute: css.MEDIA_FEATURES.join(" ")
          },
          contains: [ modes.CSS_NUMBER_MODE ]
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
          // the name alone is not a useful signal -- keep the prelude at
          // relevance 0 so the at-rule scores once (the keyword), matching the
          // other at-rules and not skewing auto-detection
          relevance: 0,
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

      // @ keywords
      {
        className: 'keyword',
        begin: '\@((-(o|moz|ms|webkit)-)?(' + AT_KEYWORDS.join('|') + '))\\b'
      },

      // In braced descriptor blocks a semicolon terminates a declaration.
      // Outside them it remains illegal for Stylus auto-detection.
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

      // css variables
      modes.CSS_VARIABLE,

      // attributes
      //  - only from beginning of line + whitespace
      //  - must have whitespace after it
      {
        className: 'attribute',
        begin: '\\b(' + css.ATTRIBUTES.join('|') + ')\\b',
        starts: {
          // value container
          end: /;|$/,
          contains: [
            modes.HEXCOLOR,
            VARIABLE,
            hljs.APOS_STRING_MODE,
            hljs.QUOTE_STRING_MODE,
            modes.CSS_NUMBER_MODE,
            hljs.C_BLOCK_COMMENT_MODE,
            modes.IMPORTANT,
            modes.URL_FUNCTION,
            modes.FUNCTION_DISPATCH,
            // property values only; not @media or top-level numbers
            modes.CSS_IDENTIFIER
          ],
          illegal: /\./,
          relevance: 0
        }
      },
      modes.FUNCTION_DISPATCH
    ]
  };
}
