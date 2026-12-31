/*
Language: Clean
Category: functional
Website: http://clean.cs.ru.nl
*/

/** @type LanguageFn */
export default function(hljs) {
  const KEYWORDS = [
    "as",
    "case",
    "ccall",
    "class",
    "code",
    "definition",
    "derive",
    "export",
    "foreign",
    "from",
    "generic",
    "if",
    "implementation",
    "import",
    "in",
    "infix",
    "infixl",
    "infixr",
    "inline",
    "instance",
    "let",
    "module",
    "of",
    "otherwise",
    "qualified",
    "special",
    "stdcall",
    "system",
    "where",
    "with"
  ];
  return {
    name: "Clean",
    aliases: [
      "icl",
      "dcl"
    ],
    keywords: {
      keyword: KEYWORDS,
      built_in: [
        "Bool",
        "Char",
        "Int",
        "Real"
      ],
      literal: [
        "False",
        "True"
      ]
    },
    contains: [
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.C_NUMBER
    ]
  };
}
