/*
Language: Backus–Naur Form
Website: https://en.wikipedia.org/wiki/Backus–Naur_form
Category: syntax
*/

/** @type LanguageFn */
export default function(hljs) {
  // A rule name on the left-hand side of a definition, e.g. `<syntax>`.
  const ATTRIBUTE = {
    scope: "attribute",
    match: /<[a-z][a-z-]*>/
  };

  // A rule name referenced on the right-hand side; left unscoped.
  const TAG = {
    match: /<[a-z][a-z-]*>/
  };

  // The alternation operator `|`.
  const OPERATOR = {
    scope: "operator",
    match: /\|/
  };

  // The right-hand side of a `::=` definition, running to end of line.
  const RULE_DEFINITION = {
    begin: /::=/,
    beginScope: "operator",
    end: /$/,
    contains: [
      TAG,
      OPERATOR,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING
    ]
  };

  return {
    name: "Backus–Naur Form",
    contains: [
      ATTRIBUTE,
      RULE_DEFINITION
    ]
  };
}
