/*
Language: HTTP
Requires: json.js, xml.js
Description: HTTP requests and responses, with JSON and XML bodies
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Category: protocols, web
Website: https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview

JSON and XML bodies are highlighted only if those grammars are registered too.
`loadLanguage('http')` and `highlightElement()` load this grammar alone, so load
all three before you highlight; without them, bodies are plain text:

  await hljs.loadLanguages(['http', 'json', 'xml']);
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const VERSION = /HTTP\/([32]|1\.[01])/;
  const RESPONSE_LINE = regex.concat(/^/, VERSION, / \d{3}/);
  const REQUEST_LINE = regex.concat(/^[A-Z]+ .*? /, VERSION, /$/);

  const RESPONSE = {
    begin: regex.lookahead(RESPONSE_LINE),
    end: /$/,
    contains: [
      {
        scope: 'meta',
        match: VERSION
      },
      {
        scope: 'number',
        match: /\b\d{3}\b/
      }
    ]
  };
  const REQUEST = {
    match: [
      /^[A-Z]+/,
      / /,
      /.*?/,
      / /,
      VERSION,
      /$/
    ],
    scope: {
      1: 'keyword',
      3: 'string',
      5: 'meta'
    }
  };
  const HEADER = {
    begin: [
      /^[A-Za-z][A-Za-z0-9-]*/,
      /:/
    ],
    beginScope: {
      1: 'attribute',
      2: 'punctuation'
    },
    end: /$/
  };
  // The first blank line starts the body, and its first character picks the
  // language. The body ends only at the next start line, not at a matching
  // bracket or tag, so truncated JSON and unclosed HTML tags still highlight.
  const BODY = {
    end: regex.lookahead(regex.either(RESPONSE_LINE, REQUEST_LINE)),
    variants: [
      {
        begin: /\n\n(?=\s*[{[])/,
        excludeBegin: true,
        subLanguage: 'json'
      },
      {
        begin: /\n\n(?=\s*<)/,
        excludeBegin: true,
        subLanguage: 'xml'
      },
      // any other body is plain text; this must come last
      { begin: /\n\n/ }
    ]
  };

  return {
    name: 'HTTP',
    aliases: [ 'https' ],
    contains: [
      RESPONSE,
      REQUEST,
      // headers are also allowed without a start line
      HEADER,
      BODY
    ]
  };
}
