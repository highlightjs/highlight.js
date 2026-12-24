/*
Language: Less
Description: It's CSS, with just a little more.
Author:   Max Mikhailov <seven.phases.max@gmail.com>
Website: http://lesscss.org
Category: common, css, web
*/

import * as css from "./lib/css-shared.js";

/** @type LanguageFn */
export default function(hljs) {
  const { concat, either, lookahead, negativeLookahead } = hljs.regex;
  const modes = css.MODES(hljs);

  const AT_MODIFIERS = "and or not only";
  const IDENT_RE = '[\\w-]+'; // yes, Less identifiers may begin with a digit
  const INTERP_IDENT_RE = '(' + IDENT_RE + '|@\\{' + IDENT_RE + '\\})';
  // as INTERP_IDENT_RE, but class and id names may also carry CSS escapes
  const INTERP_SELECTOR_RE = '(' + css.SELECTOR_IDENT_RE('[\\w-]', '[\\w-]')
    + '|@\\{' + IDENT_RE + '\\})';

  /* Generic Modes */

  const RULES = [ css.MODERN_BLOCK_AT_RULE(hljs) ];
  const VALUE_MODES = []; // forward def. for recursive modes

  const STRING_MODE = function(c) {
    return {
    // Less strings are not multiline (also include '~' for more consistent coloring of "escaped" strings)
      className: 'string',
      begin: '~?' + c + '.*?' + c
    };
  };

  const IDENT_MODE = function(name, begin, relevance) {
    return {
      className: name,
      begin: begin,
      relevance: relevance
    };
  };

  const AT_KEYWORDS = {
    $pattern: /[a-z-]+/,
    keyword: AT_MODIFIERS,
    attribute: css.MEDIA_FEATURES.join(" ")
  };

  const PARENS_MODE = {
    // used only to properly balance nested parens inside mixin call, def. arg list
    begin: '\\(',
    end: '\\)',
    contains: VALUE_MODES,
    keywords: AT_KEYWORDS,
    relevance: 0
  };

  // generic Less highlighter (used almost everywhere except selectors):
  VALUE_MODES.push(
    hljs.C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE,
    STRING_MODE("'"),
    STRING_MODE('"'),
    modes.CSS_NUMBER_MODE, // fixme: it does not include dot for numbers like .5em :(
    modes.URL_FUNCTION,
    modes.UNICODE_RANGE,
    modes.HEXCOLOR,
    PARENS_MODE,
    IDENT_MODE('variable', '@@?' + IDENT_RE, 10),
    IDENT_MODE('variable', '@\\{' + IDENT_RE + '\\}'),
    IDENT_MODE('built_in', '~?`[^`]*?`'), // inline javascript (or whatever host language) *multiline* string
    { // @media features (it’s here to not duplicate things in AT_RULE_MODE with extra PARENS_MODE overriding):
      className: 'attribute',
      begin: IDENT_RE + '\\s*:',
      end: ':',
      returnBegin: true,
      excludeEnd: true
    },
    modes.IMPORTANT,
    { beginKeywords: 'and not' },
    modes.FUNCTION_DISPATCH
  );

  // Registered property descriptors are not ordinary Less rule names.
  RULES.push({
    begin: /@property(?=\s+--)/,
    beginScope: 'keyword',
    end: /\}/,
    contains: VALUE_MODES
  });

  // variable values and mixin call args (not @media): let identifiers win
  // over the number mode, e.g. the `preserve-3d` in `@x: preserve-3d;`
  const VALUE_WITH_RULESETS = VALUE_MODES.concat(modes.CSS_IDENTIFIER, {
    begin: /\{/,
    end: /\}/,
    contains: RULES
  });

  const MIXIN_GUARD_MODE = {
    beginKeywords: 'when',
    endsWithParent: true,
    contains: [ { beginKeywords: 'and not' } ].concat(VALUE_MODES) // using this form to override VALUE’s 'function' match
  };

  RULES.push(css.SCOPE_AT_RULE(hljs, modes, {
    lineComments: true,
    selectorInterpolation: {
      match: '@\\{' + IDENT_RE + '\\}',
      scope: 'variable'
    }
  }));

  // Property values open PARENS_MODE for function args. That mode is shared
  // with @media via VALUE_MODES, so use a separate paren mode here and do not
  // add CSS_IDENTIFIER to media, selectors, or other VALUE_MODES consumers.
  const PROPERTY_VALUE_PARENS = {
    begin: /\(/,
    end: /\)/,
    keywords: AT_KEYWORDS,
    relevance: 0
  };
  const PROPERTY_VALUE_MODES = VALUE_MODES.map((mode) =>
    mode === PARENS_MODE ? PROPERTY_VALUE_PARENS : mode
  );
  PROPERTY_VALUE_MODES.push(modes.CSS_IDENTIFIER);
  PROPERTY_VALUE_PARENS.contains = PROPERTY_VALUE_MODES;

  RULES.push(css.COUNTER_STYLE_AT_RULE(hljs, modes, { lineComments: true }));

  /* Rule-Level Modes */

  const RULE_MODE = {
    begin: INTERP_IDENT_RE + '\\s*:',
    returnBegin: true,
    end: /[;}]/,
    contains: [
      { begin: /-(webkit|moz|ms|o)-/ },
      {
        scope: 'attr',
        begin: hljs.regex.concat(modes.CSS_VARIABLE.match, /(?=\s*:)/),
        starts: {
          endsWithParent: true,
          contains: PROPERTY_VALUE_MODES
        }
      },
      modes.CSS_VARIABLE,
      {
        className: 'attribute',
        begin: '\\b(' + css.ATTRIBUTES.join('|') + ')\\b',
        end: /(?=:)/,
        starts: {
          endsWithParent: true,
          illegal: '[<=$]',
          relevance: 0,
          contains: PROPERTY_VALUE_MODES
        }
      }
    ]
  };

  const AT_RULE_MODE = {
    scope: 'keyword',
    // Distinguish CSS directives such as @namespace and @starting-style
    // from Less variable declarations and detached ruleset calls.
    begin: concat(
      "@",
      either(
        concat(
          either(
            "import",
            "media",
            "charset",
            "font-face",
            concat(/(-[a-z]+-)?/, "keyframes"),
            "supports",
            "document",
            "viewport",
            "host"
          ),
          negativeLookahead(/[\w-]|\s*(?::|\(\s*\))/)
        ),
        concat("namespace", negativeLookahead(/[\w-]|\s*[:(]/)),
        // A colon can introduce a pseudo-page, e.g. @page:left.
        concat("page", negativeLookahead(/[\w-]/)),
        concat("container",
          negativeLookahead(/\s*(?::|\(\s*\))/),
          lookahead(/[\s(]|\/\*|$/)),
        concat("layer", negativeLookahead(/\s*[:(]/), lookahead(/[\s;{]|\/\*|$/)),
        concat("starting-style", negativeLookahead(/\s*[:(]/), lookahead(/[\s{]|\/[*/]|$/)),
        { capture: true }
      ),
      /\b/
    ),
    starts: {
      end: '[;{}]',
      keywords: AT_KEYWORDS,
      returnEnd: true,
      contains: VALUE_MODES
    }
  };

  // variable definitions and calls
  const VAR_RULE_MODE = {
    className: 'variable',
    variants: [
      // using more strict pattern for higher relevance to increase chances of Less detection.
      // this is *the only* Less specific statement used in most of the sources, so...
      // (we’ll still often loose to the css-parser unless there's '//' comment,
      // simply because 1 variable just can't beat 99 properties :)
      {
        begin: '@' + IDENT_RE + '\\s*:',
        relevance: 15
      },
      { begin: '@' + IDENT_RE }
    ],
    starts: {
      end: '[;}]',
      returnEnd: true,
      contains: VALUE_WITH_RULESETS
    }
  };

  const SELECTOR_MODE = {
    // first parse unambiguous selectors (i.e. those not starting with tag)
    // then fall into the scary lookahead-discriminator variant.
    // this mode also handles mixin definitions and calls
    variants: [
      {
        begin: '[\\.#:&\\[>]',
        end: '[;{}]' // mixin calls end with ';'
      },
      {
        begin: INTERP_IDENT_RE,
        end: /\{/
      }
    ],
    returnBegin: true,
    returnEnd: true,
    illegal: '[<=\'$"]',
    relevance: 0,
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      MIXIN_GUARD_MODE,
      IDENT_MODE('keyword', 'all\\b'),
      IDENT_MODE('variable', '@\\{' + IDENT_RE + '\\}'), // otherwise it’s identified as tag

      {
        begin: '\\b(' + css.TAGS.join('|') + ')\\b',
        className: 'selector-tag'
      },
      modes.CSS_NUMBER_MODE,
      IDENT_MODE('selector-tag', INTERP_IDENT_RE, 0),
      IDENT_MODE('selector-id', '#' + INTERP_SELECTOR_RE),
      IDENT_MODE('selector-class', '\\.' + INTERP_SELECTOR_RE, 0),
      IDENT_MODE('selector-tag', '&', 0),
      modes.ATTRIBUTE_SELECTOR_MODE,
      {
        scope: 'selector-pseudo',
        begin: ':(' + css.PSEUDO_CLASS_RE + ')'
      },
      {
        className: 'selector-pseudo',
        begin: ':(:)?(' + css.PSEUDO_ELEMENTS.join('|') + ')'
      },
      {
        begin: /\(/,
        end: /\)/,
        relevance: 0,
        contains: VALUE_WITH_RULESETS
      }, // argument list of parametric mixins
      { begin: '!important' }, // eat !important after mixin call or it will be colored as tag
      modes.FUNCTION_DISPATCH
    ]
  };

  const PSEUDO_SELECTOR_MODE = {
    begin: IDENT_RE + ':(:)?' + `(${css.PSEUDO_SELECTOR_RE})`,
    returnBegin: true,
    contains: [ SELECTOR_MODE ]
  };

  RULES.push(
    hljs.C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE,
    AT_RULE_MODE,
    css.FONT_FEATURE_AT_RULE(hljs),
    VAR_RULE_MODE,
    hljs.inherit(RULE_MODE, {
      begin: hljs.regex.concat(modes.CSS_VARIABLE.match, /\s*/, css.ADJACENT_STATE_VALUE_COLON)
    }),
    PSEUDO_SELECTOR_MODE,
    RULE_MODE,
    SELECTOR_MODE,
    MIXIN_GUARD_MODE,
    modes.FUNCTION_DISPATCH
  );

  return {
    name: 'Less',
    case_insensitive: true,
    illegal: '[=>\'/<($"]',
    contains: RULES
  };
}
