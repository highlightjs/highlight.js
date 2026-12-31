/*
Language: Smali
Author: Dennis Titze <dennis.titze@gmail.com>
Description: Basic Smali highlighting
Website: https://github.com/JesusFreke/smali
Category: assembler
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;

  const LOW_PRIORITY_INSTRUCTIONS = [
    "add",
    "and",
    "cmp",
    "cmpg",
    "cmpl",
    "const",
    "div",
    "double",
    "float",
    "goto",
    "if",
    "int",
    "long",
    "move",
    "mul",
    "neg",
    "new",
    "nop",
    "not",
    "or",
    "rem",
    "return",
    "shl",
    "shr",
    "sput",
    "sub",
    "throw",
    "ushr",
    "xor"
  ];

  const HIGH_PRIORITY_INSTRUCTIONS = [
    "aget",
    "aput",
    "array",
    "check",
    "execute",
    "fill",
    "filled",
    "goto/16",
    "goto/32",
    "iget",
    "instance",
    "invoke",
    "iput",
    "monitor",
    "packed",
    "sget",
    "sparse"
  ];

  const KEYWORDS = [
    "abstract",
    "bridge",
    "constructor",
    "final",
    "private",
    "protected",
    "public",
    "static",
    "synthetic",
    "system",
    "transient"
  ];

  const KEYWORD = {
    scope: "keyword",
    variants: [
      // `.end method` may appear mid-line after method items; this
      // unanchored form keeps the terminator scoped there.
      { match: /\s*\.end\s+[a-zA-Z0-9]+/ },
      // Directive at line start: `.class`, `.method`. The trailing
      // name is only allowed after `.end`, so `.class` does not
      // swallow the following class name.
      { match: /^[ \t]*\.[a-zA-Z]+/ },
      { match: /\s:[a-zA-Z_0-9]*/ },
      // Access modifiers: whitespace-preceded, and the trailing
      // lookahead keeps `public` out of member names like
      // `publicHelper`, `épublic`, or `publicé`.
      { match: regex.concat(/\s/, regex.either(...KEYWORDS), /(?![\p{L}\p{N}_$-])/u) }
    ]
  };

  // Instructions are only matched when bounded by whitespace on both
  // sides, so `add` does not match inside `padding` or `add-int`, and
  // a suffixed form is not matched twice. The suffix group is `*` in
  // both variants: bare and suffixed forms of either tier are valid.
  const BUILT_IN = {
    scope: "built_in",
    variants: [
      {
        match: regex.concat(
          /\s/,
          regex.either(...LOW_PRIORITY_INSTRUCTIONS),
          /((?:-|\/)[a-zA-Z0-9]+)*(?=\s)/
        )
      },
      {
        match: regex.concat(
          /\s/,
          regex.either(...HIGH_PRIORITY_INSTRUCTIONS),
          /((?:-|\/)[a-zA-Z0-9]+)*(?=\s)/
        )
      }
    ]
  };

  const CLASS = {
    scope: "title.class",
    match: /L[^\(;:\n]*;/
  };

  // Register operands only: preceded by line start, whitespace, `{`,
  // a comma, or a range dot (`v0..v2`), and not followed by a name
  // character, `(`, or a (possibly spaced) `:` — so member names
  // like `ipv0`, `v0()`, and fields like `v0 : I` stay plain.
  const REGISTER = {
    scope: "variable",
    match: /(?<=^|\s|[{,]|\.)[vp][0-9]+(?![\p{L}\p{N}_$(-]|[\t ]*:)/u

  };

  return {
    name: "Smali",
    unicodeRegex: true,
    contains: [
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.HASH_COMMENT,
      KEYWORD,
      BUILT_IN,
      CLASS,
      REGISTER
    ]
  };
}
