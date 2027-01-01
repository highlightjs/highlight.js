/*
Language: Tagger Script
Description: Syntax Highlighting for the Tagger Script as used by MusicBrainz Picard.
Website: https://picard.musicbrainz.org
Category: scripting
*/

/** @type LanguageFn */
export default function(hljs) {
  // A `$noop(...)` block, treated as a comment.
  const NOOP = {
    scope: "comment",
    begin: /\$noop\(/,
    end: /\)/,
    contains: [
      { match: /\\[()]/ },
      {
        begin: /\(/,
        end: /\)/,
        contains: [
          { match: /\\[()]/ },
          "self"
        ]
      }
    ]
  };

  // A function call, e.g. `$upper(...)`.
  const FUNCTION = {
    scope: "keyword",
    match: /\$[_a-zA-Z0-9]+(?=\()/
  };

  // A variable reference, e.g. `%artist%`.
  const VARIABLE = {
    scope: "variable",
    match: /%[_a-zA-Z0-9:]+%/
  };

  // A unicode escape sequence, e.g. `\u0041`.
  const ESCAPE_SEQUENCE_UNICODE = {
    scope: "symbol",
    match: /\\u[a-fA-F0-9]{4}/
  };

  // An escape sequence, e.g. `\n` or `\%`.
  const ESCAPE_SEQUENCE = {
    scope: "symbol",
    match: /\\[\\nt$%,()]/
  };

  return {
    name: "Tagger Script",
    contains: [
      NOOP,
      FUNCTION,
      VARIABLE,
      ESCAPE_SEQUENCE,
      ESCAPE_SEQUENCE_UNICODE
    ]
  };
}
