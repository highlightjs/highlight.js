/*
Language: Extended Backus-Naur Form
Website: https://en.wikipedia.org/wiki/Extended_Backus–Naur_form
Category: syntax
*/

/** @type LanguageFn */
export default function(hljs) {
  const COMMENT = hljs.COMMENT(/\(\*/, /\*\)/);

  // A non-terminal name at the start of a production, e.g. `digit`.
  const NON_TERMINAL = {
    scope: "attribute",
    match: /^[ ]*[a-zA-Z]+([\s_-]+[a-zA-Z]+)*/
  };

  // A special sequence delimited by `?`, e.g. `?digit?` or an empty
  // `??` (ISO/IEC 14977 §4.19). `[^?\n]*` stops at the first closing
  // `?` and never crosses a line, so two special sequences on one
  // line stay separate.
  const SPECIAL_SEQUENCE = {
    scope: "meta",
    match: /\?[^?\n]*\?/
  };

  // A terminal: single-quoted, double-quoted, or backtick-quoted text.
  const TERMINAL = {
    scope: "string",
    variants: [
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      { begin: /`/, end: /`/ }
    ]
  };

  // The body of a production, from `=` to its terminator (`;` or `.`).
  const RULE_BODY = {
    begin: /=/,
    end: /[.;]/,
    contains: [
      COMMENT,
      SPECIAL_SEQUENCE,
      TERMINAL
    ]
  };

  return {
    name: "Extended Backus-Naur Form",
    contains: [
      COMMENT,
      NON_TERMINAL,
      RULE_BODY
    ]
  };
}
