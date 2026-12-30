/*
Language: ActionScript
Author: Alexander Myadzel <myadzel@gmail.com>
Category: scripting
Audit: 2020
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const IDENT_RE = /[a-zA-Z_$][a-zA-Z0-9_$]*/;
  const PKG_NAME_RE = regex.concat(
    IDENT_RE,
    regex.concat("(\\.", IDENT_RE, ")*")
  );
  const IDENT_FUNC_RETURN_TYPE_RE = /([*]|[a-zA-Z_$][a-zA-Z0-9_$]*)/;

  const AS3_REST_ARG_MODE = {
    scope: "rest_arg",
    match: regex.concat(/[.]{3}\s*/, IDENT_RE)
  };

  const KEYWORDS = [
    "as",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "default",
    "delete",
    "do",
    "dynamic",
    "each",
    "else",
    "extends",
    "final",
    "finally",
    "for",
    "function",
    "get",
    "if",
    "implements",
    "import",
    "in",
    "include",
    "instanceof",
    "interface",
    "internal",
    "is",
    "namespace",
    "native",
    "new",
    "override",
    "package",
    "private",
    "protected",
    "public",
    "return",
    "set",
    "static",
    "super",
    "switch",
    "this",
    "throw",
    "try",
    "typeof",
    "use",
    "var",
    "void",
    "while",
    "with"
  ];
  const LITERALS = [
    "true",
    "false",
    "null",
    "undefined"
  ];

  return {
    name: 'ActionScript',
    aliases: [ 'as' ],
    keywords: {
      keyword: KEYWORDS,
      literal: LITERALS
    },
    contains: [
      hljs.modes.APOS_STRING,
      hljs.modes.QUOTE_STRING,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      hljs.modes.C_NUMBER,
      {
        match: [
          /\bpackage/,
          /\s+/,
          PKG_NAME_RE
        ],
        beginScope: {
          1: "keyword",
          3: "title.class"
        }
      },
      {
        match: [
          /(?:\bclass|\binterface|extends|implements)/,
          /\s+/,
          IDENT_RE
        ],
        beginScope: {
          1: "keyword",
          3: "title.class"
        }
      },
      {
        scope: 'meta.preprocessor',
        beginKeywords: 'import include',
        end: /;/,
        keywords: { keyword: 'import include' }
      },
      {
        beginKeywords: 'function',
        end: /[{;]/,
        excludeEnd: true,
        contains: [
          hljs.inherit(hljs.TITLE_MODE, { scope: "title.function" }),
          {
            scope: "params",
            begin: /\(/,
            end: /\)/,
            contains: [
              hljs.modes.APOS_STRING,
              hljs.modes.QUOTE_STRING,
              hljs.modes.C_LINE_COMMENT,
              hljs.modes.C_BLOCK_COMMENT,
              AS3_REST_ARG_MODE
            ]
          },
          {
            scope: "variable",
            begin: regex.concat(/:\s*/, IDENT_FUNC_RETURN_TYPE_RE)
          }
        ]
      },
      hljs.METHOD_GUARD
    ]
  };
}
