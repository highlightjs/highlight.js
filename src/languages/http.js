/*
Language: HTTP
Requires: json.js, xml.js
Description: HTTP requests and responses, with bodies highlighted via Content-Type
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

  const VERSION_RE = /HTTP\/([32]|1\.[01])/;
  // Non-capturing twin of VERSION_RE for message-boundary patterns.
  const VERSION_SRC = "HTTP\\/(?:[32]|1\\.[01])";
  const HEADER_NAME_RE = /[A-Za-z][A-Za-z0-9-]*/;

  // Shared by the grammar's modes for the duration of one parse. Compiled
  // modes outlive a highlight() call, so every writer and reader first drops
  // state whose input is not the current one (markdown.js caches line scans
  // the same way). Within one parse, each new request/status line resets the
  // remembered language so it never leaks into the next message.
  const context = { input: null, bodyLanguage: null };
  function freshContext(match) {
    if (context.input !== match.input) {
      context.input = match.input;
      context.bodyLanguage = null;
    }
  }

  const MEDIA_TYPE_RE = /[^\s;]+/;
  // Matches before HEADER so the value can be recorded. Header names are
  // case-insensitive; langRe only adds the `i` flag for case-insensitive
  // languages, so the name is spelled with character classes instead.
  const CONTENT_TYPE = {
    begin: [
      /^[ \t]*[Cc]ontent-[Tt]ype/,
      /[ \t]*:/,
      /[ \t]*/,
      MEDIA_TYPE_RE
    ],
    beginScope: {
      1: "attribute",
      2: "punctuation"
    },
    "on:begin": (match) => {
      freshContext(match);
      const mediaType = match[4].toLowerCase();
      if (/(?:^|[/+])json$/.test(mediaType)) context.bodyLanguage = "json";
      else if (/(?:^|[/+])xml$/.test(mediaType) || mediaType === "text/html") context.bodyLanguage = "xml";
    }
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

  // Message-boundary patterns shared by the body end and the header block's
  // own end, so a block holding several messages unwinds back to the root
  // grammar between messages.
  const NEXT_MESSAGE = regex.either(
    regex.concat("^", VERSION_SRC, " \\d{3}"),
    regex.concat("^[A-Z]+ .*? ", VERSION_SRC, "$")
  );

  // The blank line starts the body. The Content-Type header seen earlier in
  // this parse is the only heuristic that picks the language; without a
  // mapping (or without the header) the body stays plain. The body ends at
  // the next request or status line so blocks holding several messages all
  // highlight, and truncated JSON or unclosed tags still highlight because
  // no matching bracket or tag is required.
  const BODY = {
    begin: /\n\n/,
    excludeBegin: true,
    end: regex.lookahead(NEXT_MESSAGE),
    "on:begin": (match) => {
      freshContext(match);
      BODY.subLanguage = context.bodyLanguage;
    }
  };

  const HEADERS_AND_BODY = [
    CONTENT_TYPE,
    HEADER,
    BODY
  ];

  // A new message starts here, so any language remembered for the previous
  // message's body must not carry over.
  const NEW_MESSAGE = (match) => {
    freshContext(match);
    context.bodyLanguage = null;
  };

  const HEADERS = {
    end: regex.lookahead(NEXT_MESSAGE),
    contains: HEADERS_AND_BODY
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
    begin: regex.concat("^(?=", VERSION_RE, " \\d{3})"),
    end: /$/,
    "on:begin": NEW_MESSAGE,
    contains: [
      RESPONSE_VERSION,
      STATUS_CODE
    ],
    starts: HEADERS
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
    begin: regex.concat("(?=^[A-Z]+ (.*?) ", VERSION_RE, "$)"),
    end: /$/,
    "on:begin": NEW_MESSAGE,
    contains: [
      REQUEST_TARGET,
      REQUEST_VERSION,
      REQUEST_METHOD
    ],
    starts: HEADERS
  };

  return {
    name: "HTTP",
    aliases: ["https"],
    contains: [
      // response
      RESPONSE_LINE,
      // request
      REQUEST_LINE,
      // to allow headers (and bodies) to work even without a preamble
      CONTENT_TYPE,
      hljs.inherit(HEADER),
      BODY
    ]
  };
}
