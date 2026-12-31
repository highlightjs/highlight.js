/*
Language: STEP Part 21
Description: STEP Part 21 is the ISO 10303-21 file format for exchanging product data, such as CAD models.
Website: https://en.wikipedia.org/wiki/ISO_10303-21
Category: common
*/

/** @type LanguageFn */
export default function(hljs) {
  const IDENT_RE = /[A-Z_][A-Z0-9_.]*/;

  const KEYWORDS = {
    $pattern: IDENT_RE,
    keyword: [
      "DATA",
      "ENDSEC",
      "HEADER"
    ]
  };

  const START = {
    scope: "meta.processing",
    match: /^ISO-10303-21;/
  };

  const CLOSE = {
    scope: "meta.processing",
    match: /^END-ISO-10303-21;/
  };

  // A single-quoted string, e.g. `'CUBE_4SQUARE'`.
  const STRING = {
    scope: "string",
    begin: /'/,
    end: /'/
  };

  // An entity reference, e.g. `#1` or `#10`.
  const SYMBOL = {
    scope: "symbol",
    begin: /#/,
    end: /\d+/
  };

  return {
    name: "STEP Part 21",
    aliases: [
      "p21",
      "step",
      "stp"
    ],
    case_insensitive: true, // STEP 21 is case insensitive in theory, in practice all non-comments are capitalized.
    keywords: KEYWORDS,
    contains: [
      START,
      CLOSE,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      hljs.modes.C_NUMBER,
      hljs.modes.APOS_STRING,
      hljs.modes.QUOTE_STRING,
      STRING,
      SYMBOL
    ]
  };
}
