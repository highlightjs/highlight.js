/*
Language: FIX
Website: https://www.fixtrading.org/
Category: protocols
*/

/** @type LanguageFn */
export default function(hljs) {
  // FIX messages are sequences of tagged fields, each terminated by the
  // unit-separator control character (SOH, \u0001); the printable glyph \u2401
  // is accepted as a separator alias. One field is a tag number, an "=",
  // and a value running up to the next separator.
  //
  // Multi-match: piece 1 (tag number) is `attr`, piece 2 ("=") is
  // `punctuation`, piece 3 (value, possibly empty) is `string`. The value
  // piece stops at a separator or end of input, so no end pattern or
  // exclusion flags are needed.
  // The tag piece is anchored to the start of input or to a separator,
  // so an incomplete tag cannot backtrack and rescan the field run.
  const FIELD = {
    match: [
      /(?<![^\u2401\u0001])[^\u2401\u0001=]+/,
      /=/,
      /[^\u2401\u0001]*/
    ],
    beginScope: {
      1: 'attr',
      2: 'punctuation',
      3: 'string'
    }
  };

  return {
    name: 'FIX',
    case_insensitive: true,
    contains: [
      FIELD
    ]
  };
}
