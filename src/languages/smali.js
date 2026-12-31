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
      // Directive at line start: `.class`, `.method`, or `.end method`.
      // The trailing name is only allowed after `.end`, so `.class`
      // does not swallow the following class name.
      { match: /^[ \t]*\.(?:end[ \t]+[a-zA-Z0-9]+|[a-zA-Z]+)/ },
      { match: /\s:[a-zA-Z_0-9]*/ },
      { match: regex.concat(/\b/, regex.either(...KEYWORDS)) }
    ]
  };

  // Instructions are only matched when bounded by whitespace on both
  // sides, so `add` does not match inside `padding` or `add-int`, and
  // a suffixed form is not matched twice. High-priority instructions
  // (invoke, aget, ...) may appear bare or suffixed; low-priority ones
  // (add, const, ...) appear bare or with a required suffix.
  const BUILT_IN = {
    scope: "built_in",
    variants: [
      { match: regex.concat(/\s/, regex.either(...LOW_PRIORITY_INSTRUCTIONS), /(?=\s)/) },
      {
        match: regex.concat(
          /\s/,
          regex.either(...LOW_PRIORITY_INSTRUCTIONS),
          /((?:-|\/)[a-zA-Z0-9]+)+(?=\s)/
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

  const REGISTER = {
    scope: "variable",
    match: /[vp][0-9]+/
  };

  return {
    name: "Smali",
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
