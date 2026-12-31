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
  // body's language. Per-parse state lives in `match._priv_context`, the
  // engine's experimental one-object-per-parse context, shared with
  // callbacks via the Match object (#4634). No compiled mode is mutated:
  // the body modes below are immutable and decline via ignoreMatch()
  // when the context names another language.
  /** @param {import('highlight.js/private').EnhancedMatch} match */
  function markSeen(match) {
    match._priv_context.seen = true;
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

  /** @param {import('highlight.js/private').EnhancedMatch} match */
  function detectContentType(match) {
    const ctx = match._priv_context;
    ctx.seen = true;
    const mediaType = match[4].toLowerCase();
    // IANA structured syntax suffixes: application/json, text/json,
    // application/ld+json, application/problem+json, application/vnd.api+json
    if (/[/+]json$/.test(mediaType)) ctx.bodyLanguage = "json";
    // text/xml, application/xml, application/atom+xml, image/svg+xml,
    // application/xhtml+xml. text/html is not XML, but the xml grammar
    // renders it.
    else if (/[/+]xml$/.test(mediaType) || mediaType === "text/html") ctx.bodyLanguage = "xml";
    // An unmapped Content-Type clears any earlier one.
    else ctx.bodyLanguage = null;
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
    end: /$/,
    "on:begin": markSeen
  };

  // The blank line starts the body. Content-Type, if it mapped, picks the
  // language; otherwise the body stays plain. Three immutable modes are
  // tried in order; each declines when `_priv_context` names a different
  // language, and the plain mode is the fallback.
  /**
   * @param {string|null} language
   * @returns {import('highlight.js').Mode}
   */
  function makeBody(language) {
    /** @type {import('highlight.js').Mode} */
    const mode = {
      begin: /\n\n/,
      excludeBegin: true,
      end: hljs.MATCH_NOTHING_RE,
      "on:begin": (/** @type {import('highlight.js/private').EnhancedMatch} */ match, /** @type {import('highlight.js').CallbackResponse} */ resp) => {
        const ctx = match._priv_context;
        // Leading blank lines before any start line or header are not a body.
        // The plain fallback also accepts an unset (undefined) selection.
        if (!ctx || !ctx.seen) {
          resp.ignoreMatch();
          return;
        }
        // The plain fallback also accepts an unset (undefined) selection.
        const matches = language === null
          ? ctx.bodyLanguage === null || ctx.bodyLanguage === undefined
          : ctx.bodyLanguage === language;
        if (!matches) resp.ignoreMatch();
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
    "on:begin": markSeen,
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
    "on:begin": markSeen,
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
