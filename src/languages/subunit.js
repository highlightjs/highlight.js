/*
Language: SubUnit
Website: https://pypi.org/project/python-subunit/
Category: protocols
*/

/** @type LanguageFn */
export default function(hljs) {
  // A multi-line detail block: opens with "[" on its own line (optionally
  // "[multipart") and closes with a "]" line; the enclosed text is a string.
  const DETAILS = {
    scope: 'string',
    begin: /\[\n(multipart)?/,
    end: /\]\n/
  };

  // An ISO-like timestamp, e.g. 2016-03-13 18:12:37.231080Z.
  const TIME = {
    scope: 'string',
    match: /\d{4}-\d{2}-\d{2}(\s+)\d{2}:\d{2}:\d{2}\.\d+Z/
  };

  // A signed progress delta, e.g. +5 or -91.
  const PROGRESSVALUE = {
    scope: 'string',
    match: /(\+|-)\d+/
  };

  // Line-initial SubUnit directives: result lines (test / testing / success /
  // successful / failure / error / skip / xfail / uxsuccess), plus progress,
  // tags and time. Case is folded at the language level (case_insensitive).
  const KEYWORDS = {
    scope: 'keyword',
    variants: [
      { match: /^(test|testing|success|successful|failure|error|skip|xfail|uxsuccess)(:?)\s+(test)?/ },
      { match: /^progress(:?)(\s+)?(pop|push)?/ },
      { match: /^tags:/ },
      { match: /^time:/ }
    ]
  };

  return {
    name: 'SubUnit',
    case_insensitive: true,
    contains: [
      DETAILS,
      TIME,
      PROGRESSVALUE,
      KEYWORDS
    ]
  };
}
