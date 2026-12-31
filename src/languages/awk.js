/*
Language: Awk
Author: Matthew Daly <matthewbdaly@gmail.com>
Website: https://www.gnu.org/software/gawk/manual/gawk.html
Description: language definition for Awk scripts
Category: scripting
*/

const BARE_VARIABLE = {
  match: /\$[\w\d#@][\w\d_]*/
};

const BRACED_VARIABLE = {
  match: /\$\{(.*?)\}/
};

const VARIABLE = {
  scope: "variable",
  variants: [
    BARE_VARIABLE,
    BRACED_VARIABLE
  ]
};

const KEYWORDS = [
  "BEGIN",
  "END",
  "break",
  "continue",
  "delete",
  "do",
  "else",
  "exit",
  "for",
  "func",
  "function",
  "if",
  "in",
  "next",
  "nextfile",
  "while"
];

const TRIPLE_SINGLE_QUOTED_STRING = {
  begin: /(u|b)?r?'''/,
  end: /'''/
};

const TRIPLE_DOUBLE_QUOTED_STRING = {
  begin: /(u|b)?r?"""/,
  end: /"""/
};

const PREFIXED_SINGLE_QUOTED_STRING = {
  begin: /(u|r|ur)'/,
  end: /'/
};

const PREFIXED_DOUBLE_QUOTED_STRING = {
  begin: /(u|r|ur)"/,
  end: /"/
};

const SINGLE_QUOTED_BYTE_STRING = {
  begin: /(b|br)'/,
  end: /'/
};

const DOUBLE_QUOTED_BYTE_STRING = {
  begin: /(b|br)"/,
  end: /"/
};

/** @type LanguageFn */
export default function(hljs) {
  const STRING = {
    scope: "string",
    contains: [ hljs.modes.BACKSLASH_ESCAPE ],
    variants: [
      TRIPLE_SINGLE_QUOTED_STRING,
      TRIPLE_DOUBLE_QUOTED_STRING,
      PREFIXED_SINGLE_QUOTED_STRING,
      PREFIXED_DOUBLE_QUOTED_STRING,
      SINGLE_QUOTED_BYTE_STRING,
      DOUBLE_QUOTED_BYTE_STRING,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING
    ]
  };
  return {
    name: "Awk",
    keywords: KEYWORDS,
    contains: [
      VARIABLE,
      STRING,
      hljs.modes.REGEXP,
      hljs.modes.HASH_COMMENT,
      hljs.modes.NUMBER
    ]
  };
}
