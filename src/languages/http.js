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
  const HEADER_NAME_RE = /[A-Za-z][A-Za-z0-9-]*/;

  // A message is headers, a blank line, then a body that runs to the end of
  // the input. The Content-Type header is the only heuristic that picks the
  // body's language. Compiled modes outlive a highlight() call, so state from
  // a previous input is dropped before it is read or written (markdown.js
  // caches line scans the same way).
  const context = { input: null, bodyLanguage: null };
  function resetStaleContext(match) {
    if (context.input !== match.input) {
      context.input = match.input;
      context.bodyLanguage = null;
    }
  }

  const MEDIA_TYPE_RE = /[^\s;]+/;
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

  function detectContentType(match) {
    resetStaleContext(match);
    const mediaType = match[4].toLowerCase();
    // IANA structured syntax suffixes: application/json, text/json,
    // application/ld+json, application/problem+json, application/vnd.api+json
    if (/[/+]json$/.test(mediaType)) context.bodyLanguage = "json";
    // text/xml, application/xml, application/atom+xml, image/svg+xml,
    // application/xhtml+xml. text/html is not XML, but the xml grammar
    // renders it.
    else if (/[/+]xml$/.test(mediaType) || mediaType === "text/html") context.bodyLanguage = "xml";
    // An unmapped Content-Type clears any earlier one.
    else context.bodyLanguage = null;
  }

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

  // The blank line starts the body. Content-Type, if it mapped, picks the
  // language; otherwise the body stays plain. Three immutable body modes
  // are tried in order; a mapped mode declines via ignoreMatch() when the
  // context names a different language, and the plain mode is the fallback.
  // No compiled mode is mutated, so parked sub-language continuations and
  // frozen modes are unaffected.
  //
  // EXPERIMENTAL. The closure-scoped context shared between modes is a
  // hack, not a pattern to emulate in other grammars (for now). The engine
  // has no blessed per-parse context yet; see #4634. If you see a need to
  // do this in another grammar, file an issue there BEFORE opening a PR.
  // Chunked continuations that split Content-Type from the blank line lose
  // the pick until #4634 lands, for the same reason.
  function makeBody(language) {
    const mode = {
      begin: /\n\n/,
      excludeBegin: true,
      end: hljs.MATCH_NOTHING_RE,
      "on:begin": (match, resp) => {
        resetStaleContext(match);
        if (context.bodyLanguage !== language) {
          resp.ignoreMatch();
        } else {
          // Body accepted: release the retained input string.
          context.input = null;
          context.bodyLanguage = null;
        }
      }
    };
    if (language !== null) mode.subLanguage = language;
    return mode;
  }
  const BODY_JSON = makeBody("json");
  const BODY_XML = makeBody("xml");
  const BODY_PLAIN = makeBody(null);

  const HEADERS_AND_BODY = [
    CONTENT_TYPE,
    HEADER,
    BODY_JSON,
    BODY_XML,
    BODY_PLAIN
  ];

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
    contains: [
      RESPONSE_VERSION,
      STATUS_CODE
    ],
    starts: {
      end: /\b\B/,
      contains: HEADERS_AND_BODY
    }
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
    contains: [
      REQUEST_TARGET,
      REQUEST_VERSION,
      REQUEST_METHOD
    ],
    starts: {
      end: /\b\B/,
      contains: HEADERS_AND_BODY
    }
  };

  return {
    name: "HTTP",
    aliases: ["https"],
    contains: [
      // response
      RESPONSE_LINE,
      // request
      REQUEST_LINE,
      // to allow headers and bodies to work even without a preamble
      CONTENT_TYPE,
      hljs.inherit(HEADER),
      BODY_JSON,
      BODY_XML,
      BODY_PLAIN
    ]
  };
}
