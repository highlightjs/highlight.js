/*
Language: TypeScript
Author: Panu Horsmalahti <panu.horsmalahti@iki.fi>
Contributors: Ike Ku <dempfi@yahoo.com>
Description: TypeScript is a strict superset of JavaScript
Website: https://www.typescriptlang.org
Category: common, scripting
*/

import * as ECMAScript from "./lib/ecmascript.js";
import javascript from "./javascript.js";

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const tsLanguage = javascript(hljs);

  const IDENT_RE = ECMAScript.IDENT_RE;
  const TYPES = [
    "any",
    "void",
    "number",
    "boolean",
    "string",
    "object",
    "never",
    "symbol",
    "bigint",
    "unknown"
  ];
  const NAMESPACE = {
    begin: [
      /namespace/,
      /\s+/,
      hljs.IDENT_RE
    ],
    beginScope: {
      1: "keyword",
      3: "title.class"
    }
  };
  // In an expression, the only thing that can follow a name on the same line,
  // without any punctuation, is one of these operators. So `keyof T` and
  // `infer U` are always part of a type, and `keyof instanceof Set` never is.
  const NAME_FOLLOWS = /(?=[ \t]+(?!(?:as|extends|from|implements|in|instanceof|is|of|satisfies)\b)[A-Za-z_$])/;
  // Words that are an operator inside a type, and a plain name anywhere else,
  // `const is = z.infer<typeof schema>`
  const TYPE_OPERATOR = {
    scope: 'keyword',
    match: regex.either(
      regex.concat(/(?<![\w$])(?:keyof|infer)/, NAME_FOLLOWS),
      // `keyof (A | B)` looks like a function call, and `keyof [1, 2]` like an
      // index, so they need something in front that only a type has
      // The `[K in` mapped-type shape is not exclusive: `[K in keyof[0]]`
      // is a valid array expression, so punctuation operands are only
      // scoped after a `type` declaration or an `extends` constraint.
      /(?<![\w$])keyof(?=[ \t]*[([{])(?<=(?:\btype\s+[\w$]+\s*(?:<[^;]*>\s*)?=|[\w$]\s+extends\s)\s*keyof)/,
      /(?<![\w$])unique(?=[ \t]+symbol\b)/,
      // isString(x: unknown): x is string
      /\bis(?=\s)(?<=(?::|=>)\s*(?:asserts[ \t]+)?[\w$]+[ \t]+is)/,
      // assertString(x: unknown): asserts x is string
      regex.concat(/\basserts(?<=(?::|=>)\s*asserts)/, NAME_FOLLOWS)
    )
  };
  const INTERFACE = {
    variants: [
      {
        begin: [
          /(?<![\w$.])interface/,
          /\s+/,
          IDENT_RE
        ],
        beginScope: {
          1: "keyword",
          3: "title.class"
        }
      },
      // Preserve header parsing when a comment separates the keyword and name.
      {
        begin: /(?<![\w$.])interface(?=\s*\/[/*])/,
        beginScope: 'keyword'
      }
    ],
    end: /\{/,
    excludeEnd: true,
    keywords: {
      keyword: 'interface extends',
      built_in: TYPES
    },
    contains: [
      TYPE_OPERATOR,
      tsLanguage.exports.CLASS_REFERENCE,
      // `interface A extends Omit<B, "key">`: string literal types and
      // comments may also contain a `{` that would end the header early
      hljs.APOS_STRING_MODE,
      hljs.QUOTE_STRING_MODE,
      tsLanguage.exports.TEMPLATE_STRING,
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE
    ]
  };
  const USE_STRICT = {
    scope: 'meta.preprocessor',
    // whitespace on the directive's own line only, never across a line break (#4582)
    match: /^[^\S\r\n\u2028\u2029]*['"]use strict['"]/
  };
  const TS_SPECIFIC_KEYWORDS = [
    "type",
    // "namespace",
    "interface",
    "public",
    "private",
    "protected",
    "implements",
    "declare",
    "abstract",
    "readonly",
    "enum",
    "override",
    "satisfies"
  ];
  /*
    namespace is a TS keyword but it's fine to use it as a variable name too.
    const message = 'foo';
    const namespace = 'bar';
  */
  const KEYWORDS = {
    $pattern: ECMAScript.IDENT_RE,
    keyword: ECMAScript.KEYWORDS.concat(TS_SPECIFIC_KEYWORDS),
    literal: ECMAScript.LITERALS,
    built_in: ECMAScript.BUILT_INS.concat(TYPES),
    "variable.language": ECMAScript.BUILT_IN_VARIABLES
  };

  const DECORATOR = {
    scope: 'meta.annotation',
    begin: '@' + IDENT_RE,
  };

  const swapMode = (mode, label, replacement) => {
    const indx = mode.contains.findIndex(m => m.label === label);
    if (indx === -1) { throw new Error("can not find mode to replace"); }

    mode.contains.splice(indx, 1, replacement);
  };


  // this should update anywhere keywords is used since
  // it will be the same actual JS object
  Object.assign(tsLanguage.keywords, KEYWORDS);

  tsLanguage.exports.PARAMS_CONTAINS.push(DECORATOR);

  // highlight the function params
  const ATTRIBUTE_HIGHLIGHT = tsLanguage.contains.find(c => c.scope === "attr");

  // take default attr rule and extend it to support optionals
  const OPTIONAL_KEY_OR_ARGUMENT = Object.assign({},
    ATTRIBUTE_HIGHLIGHT,
    { match: regex.concat(IDENT_RE, regex.lookahead(/\s*\?:/)) }
  );
  tsLanguage.exports.PARAMS_CONTAINS.push([
    TYPE_OPERATOR,
    tsLanguage.exports.CLASS_REFERENCE, // class reference for highlighting the params types
    ATTRIBUTE_HIGHLIGHT, // highlight the params key
    OPTIONAL_KEY_OR_ARGUMENT, // Added for optional property assignment highlighting
  ]);

  // Add the optional property assignment highlighting for objects or classes
  tsLanguage.contains = [
    TYPE_OPERATOR // before the function calls, for `keyof (A | B)`
  ].concat(tsLanguage.contains, [
    DECORATOR,
    NAMESPACE,
    INTERFACE,
    OPTIONAL_KEY_OR_ARGUMENT, // Added for optional property assignment highlighting
  ]);

  // TS gets a simpler shebang rule than JS
  swapMode(tsLanguage, "shebang", hljs.SHEBANG());
  // JS use strict rule purposely excludes `asm` which makes no sense
  swapMode(tsLanguage, "use_strict", USE_STRICT);

  const functionDeclaration = tsLanguage.contains.find(m => m.label === "func.def");

  // function identity<T>(arg: T): T {}
  // the type parameters sit between the name and the params, so the JS
  // rule (which expects `(` right after the name) does not match
  const TYPE_PARAMETERS = {
    begin: /</,
    end: />/,
    keywords: KEYWORDS,
    contains: [
      // `=>` inside a function type must not close the list
      { match: /=>/ },
      // nor a `>` inside a string literal type
      hljs.APOS_STRING_MODE,
      hljs.QUOTE_STRING_MODE,
      tsLanguage.exports.TEMPLATE_STRING,
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      tsLanguage.exports.CLASS_REFERENCE,
      TYPE_OPERATOR,
      'self'
    ]
  };
  functionDeclaration.variants.unshift({
    match: [
      /function/,
      /\s+/,
      IDENT_RE,
      /(?=\s*<)/
    ]
  });
  functionDeclaration.contains.unshift(TYPE_PARAMETERS);

  Object.assign(tsLanguage, {
    name: 'TypeScript',
    aliases: [
      'ts',
      'tsx',
      'mts',
      'cts'
    ]
  });

  return tsLanguage;
}
