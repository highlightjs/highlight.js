/*
Language: Node REPL
Requires: javascript.js
Author: Marat Nagayev <nagaevmt@yandex.ru>
Category: scripting
*/

const JAVASCRIPT_INPUT = {
  end: /$/,
  subLanguage: "javascript"
};

const PROMPT_SEPARATOR = {
  // a space separates the REPL prefix from the actual code
  // this is purely for cleaner HTML output
  end: / |$/,
  starts: JAVASCRIPT_INPUT
};

const PROMPT = {
  scope: "meta.prompt",
  begin: /^(?:>|\.\.\.)(?=[ ]|$)/,
  starts: PROMPT_SEPARATOR
};

/** @type LanguageFn */
export default function(hljs) {
  return {
    name: "Node REPL",
    contains: [PROMPT]
  };
}
