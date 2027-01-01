/*
Language: OCaml
Author: Mehdi Dogguy <mehdi@dogguy.org>
Contributors: Nicolas Braud-Santoni <nicolas.braud-santoni@ens-cachan.fr>, Mickael Delahaye <mickael.delahaye@gmail.com>
Description: OCaml language definition.
Website: https://ocaml.org
Category: functional
*/

/** @type LanguageFn */
export default function(hljs) {
  // {|...|}, {id|...|id} and the extension form {%ext id|...|id}
  const QUOTED_STRING = {
    scope: "string",
    match: /\{(?:%%?[\w.]+(?:\s+|(?=\|)))?([a-z_][\w']*)?\|[\s\S]*?\|\1\}/
  };

  // Comment delimiters don't count in the strings and characters of a comment.
  const COMMENT_STRING = {
    begin: /"/,
    end: /"/,
    contains: [
      { match: /\\[\s\S]/ }
    ]
  };
  const COMMENT = hljs.COMMENT(
    /\(\*/,
    /\*\)/,
    {
      contains: [
        "self",
        { match: QUOTED_STRING.match },
        { match: /'(?:\\.|[^\\'\n])'/ },
        COMMENT_STRING
      ]
    }
  );

  const KEYWORDS = [
    "and",
    "as",
    "assert",
    "asr",
    "begin",
    "class",
    "constraint",
    "do",
    "done",
    "downto",
    "else",
    "end",
    "exception",
    "external",
    "for",
    "fun",
    "function",
    "functor",
    "if",
    "in",
    "include",
    "inherit",
    "inherit!",
    "initializer",
    "land",
    "lazy",
    "let",
    "lor",
    "lsl",
    "lsr",
    "lxor",
    "match",
    "method",
    "method!",
    "mod",
    "module",
    "mutable",
    "new",
    "object",
    "of",
    "open",
    "open!",
    "or",
    "parser",
    "private",
    "rec",
    "sig",
    "struct",
    "then",
    "to",
    "try",
    "type",
    "val",
    "val!",
    "value",
    "virtual",
    "when",
    "while",
    "with"
  ];

  const BUILT_INS = [
    "array",
    "bool",
    "bytes",
    "char",
    "exn",
    "float",
    "in_channel",
    "int",
    "int32",
    "int64",
    "lazy_t",
    "list",
    "nativeint",
    "out_channel",
    "ref",
    "string",
    "unit"
  ];

  const LITERALS = [
    "false",
    "true"
  ];

  const EMPTY_LIST_OR_UNIT = {
    scope: "literal",
    match: /\[(?:\|\|)?\]|\(\)/
  };

  const TYPE_VARIABLE = {
    scope: "symbol",
    match: /'[A-Za-z_](?!')[\w']*/
    // the grammar is ambiguous on how 'a'b should be interpreted but not the compiler
  };

  const POLYMORPHIC_VARIANT = {
    scope: "type",
    match: /`[A-Z][\w']*/
  };

  const TYPE = {
    scope: "type",
    match: /\b[A-Z][\w']*/
  };

  // don't color identifiers, but safely catch all identifiers with '
  const IDENTIFIER = {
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
    name: "OCaml",
    aliases: ["ml"],
    keywords: {
      $pattern: /[a-z_]\w*!?/,
      keyword: KEYWORDS,
      built_in: BUILT_INS,
      literal: LITERALS
    },
    contains: [
      EMPTY_LIST_OR_UNIT,
      COMMENT,
      QUOTED_STRING,
      TYPE_VARIABLE,
      POLYMORPHIC_VARIANT,
      TYPE,
      IDENTIFIER,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      NUMBER
    ]
  };
}
