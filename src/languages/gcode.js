/*
Language: G-code (ISO 6983)
Contributors: Adam Joseph Cook <adam.joseph.cook@gmail.com>
Description: G-code syntax highlighter for Fanuc and other common CNC machine tool controls.
Website: https://www.sis.se/api/document/preview/911952/
Category: hardware
*/

/** @type LanguageFn */
export default function(hljs) {
  const { regex } = hljs;

  const GCODE_KEYWORDS = {
    $pattern: /[A-Z]+|%/,
    keyword: [
      // start/end of program
      "%",

      // comparisons
      "AND",
      "EQ",
      "GE",
      "GT",
      "LE",
      "LT",
      "NE",
      "OR",
      "XOR",

      // controls
      "CALL",
      "DO",
      "END",
      "GOTO",
      "WH",
      "WHILE",

      // conditions
      "ELSE",
      "ENDIF",
      "IF",
      "THEN",

      // scoping
      "ENDSUB",
      "SUB"
    ],
    built_in: [
      "ABS",
      "ACOS",
      "ASIN",
      "ATAN",
      "COS",
      "EXISTS",
      "EXP",
      "FIX",
      "FUP",
      "LN",
      "ROUND",
      "SIN",
      "SQRT",
      "TAN"
    ]
  };

  const LETTER_BOUNDARY_RE = /(?<![A-Z])/;
  const NUMBER_RE = /[+-]?(?:(?:\.\d+)|(?:\d+)(?:\.\d*)?)/;

  const GENERAL_MISC_FUNCTION_RE = /[GM]\s*\d+(?:\.\d+)?/;
  const TOOLS_RE = /T\s*\d+/;
  const SUBROUTINE_RE = /O\s*\d+/;
  const SUBROUTINE_NAMED_RE = /O<.+>/;
  const AXES_RE = /[ABCUVWXYZ]\s*/;
  const PARAMETERS_RE = /[FHIJKPQRS]\s*/;

  const PAREN_COMMENT = hljs.COMMENT(/\(/, /\)/);
  const SEMI_COMMENT = hljs.COMMENT(/;/, /$/);

  const GCODE_FN = {
    scope: "title.function",
    variants: [
      // G General functions: G0, G5.1, G5.2, …
      // M Misc functions: M0, M55.6, M199, …
      { match: regex.concat(LETTER_BOUNDARY_RE, GENERAL_MISC_FUNCTION_RE) },
      // T Tools
      { match: regex.concat(LETTER_BOUNDARY_RE, TOOLS_RE) }
    ]
  };

  const SYMBOL = {
    scope: "symbol",
    variants: [
      // O Subroutine ID: O100, O110, …
      { match: regex.concat(LETTER_BOUNDARY_RE, SUBROUTINE_RE) },
      // O Subroutine name: O<some>, …
      { match: regex.concat(LETTER_BOUNDARY_RE, SUBROUTINE_NAMED_RE) },
      // Checksum at end of line: *71, *199, …
      { match: /\*\s*\d+\s*$/ }
    ]
  };

  const LINE_NUMBER = {
    // N Line number: N1, N2, N1020, …
    scope: "operator",
    match: /^N\s*\d+/
  };

  const VARIABLE = {
    scope: "variable",
    match: /-?#\s*\d+/
  };

  const AXIS = {
    // Physical axes
    scope: "property",
    match: regex.concat(LETTER_BOUNDARY_RE, AXES_RE, NUMBER_RE)
  };

  const PARAM = {
    // Different types of parameters
    scope: "params",
    match: regex.concat(LETTER_BOUNDARY_RE, PARAMETERS_RE, NUMBER_RE)
  };

  const GCODE_CODE = [
    PAREN_COMMENT,
    SEMI_COMMENT,
    hljs.APOS_STRING_MODE,
    hljs.QUOTE_STRING_MODE,
    hljs.C_NUMBER_MODE,
    GCODE_FN,
    SYMBOL,
    LINE_NUMBER,
    VARIABLE,
    AXIS,
    PARAM
  ];

  return {
    name: "G-code (ISO 6983)",
    aliases: [ "nc" ],
    // Some implementations (CNC controls) of G-code are interoperable with uppercase and lowercase letters seamlessly.
    // However, most prefer all uppercase and uppercase is customary.
    case_insensitive: true,
    keywords: GCODE_KEYWORDS,
    contains: GCODE_CODE
  };
}
