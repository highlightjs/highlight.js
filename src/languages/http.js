/*
Language: HTTP
Description: HTTP request and response headers
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Category: protocols, web
Website: https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;

  const VERSION_RE = /HTTP\/([32]|1\.[01])/;
  const HEADER_NAME_RE = /[A-Za-z][A-Za-z0-9-]*/;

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

  // The blank line ends the header block; swallow the rest of the input
  // as body so header rules do not fire on body content.
  const BODY = {
    begin: /\n\n/,
    end: hljs.MATCH_NOTHING_RE
  };

  const HEADERS_AND_BODY = [
    HEADER,
    BODY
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
      // to allow headers to work even without a preamble
      hljs.inherit(HEADER)
    ]
  };
}
