/*
Language: Clojure REPL
Description: Clojure REPL sessions
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Requires: clojure.js
Website: https://clojure.org
Category: lisp
*/

const INPUT_LINE = {
  // Namespace prompts, bare prompts, and indented #_=> continuation prompts.
  begin: /^(?:[\w.-]+|\s*#_)?=>/,
  beginScope: "meta.prompt",
  end: /$/,
  subLanguage: "clojure"
};

/** @type LanguageFn */
export default function() {
  return {
    name: "Clojure REPL",
    contains: [INPUT_LINE]
  };
}
