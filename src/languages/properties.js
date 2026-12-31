/*
Language: .properties
Contributors: Valentin Aitken <valentin@nalisbg.com>, Egor Rogov <e.rogov@postgrespro.ru>
Website: https://en.wikipedia.org/wiki/.properties
Category: config
*/

/** @type LanguageFn */
export default function(hljs) {
  const { concat } = hljs.regex;
  const KEY_RE = /(?:[^\\:= \t\n]|\\.)+/;
  const DELIMITER_RE = /[ \t]*[:=][ \t]*|[ \t]+/;

  const COMMENT = hljs.modes.COMMENT(/^\s*[!#]/, /$/);
  const VALUE_ESCAPE = {
    match: /\\[\\\n]/
  };
  const VALUE = {
    scope: "string",
    end: /$/,
    contains: [VALUE_ESCAPE]
  };

  const KEY_VALUE_PAIR = {
    match: [KEY_RE, DELIMITER_RE],
    scope: { 1: "attr" },
    starts: VALUE
  };
  const KEY_WITHOUT_VALUE = {
    match: concat(KEY_RE, /[ \t]*$/),
    scope: "attr"
  };

  return {
    name: ".properties",
    case_insensitive: true,
    contains: [
      COMMENT,
      KEY_VALUE_PAIR,
      KEY_WITHOUT_VALUE
    ]
  };
}
