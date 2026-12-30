/*
Language: Augmented Backus-Naur Form
Author: Alex McKibben <alex@nullscope.net>
Website: https://tools.ietf.org/html/rfc5234
Category: syntax
Audit: 2020
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const IDENT = /[a-zA-Z][a-zA-Z0-9-]*/;

  const KEYWORDS = [
    "ALPHA",
    "BIT",
    "CHAR",
    "CR",
    "CRLF",
    "CTL",
    "DIGIT",
    "DQUOTE",
    "HEXDIG",
    "HTAB",
    "LF",
    "LWSP",
    "OCTET",
    "SP",
    "VCHAR",
    "WSP"
  ];

  const COMMENT = hljs.COMMENT(/;/, /$/);

  // Prose values in <...> per RFC 5234 §4 are plain text: no nested modes,
  // so operators inside them stay unscoped. The lookahead requires a
  // closing > on the same line so an unterminated < cannot swallow the
  // following rule while editing.
  const PROSE_VALUE = {
    scope: "meta",
    begin: /<(?=[^\n]*>)/,
    end: />/
  };

  const TERMINAL_BINARY = {
    scope: "symbol",
    match: /%b[0-1]+(-[0-1]+|(\.[0-1]+)+)?/
  };

  const TERMINAL_DECIMAL = {
    scope: "symbol",
    match: /%d[0-9]+(-[0-9]+|(\.[0-9]+)+)?/
  };

  const TERMINAL_HEXADECIMAL = {
    scope: "symbol",
    match: /%x[0-9A-F]+(-[0-9A-F]+|(\.[0-9A-F]+)+)?/
  };

  const CASE_SENSITIVITY = {
    scope: "symbol",
    match: /%[si](?=".*")/
  };

  // Structural operators define ABNF's semantics but currently render unstyled.
  const REPETITION = {
    scope: "operator",
    match: /\*/
  };

  const ALTERNATION = {
    scope: "operator",
    match: /\//
  };

  const GROUPING = {
    scope: "punctuation",
    match: /[()\[\]]/
  };

  const RULE_DECLARATION = {
    scope: "attribute",
    // Anchored rule names only—not any identifier followed by =; prevents false positives inside <...> prose
    match: regex.concat(/(?<=^|\s)/, IDENT, /(?=\s*=)/)
  };

  const ASSIGNMENT = {
    scope: "operator",
    match: /=\/?/
  };

  return {
    name: 'Augmented Backus-Naur Form',
    keywords: KEYWORDS,
    contains: [
      ASSIGNMENT,
      RULE_DECLARATION,
      COMMENT,
      PROSE_VALUE,       // Protects <...> prose from operator/punctuation scoping per RFC 5234 §4
      TERMINAL_BINARY,
      TERMINAL_DECIMAL,
      TERMINAL_HEXADECIMAL,
      CASE_SENSITIVITY,
      REPETITION,
      ALTERNATION,
      GROUPING,
      hljs.modes.QUOTE_STRING,
      hljs.modes.NUMBER
    ]
  };
}
