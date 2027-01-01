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
  "array.get_s",
  "array.get_u",
  "array.init_data",
  "array.init_elem",
  "array.len",
  "array.new",
  "array.new_data",
  "array.new_default",
  "array.new_elem",
  "array.new_fixed",
  "array.set",
  "block",
  "br",
  "br_if",
  "br_table",
  "call",
  "call_indirect",
  "catch",
  "catch_all",
  "catch_all_ref",
  "catch_ref",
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
  "ref.i31",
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
  "struct.get_s",
  "struct.get_u",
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
  "throw_ref",
  "try",
  "try_table",
  "type",
  "unreachable"
];

const IDENTIFIER_CHARACTER = /[\w!#$%&'*+./:<=>?@\\^`|~-]/;
const QUOTED_NAME = /"(?:[^"\\\n]|\\[^\n])*"/;
const DECIMAL_DIGITS = /\d(?:_?\d)*/;
const HEX_DIGITS = /[\da-fA-F](?:_?[\da-fA-F])*/;
const PARENTHESES = {
  scope: "punctuation",
  match: /(?:\((?!;)|\))+/
};
const TYPE = {
  scope: "type",
  // Leave dotted instruction names for NUMERIC_INSTRUCTION.
  match: /\b(?:[if](?:32|64)|v128|funcref|externref|anyref|eqref|i31ref|structref|arrayref|exnref|nullref|nofunc|nullfuncref|nullexternref|nullexnref)\b(?!\.)/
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
  const VARIABLE = {
    scope: "variable",
    match: concat(/\$/, IDENTIFIER)
  };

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
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /[if](?:32|64)\./, either(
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
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  // Vector instructions, grouped by lane shape per the reference lexer.
  const VECTOR_V128 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /v128\./, either(
      /and/,
      /andnot/,
      /any_true/,
      /bitselect/,
      /const/,
      /load/,
      /load16_lane/,
      /load16_splat/,
      /load16x4_s/,
      /load16x4_u/,
      /load32_lane/,
      /load32_splat/,
      /load32_zero/,
      /load32x2_s/,
      /load32x2_u/,
      /load64_lane/,
      /load64_splat/,
      /load64_zero/,
      /load8_lane/,
      /load8_splat/,
      /load8x8_s/,
      /load8x8_u/,
      /not/,
      /or/,
      /store/,
      /store16_lane/,
      /store32_lane/,
      /store64_lane/,
      /store8_lane/,
      /xor/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  const VECTOR_I8X16 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /i8x16\./, either(
      /abs/,
      /add/,
      /add_sat_s/,
      /add_sat_u/,
      /all_true/,
      /avgr_u/,
      /bitmask/,
      /eq/,
      /extract_lane_s/,
      /extract_lane_u/,
      /ge_s/,
      /ge_u/,
      /gt_s/,
      /gt_u/,
      /le_s/,
      /le_u/,
      /lt_s/,
      /lt_u/,
      /max_s/,
      /max_u/,
      /min_s/,
      /min_u/,
      /narrow_i16x8_s/,
      /narrow_i16x8_u/,
      /ne/,
      /neg/,
      /popcnt/,
      /relaxed_laneselect/,
      /relaxed_swizzle/,
      /replace_lane/,
      /shl/,
      /shr_s/,
      /shr_u/,
      /shuffle/,
      /splat/,
      /sub/,
      /sub_sat_s/,
      /sub_sat_u/,
      /swizzle/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  const VECTOR_I16X8 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /i16x8\./, either(
      /abs/,
      /add/,
      /add_sat_s/,
      /add_sat_u/,
      /all_true/,
      /avgr_u/,
      /bitmask/,
      /eq/,
      /extadd_pairwise_i8x16_s/,
      /extadd_pairwise_i8x16_u/,
      /extend_high_i8x16_s/,
      /extend_high_i8x16_u/,
      /extend_low_i8x16_s/,
      /extend_low_i8x16_u/,
      /extmul_high_i8x16_s/,
      /extmul_high_i8x16_u/,
      /extmul_low_i8x16_s/,
      /extmul_low_i8x16_u/,
      /extract_lane_s/,
      /extract_lane_u/,
      /ge_s/,
      /ge_u/,
      /gt_s/,
      /gt_u/,
      /le_s/,
      /le_u/,
      /lt_s/,
      /lt_u/,
      /max_s/,
      /max_u/,
      /min_s/,
      /min_u/,
      /mul/,
      /narrow_i32x4_s/,
      /narrow_i32x4_u/,
      /ne/,
      /neg/,
      /q15mulr_sat_s/,
      /relaxed_dot_i8x16_i7x16_s/,
      /relaxed_laneselect/,
      /relaxed_q15mulr_s/,
      /replace_lane/,
      /shl/,
      /shr_s/,
      /shr_u/,
      /splat/,
      /sub/,
      /sub_sat_s/,
      /sub_sat_u/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  const VECTOR_I32X4 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /i32x4\./, either(
      /abs/,
      /add/,
      /all_true/,
      /bitmask/,
      /dot_i16x8_s/,
      /eq/,
      /extadd_pairwise_i16x8_s/,
      /extadd_pairwise_i16x8_u/,
      /extend_high_i16x8_s/,
      /extend_high_i16x8_u/,
      /extend_low_i16x8_s/,
      /extend_low_i16x8_u/,
      /extmul_high_i16x8_s/,
      /extmul_high_i16x8_u/,
      /extmul_low_i16x8_s/,
      /extmul_low_i16x8_u/,
      /extract_lane/,
      /ge_s/,
      /ge_u/,
      /gt_s/,
      /gt_u/,
      /le_s/,
      /le_u/,
      /lt_s/,
      /lt_u/,
      /max_s/,
      /max_u/,
      /min_s/,
      /min_u/,
      /mul/,
      /ne/,
      /neg/,
      /relaxed_dot_i8x16_i7x16_add_s/,
      /relaxed_laneselect/,
      /relaxed_trunc_f32x4_s/,
      /relaxed_trunc_f32x4_u/,
      /relaxed_trunc_f64x2_s_zero/,
      /relaxed_trunc_f64x2_u_zero/,
      /replace_lane/,
      /shl/,
      /shr_s/,
      /shr_u/,
      /splat/,
      /sub/,
      /trunc_sat_f32x4_s/,
      /trunc_sat_f32x4_u/,
      /trunc_sat_f64x2_s_zero/,
      /trunc_sat_f64x2_u_zero/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  const VECTOR_I64X2 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /i64x2\./, either(
      /abs/,
      /add/,
      /all_true/,
      /bitmask/,
      /eq/,
      /extend_high_i32x4_s/,
      /extend_high_i32x4_u/,
      /extend_low_i32x4_s/,
      /extend_low_i32x4_u/,
      /extmul_high_i32x4_s/,
      /extmul_high_i32x4_u/,
      /extmul_low_i32x4_s/,
      /extmul_low_i32x4_u/,
      /extract_lane/,
      /ge_s/,
      /gt_s/,
      /le_s/,
      /lt_s/,
      /mul/,
      /ne/,
      /neg/,
      /relaxed_laneselect/,
      /replace_lane/,
      /shl/,
      /shr_s/,
      /shr_u/,
      /splat/,
      /sub/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  const VECTOR_F32X4 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /f32x4\./, either(
      /abs/,
      /add/,
      /ceil/,
      /convert_i32x4_s/,
      /convert_i32x4_u/,
      /demote_f64x2_zero/,
      /div/,
      /eq/,
      /extract_lane/,
      /floor/,
      /ge/,
      /gt/,
      /le/,
      /lt/,
      /max/,
      /min/,
      /mul/,
      /ne/,
      /nearest/,
      /neg/,
      /pmax/,
      /pmin/,
      /relaxed_madd/,
      /relaxed_max/,
      /relaxed_min/,
      /relaxed_nmadd/,
      /replace_lane/,
      /splat/,
      /sqrt/,
      /sub/,
      /trunc/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
  };

  const VECTOR_F64X2 = {
    scope: "keyword",
    match: concat("(?<!", IDENTIFIER_CHARACTER, ")", /f64x2\./, either(
      /abs/,
      /add/,
      /ceil/,
      /convert_low_i32x4_s/,
      /convert_low_i32x4_u/,
      /div/,
      /eq/,
      /extract_lane/,
      /floor/,
      /ge/,
      /gt/,
      /le/,
      /lt/,
      /max/,
      /min/,
      /mul/,
      /ne/,
      /nearest/,
      /neg/,
      /pmax/,
      /pmin/,
      /promote_low_f32x4/,
      /relaxed_madd/,
      /relaxed_max/,
      /relaxed_min/,
      /relaxed_nmadd/,
      /replace_lane/,
      /splat/,
      /sqrt/,
      /sub/,
      /trunc/
    ), concat("(?!", IDENTIFIER_CHARACTER, ")"))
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
      VECTOR_V128,
      VECTOR_I8X16,
      VECTOR_I16X8,
      VECTOR_I32X4,
      VECTOR_I64X2,
      VECTOR_F32X4,
      VECTOR_F64X2,
      NUMBER
    ]
  };
}
