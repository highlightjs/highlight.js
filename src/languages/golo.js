/*
Language: Golo
Author: Philippe Charriere <ph.charriere@gmail.com>
Description: a lightweight dynamic language for the JVM
Website: http://golo-lang.org/
Category: system
*/

const KEYWORDS = [
  "array",
  "augment",
  "augmentation",
  "break",
  "case",
  "catch",
  "continue",
  "DynamicObject",
  "DynamicVariable",
  "each",
  "else",
  "filter",
  "finally",
  "find",
  "for",
  "foreach",
  "function",
  "if",
  "import",
  "in",
  "let",
  "list",
  "local",
  "map",
  "match",
  "module",
  "Observable",
  "orIfNull",
  "otherwise",
  "print",
  "println",
  "raise",
  "readln",
  "reduce",
  "return",
  "set",
  "struct",
  "then",
  "throw",
  "times",
  "try",
  "var",
  "vector",
  "when",
  "while",
  "with"
];

const ANNOTATION = {
  match: /@[A-Za-z]+/,
  scope: "meta.annotation"
};

export default function(hljs) {
  return {
    name: "Golo",
    keywords: {
      keyword: KEYWORDS,
      literal: [
        "false",
        "null",
        "true"
      ]
    },
    contains: [
      hljs.modes.HASH_COMMENT,
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.C_NUMBER,
      ANNOTATION
    ]
  };
}
