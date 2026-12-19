/*
Language: CSS
Category: common, css, web
Website: https://developer.mozilla.org/en-US/docs/Web/CSS
*/

// @ts-ignore
import * as css from "./lib/css-shared.js";

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const modes = css.MODES(hljs);
  const VENDOR_PREFIX = { begin: /-(webkit|moz|ms|o)-(?=[a-z])/ };
  const AT_MODIFIERS = "and or not only";
  const AT_PROPERTY_RE = /@-?\w[\w]*(-\w+)*/; // @-webkit-keyframes
  const IDENT_RE = css.SELECTOR_IDENT_RE('[a-zA-Z-]', '[a-zA-Z0-9_-]');
  const STRINGS = [
    hljs.APOS_STRING_MODE,
    hljs.QUOTE_STRING_MODE
  ];

  return {
    name: 'CSS',
    case_insensitive: true,
    illegal: /[=|'\$]/,
    keywords: { keyframePosition: "from to" },
    classNameAliases: {
      // for visual continuity with `tag {}` and because we
      // don't have a great class for this?
      keyframePosition: "selector-tag" },
    contains: [
      modes.BLOCK_COMMENT,
      css.COUNTER_STYLE_AT_RULE(hljs, modes),
      VENDOR_PREFIX,
      // to recognize keyframe 40% etc which are outside the scope of our
      // attribute value mode
      modes.CSS_NUMBER_MODE,
      {
        className: 'selector-id',
        begin: '#' + css.SELECTOR_IDENT_RE('[A-Za-z0-9_-]', '[A-Za-z0-9_-]'),
        relevance: 0
      },
      {
        className: 'selector-class',
        begin: '\\.' + IDENT_RE,
        relevance: 0
      },
      modes.ATTRIBUTE_SELECTOR_MODE,
      {
        scope: 'selector-pseudo',
        variants: [
          { begin: ':(' + css.PSEUDO_CLASS_RE + ')' },
          { begin: ':(:)?(' + css.PSEUDO_ELEMENTS.join('|') + ')' }
        ]
      },
      // we may actually need this (12/2020)
      // { // pseudo-selector params
      //   begin: /\(/,
      //   end: /\)/,
      //   contains: [ hljs.CSS_NUMBER_MODE ]
      // },
      {
        className: 'attribute',
        begin: '\\b(' + css.ATTRIBUTES.join('|') + ')\\b'
      },
      // attribute values
      {
        variants: [
          { begin: [ modes.CSS_VARIABLE.match, /[ \t\r\n]*/, css.ADJACENT_STATE_VALUE_COLON ],
            beginScope: { 1: 'attr' } },
          { begin: /:/ }
        ],
        end: /[;}{]/,
        contains: [
          modes.BLOCK_COMMENT,
          modes.HEXCOLOR,
          modes.IMPORTANT,
          modes.CSS_NUMBER_MODE,
          modes.UNICODE_RANGE,
          ...STRINGS,
          // Swallow URL tokens before illegal `=`, `'`, or `$` can see them.
          modes.URL_FUNCTION,
          modes.FUNCTION_DISPATCH,
          // after functions, so `var`/`calc` stay built_in; see CSS_IDENTIFIER
          modes.CSS_IDENTIFIER
        ]
      },
      css.SCOPE_AT_RULE(hljs, modes),
      {
        begin: regex.lookahead(/@/),
        end: '[{;]',
        illegal: /:/, // break on Less variables @var: ...
        contains: [
          {
            className: 'keyword',
            begin: AT_PROPERTY_RE
          },
          {
            // Prelude starts at whitespace, `(`, or a comment — not `:`, so
            // `@supports:` still hits illegal and stays a Less variable.
            begin: /(?=[\s(/])/,
            endsWithParent: true,
            excludeEnd: true,
            keywords: {
              $pattern: /[a-z-]+/,
              keyword: AT_MODIFIERS,
              attribute: css.MEDIA_FEATURES.join(" ")
            },
            contains: [
              modes.BLOCK_COMMENT,
              css.IMPORT_URL_FUNCTION(hljs, modes),
              {
                match: /\bselector(?=\()/,
                scope: 'built_in'
              },
              {
                begin: /[a-z-]+(?=:)/,
                className: "attribute"
              },
              ...STRINGS,
              modes.CSS_NUMBER_MODE
            ]
          }
        ]
      },
      modes.CSS_VARIABLE,
      {
        className: 'selector-tag',
        begin: '\\b(' + css.TAGS.join('|') + ')\\b'
      }
    ]
  };
}
