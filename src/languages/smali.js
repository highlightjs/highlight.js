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

  const INSTRUCTIONS = [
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
    "xor",
    "aget",
    "aput",
    "array",
    "check",
    "execute",
    "fill",
    "filled",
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

  const TRIVIA = /(?:[ \t\n]|#[^\n]*\n)*/;

  const ACCESS_MODIFIER = {
    scope: "keyword",
    match: regex.concat(
      /[ \t\n]/,
      regex.either(...KEYWORDS),
      /(?=[ \t\n#]|$)/,
      regex.negativeLookahead(regex.concat(TRIVIA, /[:(]/))
    )
  };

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
      { match: /\s:[a-zA-Z_0-9]*/ }
    ]
  };

  const BUILT_IN = {
    scope: "built_in",
    match: regex.concat(
      /[ \t\n]/,
      regex.either(...INSTRUCTIONS),
      /(?:[-/][a-zA-Z0-9]+)*(?=[ \t\n#]|$)/
    )
  };

  const CLASS = {
    scope: "title.class",
    match: /L[^\(;:\n]*;/
  };

  const QUOTED_NAME = { match: /`(?:\\[^\n]|[^`\\\n])*`/ };

  // Member names may look like registers and can be split from their
  // type or prototype by whitespace or a comment.
  const MEMBER_HEADER = {
    end: /(?=[:(,={}]|^[ \t]*\.)/,
    contains: [hljs.modes.HASH_COMMENT, QUOTED_NAME],
    variants: [
      {
        begin: /(?:^[ \t]*|(?<=[ \t\n]))\.(?:field|method)(?=[ \t\n#]|$)/,
        beginScope: "keyword",
        contains: [hljs.modes.HASH_COMMENT, QUOTED_NAME, ACCESS_MODIFIER]
      },
      {
        begin: /->/,
        beginScope: "operator"
      }
    ]
  };

  // An unqualified field reference can follow a comma or `@`.
  const BARE_FIELD_REFERENCE = {
    match: /(?<=[,@][ \t\n]*)[vp][0-9]+(?=[ \t]*:)/
  };

  // A colon alone is not a member boundary: it can introduce a label
  // immediately after an instruction's last operand.
  const REGISTER = {
    scope: "variable",
    match: regex.concat(
      /(?<=^|[ \t\n{,]|\.\.)[vp][0-9]+(?=[ \t\n#,:}]|\.\.|$)/,
      regex.negativeLookahead(regex.concat(TRIVIA, /\(/))
    )
  };

  return {
    name: "Smali",
    unicodeRegex: true,
    contains: [
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.HASH_COMMENT,
      MEMBER_HEADER,
      QUOTED_NAME,
      KEYWORD,
      ACCESS_MODIFIER,
      BUILT_IN,
      CLASS,
      BARE_FIELD_REFERENCE,
      REGISTER
    ]
  };
}
