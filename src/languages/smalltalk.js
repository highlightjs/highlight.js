/*
Language: Smalltalk
Description: Smalltalk is an object-oriented, dynamically typed reflective programming language.
Website: https://en.wikipedia.org/wiki/Smalltalk
Category: system
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const VARIABLE_IDENTIFIER_RE = /[a-z][a-zA-Z0-9_]*/;

  // A single character literal, e.g. `$@`.
  const CHARACTER_LITERAL = {
    scope: "string",
    match: /\$.{1}/
  };

  // A symbol literal, e.g. `#hello`.
  const SYMBOL = {
    scope: "symbol",
    match: regex.concat(/#/, hljs.UNDERSCORE_IDENT_RE)
  };

  // A type name starting with a capital letter.
  const TYPE = {
    scope: "type",
    match: /\b[A-Z][A-Za-z0-9_]*/
  };

  // A keyword argument label, e.g. `method:`.
  const KEYWORD_LABEL = {
    match: regex.concat(VARIABLE_IDENTIFIER_RE, /:/)
  };

  // A temporary-variable block, e.g. `| var1 var2 |`. Unscoped, so
  // the names inside do not match keywords.
  const TEMPORARY_VARIABLES = {
    match: /\|[ ]*[a-z][a-zA-Z0-9_]*([ ]+[a-z][a-zA-Z0-9_]*)*[ ]*\|/
  };

  // An array literal, e.g. `#('123' 123.345 #hello)`.
  const ARRAY = {
    begin: /#\(/,
    end: /\)/,
    contains: [
      hljs.modes.SINGLE_QUOTED_STRING,
      CHARACTER_LITERAL,
      hljs.modes.C_NUMBER,
      SYMBOL
    ]
  };

  return {
    name: "Smalltalk",
    aliases: [ "st" ],
    keywords: [
      "false",
      "nil",
      "self",
      "super",
      "thisContext",
      "true"
    ],
    contains: [
      hljs.COMMENT(/"/, /"/),
      hljs.modes.SINGLE_QUOTED_STRING,
      TYPE,
      KEYWORD_LABEL,
      hljs.modes.C_NUMBER,
      SYMBOL,
      CHARACTER_LITERAL,
      TEMPORARY_VARIABLES,
      ARRAY
    ]
  };
}
