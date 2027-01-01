/*
Language: SML (Standard ML)
Description: SML language definition.
Website: https://www.smlnj.org
Origin: ocaml.js
Category: functional
*/

/** @type LanguageFn */
export default function(hljs) {
  // The empty list `[]` and empty tuple `()`.
  const EMPTY_COLLECTION = {
    scope: "literal",
    match: /\[(\|\|)?\]|\(\)/
  };

  const COMMENT = hljs.COMMENT(/\(\*/, /\*\)/, { contains: [ "self" ] });

  // Delimiters: ( ) [ ]
  const PUNCTUATION = {
    scope: "punctuation",
    match: /[()[\]]/
  };
  // A type variable, e.g. `'a`.
  const TYPE_VARIABLE = {
    scope: "symbol",
    match: /'[A-Za-z_](?!\')[\w']*/
  };

  // A polymorphic variant, e.g. `` `Foo ``.
  const POLYMORPHIC_VARIANT = {
    scope: "type",
    match: /`[A-Z][\w']*/
  };

  // A module or constructor, e.g. `List`.
  const CONSTRUCTOR = {
    scope: "type",
    match: /\b[A-Z][\w']*/
  };

  // Identifiers ending in a quote, matched without coloring.
  const QUOTED_IDENTIFIER = {
    match: /[a-z_]\w*'[\w']*/
  };

  const NUMBER = {
    scope: "number",
    variants: [
      { match: /\b0[xX][a-fA-F0-9_]+[Lln]?/ },
      { match: /\b0[oO][0-7_]+[Lln]?/ },
      { match: /\b0[bB][01_]+[Lln]?/ },
      { match: /\b[0-9][0-9_]*([Lln]|(\.[0-9_]*)?([eE][-+]?[0-9_]+)?)?/ }
    ]
  };

  return {
    name: "SML (Standard ML)",
    aliases: [ "ml" ],
    keywords: {
      $pattern: /[a-z_]\w*!?/,
      keyword: [
        // according to Definition of Standard ML 97
        "abstype",
        "and",
        "andalso",
        "as",
        "case",
        "datatype",
        "do",
        "else",
        "end",
        "eqtype",
        "exception",
        "fn",
        "fun",
        "functor",
        "handle",
        "if",
        "in",
        "include",
        "infix",
        "infixr",
        "let",
        "local",
        "nonfix",
        "of",
        "op",
        "open",
        "orelse",
        "raise",
        "rec",
        "sharing",
        "sig",
        "signature",
        "struct",
        "structure",
        "then",
        "type",
        "val",
        "where",
        "while",
        "with",
        "withtype"
      ],
      built_in: [
        // built-in types according to basis library
        "array",
        "bool",
        "char",
        "exn",
        "int",
        "list",
        "option",
        "order",
        "real",
        "ref",
        "string",
        "substring",
        "unit",
        "vector",
        "word"
      ],
      literal: [
        "EQUAL",
        "false",
        "GREATER",
        "LESS",
        "nil",
        "NONE",
        "SOME",
        "true"
      ]
    },
    contains: [
      EMPTY_COLLECTION,
      COMMENT,
      PUNCTUATION,
      TYPE_VARIABLE,
      POLYMORPHIC_VARIANT,
      CONSTRUCTOR,
      QUOTED_IDENTIFIER,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      NUMBER
    ]
  };
}
