/*
Language: WebAssembly
Website: https://webassembly.org
Description:  Wasm is designed as a portable compilation target for programming languages, enabling deployment on the web for client and server applications.
Category: web, common
Audit: 2020
*/

const KEYWORDS = [
  "anyfunc",
  "block",
  "br",
  "br_if",
  "br_table",
  "call",
  "call_indirect",
  "data",
  "drop",
  "elem",
  "else",
  "end",
  "export",
  "func",
  "get_global",
  "get_local",
  "global",
  "global.get",
  "global.set",
  "if",
  "import",
  "local",
  "local.get",
  "local.set",
  "local.tee",
  "loop",
  "memory",
  "memory.grow",
  "memory.size",
  "module",
  "mut",
  "nop",
  "offset",
  "param",
  "result",
  "return",
  "select",
  "set_global",
  "set_local",
  "start",
  "table",
  "tee_local",
  "then",
  "type",
  "unreachable"
];

const IDENTIFIER_CHARACTER = /[\w!#$%&'*+./:<=>?@\\^`|~-]/;
const QUOTED_NAME = /"(?:[^"\\\n]|\\[^\n])*"/;
const DECIMAL_DIGITS = /\d(?:_?\d)*/;
const HEX_DIGITS = /[\da-fA-F](?:_?[\da-fA-F])*/;
const VARIABLE = {
  scope: "variable",
  match: /\$\w+/
};
const PARENTHESES = {
  scope: "punctuation",
  match: /(?:\((?!;)|\))+/
};
const TYPE = {
  scope: "type",
  // Leave dotted instruction names for NUMERIC_INSTRUCTION.
  match: /\b[if](?:32|64)\b(?!\.)/
};

/** @type LanguageFn */
export default function(hljs) {
  const { modes, regex } = hljs;
  const { concat, either, optional } = regex;
  const BLOCK_COMMENT = modes.COMMENT(/\(;/, /;\)/, { contains: ["self"] });
  const LINE_COMMENT = modes.COMMENT(/;;/, /$/);
  const BARE_IDENTIFIER = concat(IDENTIFIER_CHARACTER, "+");
  const IDENTIFIER = either(BARE_IDENTIFIER, QUOTED_NAME);
  const TOKEN_START = concat("(?<!", IDENTIFIER_CHARACTER, ")");

  // A WAT annotation is an extension directive. Scope its name and leave its
  // arguments in the regular token stream.
  const ANNOTATION = {
    scope: "meta.preprocessor",
    match: concat(/(?<=\()@/, IDENTIFIER)
  };
  const FUNCTION_REFERENCE = {
    match: [
      concat(TOKEN_START, /(?:func|call(?:_indirect)?)/),
      /[ \t\n]+/,
      concat(/\$/, IDENTIFIER)
    ],
    scope: {
      1: "keyword",
      3: "title.function"
    }
  };

  const EXPONENT = concat(/[+-]?/, DECIMAL_DIGITS);
  const DECIMAL = concat(
    DECIMAL_DIGITS, optional(concat(/\./, optional(DECIMAL_DIGITS))), optional(concat(/[eE]/, EXPONENT))
  );
  const HEXADECIMAL = concat(
    /0x/, HEX_DIGITS, optional(concat(/\./, optional(HEX_DIGITS))), optional(concat(/[pP]/, EXPONENT))
  );
  const SPECIAL_FLOAT = either(/inf/, concat(/nan/, optional(concat(/:0x/, HEX_DIGITS))));
  const NUMBER = {
    scope: "number",
    match: concat(/(?<![\w.])[+-]?/, either(HEXADECIMAL, DECIMAL, SPECIAL_FLOAT), /(?![\w.])/)
  };

  const NUMERIC_INSTRUCTION = {
    scope: "keyword",
    match: concat(/\b[if](?:32|64)\./, either(
      /abs/,
      /add/,
      /ceil/,
      /const/,
      /copysign/,
      /div(?:_[su])?/,
      /floor/,
      /max/,
      /min/,
      /mul/,
      /nearest/,
      /neg?/,
      /sqrt/,
      /sub/,
      /eqz?/,
      /(?:ge|gt|le|lt)(?:_[su])?/,
      /and/,
      /clz/,
      /ctz/,
      /or/,
      /popcnt/,
      /rem_[su]/,
      /rot[lr]/,
      /shl/,
      /shr_[su]/,
      /xor/,
      /load(?:(?:8|16|32)_[su])?/,
      /store(?:8|16|32)?/,
      // Older text formats use slash-separated type conversions.
      /convert_[su]\/i(?:32|64)/,
      /demote\/f64/,
      /extend_[su]\/i32/,
      /promote\/f32/,
      /reinterpret\/[fi](?:32|64)/,
      /trunc(?:_[su]\/f(?:32|64))?/,
      /wrap\/i64/
    ), /\b/)
  };

  const MEMORY_ATTRIBUTE = {
    match: [
      concat(TOKEN_START, /(?:offset|align)/),
      /[ \t]*/,
      /=/
    ],
    scope: {
      1: "keyword",
      3: "operator"
    }
  };

  return {
    name: "WebAssembly",
    keywords: {
      $pattern: BARE_IDENTIFIER,
      keyword: KEYWORDS
    },
    contains: [
      LINE_COMMENT,
      BLOCK_COMMENT,
      MEMORY_ATTRIBUTE,
      VARIABLE,
      PARENTHESES,
      ANNOTATION,
      FUNCTION_REFERENCE,
      modes.DOUBLE_QUOTED_STRING,
      TYPE,
      NUMERIC_INSTRUCTION,
      NUMBER
    ]
  };
}
