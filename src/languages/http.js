/*
Language: HTTP
Requires: json.js, xml.js
Description: HTTP requests and responses, with bodies highlighted via Content-Type
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Category: protocols, web
Website: https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview

A body is highlighted only if the grammar for its Content-Type is registered too:
css, graphql, javascript, json, markdown, xml, or yaml. `loadLanguage('http')` and
`highlightElement()` load this grammar alone, so load the ones that you need before
you highlight; without them, bodies are plain text, with no error or warning:

  await hljs.loadLanguages(['http', 'json', 'xml']);

If a message has a body of another type, load that grammar too. For example, if
the response to highlight contains YAML:

  await hljs.loadLanguages(['http', 'json', 'xml', 'yaml']);
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;

  const VERSION_RE = /HTTP\/\d(?:\.\d)?/;
  const RESPONSE_START = regex.lookahead(regex.concat(/^/, VERSION_RE, / \d{3}/));
  const REQUEST_START = regex.lookahead(regex.concat(/^[A-Z]+ .*? /, VERSION_RE, /$/));
  // HTTP/2 and HTTP/3 pseudo-headers (RFC 9113 8.3), as shown by browser
  // tools and logs, start with a colon, such as ":status: 500".
  const HEADER_NAME_RE = /(?::[a-z]+|[A-Za-z][A-Za-z0-9-]*)/;

  // The input is one message: a start line, headers, a blank line, then a body
  // that runs to the end. The Content-Type header is the only heuristic that
  // picks the body's language. That choice lives in `match._priv_context`, the
  // engine's experimental per-parse context (#4634). Embedded parses share the
  // context, so this grammar keeps its data under its own key. The start line
  // creates a new object, so a Content-Type line above it does not apply.
  /** @param {import('highlight.js/private').EnhancedMatch} match */
  function startMessage(match) {
    match._priv_context.http = {};
  }

  // The most common text bodies. A body of any other type stays plain.
  const BODY_LANGUAGES = [
    "css",
    "graphql",
    "javascript",
    "json",
    "markdown",
    "xml",
    "yaml"
  ];
  // Media types that do not have the name of their grammar. HTML is not XML,
  // but the xml grammar renders it.
  /** @type {Record<string, string>} */
  const BODY_ALIASES = {
    html: "xml",
    jsonl: "json",
    ndjson: "json"
  };

  // The structured suffix names the type, or else the subtype does:
  // application/ld+json, image/svg+xml, text/css, application/x-yaml
  /** @param {import('highlight.js/private').EnhancedMatch} match */
  function detectContentType(match) {
    const type = /[/+](?:x-)?([^/+]+)$/.exec(match[4].toLowerCase());
    // an empty type clears an earlier one
    match._priv_context.http.bodyLanguage = type && (BODY_ALIASES[type[1]] || type[1]);
  }

  // Empty values (e.g. "Content-Type:") still run the callback so they
  // clear any earlier mapped type.
  const MEDIA_TYPE_RE = /[^\s;]*/;
  // Same shape as HEADER plus the media type. Header names are
  // case-insensitive (RFC 9110 5.1); langRe only adds the `i` flag for
  // case-insensitive languages, so the name is spelled with character
  // classes.
  const CONTENT_TYPE = {
    begin: [
      /^[Cc][Oo][Nn][Tt][Ee][Nn][Tt]-[Tt][Yy][Pp][Ee]/,
      /:/,
      /[ \t]*/,
      MEDIA_TYPE_RE
    ],
    beginScope: {
      1: "attribute",
      2: "punctuation"
    },
    end: /$/,
    "on:begin": detectContentType
  };

  const HEADER = {
    begin: [
      regex.concat(/^/, HEADER_NAME_RE),
      /:/
    ],
    beginScope: {
      1: "attribute",
      2: "punctuation"
    },
    end: /$/
  };

  const PSEUDO_STATUS = {
    match: [
      /^:status/,
      /:/,
      /[ \t]*/,
      /\d{3}\b/
    ],
    scope: {
      1: "attribute",
      2: "punctuation",
      4: "number"
    }
  };

  // The blank line starts the body. Each body mode declines when the context
  // names another language.
  /** @param {string} language */
  const makeBody = (language) => ({
    begin: /\n\n/,
    excludeBegin: true,
    end: hljs.MATCH_NOTHING_RE,
    subLanguage: language,
    "on:begin": (
      /** @type {import('highlight.js/private').EnhancedMatch} */ match,
      /** @type {import('highlight.js').CallbackResponse} */ response
    ) => {
      if (match._priv_context.http.bodyLanguage !== language) response.ignoreMatch();
    }
  });

  // The parser enters this mode only from a start line, or from the first header
  // if there is no start line. The body rules are active only here, so a blank
  // line above the message cannot start a body. That is why the context does not
  // need a Boolean to record that a message has started.
  const HEADERS_AND_BODY = {
    end: hljs.MATCH_NOTHING_RE,
    contains: [
      CONTENT_TYPE,
      PSEUDO_STATUS,
      HEADER,
      ...BODY_LANGUAGES.map(makeBody),
      // any other body is plain text; this must come last
      {
        begin: /\n\n/,
        end: hljs.MATCH_NOTHING_RE
      }
    ]
  };

  const RESPONSE_VERSION = {
    match: VERSION_RE,
    scope: "meta"
  };

  const STATUS_CODE = {
    match: /\b\d{3}\b/,
    scope: "number"
  };

  const RESPONSE_LINE = {
    begin: RESPONSE_START,
    end: /$/,
    "on:begin": startMessage,
    contains: [
      RESPONSE_VERSION,
      STATUS_CODE
    ],
    starts: HEADERS_AND_BODY
  };

  // The request target sits between two spaces; only the target itself
  // is scoped, the surrounding spaces stay unscoped.
  const REQUEST_TARGET = {
    match: [
      / /,
      /\S+/,
      / /
    ],
    scope: {
      2: "string"
    }
  };

  const REQUEST_VERSION = {
    match: VERSION_RE,
    scope: "meta"
  };

  const REQUEST_METHOD = {
    match: /[A-Z]+/,
    scope: "keyword"
  };

  const REQUEST_LINE = {
    begin: REQUEST_START,
    end: /$/,
    "on:begin": startMessage,
    contains: [
      REQUEST_TARGET,
      REQUEST_VERSION,
      REQUEST_METHOD
    ],
    starts: HEADERS_AND_BODY
  };

  return {
    name: "HTTP",
    aliases: ["https"],
    contains: [
      // response
      RESPONSE_LINE,
      // request
      REQUEST_LINE,
      // to allow headers and bodies to work even without a start line; one
      // can still follow, for example after a caption such as "Request:"
      hljs.inherit(HEADERS_AND_BODY, {
        begin: regex.lookahead(regex.concat(/^/, HEADER_NAME_RE, /:/)),
        end: regex.either(RESPONSE_START, REQUEST_START),
        "on:begin": startMessage
      })
    ]
  };
}
