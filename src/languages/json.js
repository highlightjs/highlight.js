/*
Language: JSON
Description: JSON (JavaScript Object Notation) is a lightweight data-interchange format.
Websites: http://www.json.org, https://www.json5.org
Category: common, protocols, web
*/

import { EXTENDED_NUMBER_MODE } from "./lib/ecmascript";

/** @type LanguageFn */
export default function(hljs) {
  // An attribute name: a quoted string immediately before a colon.
  const ATTRIBUTE = {
    scope: "attr",
    begin: /(("(\\.|[^\\"\n])*")|('(\\.|[^\\'\n])*'))(?=\s*:)/
  };

  const PUNCTUATION = {
    match: /[{}[\],:]/,
    scope: "punctuation"
  };

  const LITERALS = [
    "true",
    "false",
    "null"
  ];

  // Literals are matched as a mode (not just `keywords`) so they get a
  // wrapping `literal` scope around the inner keyword.
  const LITERAL = {
    scope: "literal",
    beginKeywords: LITERALS.join(" ")
  };

  return {
    name: "JSON",
    aliases: ["jsonc", "json5"],
    keywords: {
      literal: LITERALS
    },
    contains: [
      ATTRIBUTE,
      PUNCTUATION,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      LITERAL,
      EXTENDED_NUMBER_MODE,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT
    ]
  };
}
