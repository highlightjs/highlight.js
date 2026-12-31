/*
Language: Pony
Description: Pony is an open-source, object-oriented, actor-model,
             capabilities-secure, high performance programming language.
Website: https://www.ponylang.io
Category: system
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const KEYWORDS = {
    keyword: [
      "actor",
      "addressof",
      "and",
      "as",
      "be",
      "break",
      "class",
      "compile_error",
      "compile_intrinsic",
      "consume",
      "continue",
      "delegate",
      "digestof",
      "do",
      "else",
      "elseif",
      "embed",
      "end",
      "error",
      "for",
      "fun",
      "if",
      "ifdef",
      "in",
      "interface",
      "is",
      "isnt",
      "lambda",
      "let",
      "match",
      "new",
      "not",
      "object",
      "or",
      "primitive",
      "recover",
      "repeat",
      "return",
      "struct",
      "then",
      "trait",
      "try",
      "type",
      "until",
      "use",
      "var",
      "where",
      "while",
      "with",
        "xor"
    ],
    meta: [
      "box",
      "iso",
      "ref",
      "tag",
      "trn",
        "val"
    ],
    literal: [
      "false",
      "this",
        "true"
    ]
  };

  // A triple-quoted string, e.g. `"""text"""`.
  const TRIPLE_QUOTE_STRING = {
    scope: "string",
    begin: /"""/,
    end: /"""/
  };

  // A double-quoted string.
  const QUOTE_STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [ hljs.modes.BACKSLASH_ESCAPE ]
  };

  // A single-quoted character literal.
  const SINGLE_QUOTE_CHAR = {
    scope: "string",
    begin: /'/,
    end: /'/,
    contains: [ hljs.modes.BACKSLASH_ESCAPE ]
  };

  // A type name, e.g. `String`.
  const TYPE_NAME = {
    scope: "type",
    match: /\b_?[A-Z][\w]*/
  };

  // A primed name, e.g. `x'`.
  const PRIMED_NAME = {
    match: regex.concat(hljs.IDENT_RE, /'/),
  };

  const NUMBER = {
    scope: "number",
    match: /(-?)(\b0[xX][a-fA-F0-9]+|\b0[bB][01]+|(\b\d+(_\d+)?(\.\d*)?|\.\d+)([eE][-+]?\d+)?)/
  };

  /**
   * The `FUNCTION` and `CLASS` modes were intentionally removed to simplify
   * highlighting and fix cases like
   * ```
   * interface Iterator[A: A]
   *   fun has_next(): Bool
   *   fun next(): A?
   * ```
   * where it is valid to have a function head without a body
   */

  return {
    name: "Pony",
    keywords: KEYWORDS,
    contains: [
      TYPE_NAME,
      TRIPLE_QUOTE_STRING,
      QUOTE_STRING,
      SINGLE_QUOTE_CHAR,
      PRIMED_NAME,
      NUMBER,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT
    ]
  };
}
