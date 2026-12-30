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
    end: /(?=:)/,
  };

  // The header row (`ncalls  tottime  filename:lineno(function)`), whose
  // column names are keywords and punctuation is scoped as punctuation.
  const HEADER_ROW = {
    begin: /^\s*(ncalls|tottime|cumtime)/,
    end: /$/,
    keywords: 'ncalls tottime cumtime filename percall lineno function',
    contains: [
      { match: /[:()]/, scope: 'punctuation' }
    ]
  };

  // A parenthesized function name, e.g. `(__cmp__)`: only the inner name
  // is a string; the parentheses stay plain.
  const CALL_ARGS = {
    match: [
      /\(/,
      /.*?/,
      /\)$/
    ],
    beginScope: {
      2: 'string'
    }
  };

  return {
    name: 'Python profiler',
    contains: [
      hljs.modes.C_NUMBER,
      FILENAME,
      HEADER_ROW,
      { match: /function calls(?=\s)/ },
      hljs.modes.APOS_STRING,
      hljs.modes.QUOTE_STRING,
      CALL_ARGS
    ]
  };
}
