/*
Language: Shell Session
Requires: bash.js
Author: TSUYUSATO Kitsune <make.just.on@gmail.com>
Category: common
Audit: 2020
*/

const COMMAND = {
  end: /[^\\](?=\s*$)/,
  subLanguage: "bash"
};

const PROMPT = {
  scope: "meta.prompt",
  // Keep whitespace out of the prompt prefix so "echo /path/to/home > t.exe" stays plain.
  begin: /^\s{0,3}[./~\w\d[\]()@-]*[>%$#][ ]?/,
  starts: COMMAND
};

/** @type LanguageFn */
export default function() {
  return {
    name: "Shell Session",
    aliases: [
      "console",
      "shellsession"
    ],
    contains: [PROMPT]
  };
}
