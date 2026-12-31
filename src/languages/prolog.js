/*
Language: Prolog
Description: Prolog is a general purpose logic programming language associated with artificial intelligence and computational linguistics.
Author: Raivo Laanemets <raivo@infdot.com>
Website: https://en.wikipedia.org/wiki/Prolog
Category: functional
*/

/** @type LanguageFn */
export default function(hljs) {
  // Atoms start with a lowercase letter.
  const ATOM = {
    match: /[a-z][A-Za-z0-9_]*/
  };

  // Variables start with an uppercase letter or an underscore.
  const VARIABLE = {
    scope: "symbol",
    variants: [
      { match: /[A-Z][a-zA-Z0-9_]*/ },
      { match: /_[A-Za-z0-9_]*/ }
    ]
  };

  const PARENTHESES = {
    begin: /\(/,
    end: /\)/
  };

  const LIST = {
    begin: /\[/,
    end: /\]/
  };

  const LINE_COMMENT = hljs.COMMENT(/%/, /$/);

  const BACKTICK_STRING = {
    scope: "string",
    begin: /`/,
    end: /`/,
    contains: [hljs.modes.BACKSLASH_ESCAPE]
  };

  // Character codes such as 0'a.
  const CHARACTER_CODE = {
    scope: "string",
    match: /0'(\\'|.)/
  };

  // The space character code, 0'\s.
  const SPACE_CODE = {
    scope: "string",
    match: /0'\\s/
  };

  const PREDICATE_OPERATOR = {
    scope: "operator",
    match: /:-/
  };

  const inner = [
    ATOM,
    VARIABLE,
    PARENTHESES,
    PREDICATE_OPERATOR,
    LIST,
    LINE_COMMENT,
    hljs.modes.C_BLOCK_COMMENT,
    hljs.modes.DOUBLE_QUOTED_STRING,
    hljs.modes.SINGLE_QUOTED_STRING,
    BACKTICK_STRING,
    CHARACTER_CODE,
    SPACE_CODE,
    hljs.modes.C_NUMBER
  ];

  PARENTHESES.contains = inner;
  LIST.contains = inner;

  return {
    name: "Prolog",
    contains: [
      ...inner
    ]
  };
}
