/*
Language: Python profiler
Description: Python profiler results
*/

/** @type LanguageFn */
export default function(hljs) {
  // A filename immediately before its line number, e.g. `rrule.py:`. Unscoped;
  // only the colon boundary matters, so the end is a lookahead.
  const FILENAME = {
    begin: /[a-zA-Z_][\da-zA-Z_]+\.[\da-zA-Z_]{1,3}/,
    end: /(?=:)/
  };

  // The header row (`ncalls  tottime  filename:lineno(function)`), whose
  // column names are keywords and punctuation is scoped as punctuation.
  const HEADER_ROW = {
    begin: /^\s*(ncalls|tottime|cumtime)/,
    end: /$/,
    keywords: [
      "cumtime",
      "filename",
      "function",
      "lineno",
      "ncalls",
      "percall",
      "tottime"
    ],
    contains: [
      { match: /[:()]/, scope: "punctuation" }
    ]
  };

  // A parenthesized function name, e.g. `(__cmp__)`: only the inner name
  // is a string; the parentheses stay plain.
  const FUNCTION_NAME = {
    match: [
      /\(/,
      /[^\n()]*(\([^()\n]*(\([^()\n]*\)[^\n()]*)*\)[^\n()]*)*/,
      /\)$/
    ],
    beginScope: {
      2: "string"
    }
  };

  return {
    name: "Python profiler",
    contains: [
      hljs.modes.C_NUMBER,
      FILENAME,
      HEADER_ROW,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      FUNCTION_NAME
    ]
  };
}
