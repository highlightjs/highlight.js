/*
Language: WebAssembly
Website: https://webassembly.org
Description:  Wasm is designed as a portable compilation target for programming languages, enabling deployment on the web for client and server applications.
Category: web, common
Audit: 2020
*/

const KEYWORDS = [
  "anyfunc",
  "array",
  "array.copy",
  "array.fill",
  "array.get",
  "array.init_data",
  "array.init_elem",
  "array.len",
  "array.new",
  "array.new_data",
  "array.new_default",
  "array.new_elem",
  "array.new_fixed",
  "array.set",
  "array.slice",
  "block",
  "br",
  "br_if",
  "br_table",
  "call",
  "call_indirect",
  "catch",
  "catch_all",
  "data",
  "data.drop",
  "declare",
  "delegate",
  "do",
  "drop",
  "elem",
  "elem.drop",
  "else",
  "end",
  "export",
  "field",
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
  "memory.copy",
  "memory.drop",
  "memory.fill",
  "memory.grow",
  "memory.init",
  "memory.size",
  "module",
  "mut",
  "nop",
  "offset",
  "param",
  "ref.as_non_null",
  "ref.cast",
  "ref.eq",
  "ref.func",
  "ref.is_null",
  "ref.null",
  "ref.test",
  "result",
  "return",
  "rethrow",
  "select",
  "set_global",
  "set_local",
  "start",
  "struct",
  "struct.get",
  "struct.new",
  "struct.new_default",
  "struct.set",
  "table",
  "table.copy",
  "table.fill",
  "table.get",
  "table.grow",
  "table.init",
  "table.set",
  "table.size",
  "tag",
  "tee_local",
  "then",
  "throw",
  "try",
  "try_table",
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
  match: /\b(?:[if](?:32|64)|v128|funcref|externref|anyref|eqref|i31ref|structref|arrayref|exnref|nullref|no-func)\b(?!\.)/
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
      /wrap\/i64/,
      // Modern underscore-separated conversion forms.
      /extend(?:8|16|32)_[su]/,
      /wrap_i64/,
      /extend_i32_[su]/,
      /convert_i(?:32|64)_[su]/,
      /trunc(?:_sat)?_f(?:32|64)_[su]/,
      /demote_f64/,
      /promote_f32/,
      /reinterpret_[fi](?:32|64)/
    ), /\b/)
  };

  const VECTOR_INSTRUCTION = {
    scope: "keyword",
    match: concat(/\b(?:i8x16|i16x8|i32x4|i64x2|f32x4|f64x2|v128)\./, either(
      /const/,
      /splat/,
      /shuffle/,
      /swizzle/,
      /bitmask/,
      /any_true/,
      /extract_lane/,
      /replace_lane/,
      /load(?:8|16|32|64)?(?:_(?:lane|zero|splat))?/,
      /store(?:8|16|32|64)?(?:_lane)?/,
      /add/,
      /sub/,
      /mul/,
      /div/,
      /min/,
      /max/,
      /abs/,
      /neg/,
      /popcnt/,
      /and/,
      /or/,
      /xor/,
      /shl/,
      /shr_[su]/,
      /eq/,
      /ne/,
      /lt_[su]/,
      /gt_[su]/,
      /le_[su]/,
      /ge_[su]/,
      /ceil/,
      /floor/,
      /nearest/,
      /trunc/,
      /sqrt/,
      /extend_[a-z0-9]+/,
      /trunc_[su]/,
      /convert_[su]/,
      /reinterpret_[a-z0-9]+/,
      /promote_[a-z0-9]+/,
      /demote_[a-z0-9]+/,
      /relaxed_[a-z0-9_]+/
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
      VECTOR_INSTRUCTION,
      NUMBER
    ]
  };
}
