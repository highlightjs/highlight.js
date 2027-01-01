/*
Language: Erlang REPL
Author: Sergey Ignatov <sergey@ignatov.spb.su>
Website: https://www.erlang.org
Category: functional
*/

const KEYWORDS = {
  built_in: [
    "self",
    "spawn",
    "spawn_link"
  ],
  keyword: [
    "after",
    "and",
    "andalso",
    "band",
    "begin",
    "bnot",
    "bor",
    "bsl",
    "bsr",
    "bxor",
    "case",
    "catch",
    "cond",
    "div",
    "end",
    "fun",
    "if",
    "let",
    "not",
    "of",
    "or",
    "orelse",
    "query",
    "receive",
    "rem",
    "try",
    "when",
    "xor"
  ]
};

const PROMPT = {
  scope: "meta.prompt",
  match: /^[0-9]+> /
};

const NUMBER = {
  scope: "number",
  match: /\b(\d+(_\d+)*#[a-fA-F0-9]+(_[a-fA-F0-9]+)*|\d+(_\d+)*(\.\d+(_\d+)*)?([eE][-+]?\d+)?)/
};

// Keep these matches unscoped to preserve which text reaches keyword processing.
const MACRO = { match: /\?(::)?([A-Z]\w*)((::)[A-Z]\w*)*/ };
const ARROW = { match: /->/ };
const OK_ATOM = { match: /ok/ };
const SEND = { match: /!/ };
const ATOM = {
  match: /(\b[a-z'][a-zA-Z0-9_']*:[a-z'][a-zA-Z0-9_']*)|(\b[a-z'][a-zA-Z0-9_']*)/
};
const VARIABLE = { match: /[A-Z][a-zA-Z0-9_']*/ };

/** @type LanguageFn */
export default function(hljs) {
  const COMMENT = hljs.modes.COMMENT(/%/, /$/);

  return {
    name: "Erlang REPL",
    keywords: KEYWORDS,
    contains: [
      PROMPT,
      COMMENT,
      NUMBER,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      MACRO,
      ARROW,
      OK_ATOM,
      SEND,
      ATOM,
      VARIABLE
    ]
  };
}
