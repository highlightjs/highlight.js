/*
Language: CSP
Description: Content Security Policy definition highlighting
Author: Taras <oxdef@oxdef.info>
Website: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
Category: web

vim: ts=2 sw=2 st=2
*/

const KEYWORDS = [
  "base-uri",
  "child-src",
  "connect-src",
  "default-src",
  "fenced-frame-src",
  "font-src",
  "form-action",
  "frame-ancestors",
  "frame-src",
  "img-src",
  "manifest-src",
  "media-src",
  "object-src",
  "plugin-types",
  "report-to",
  "report-uri",
  "require-trusted-types-for",
  "sandbox",
  "script-src",
  "script-src-attr",
  "script-src-elem",
  "style-src",
  "style-src-attr",
  "style-src-elem",
  "trusted-types",
  "unsafe-hashes",
  "worker-src"
];

const QUOTED_SOURCE = {
  scope: "string",
  begin: /'/,
  end: /'/
};

const HEADER = {
  scope: "attribute",
  begin: /^Content/,
  end: /(?=:)/
};

/** @type LanguageFn */
export default function() {
  return {
    name: "CSP",
    case_insensitive: false,
    keywords: {
      $pattern: /[a-zA-Z][a-zA-Z0-9_-]*/,
      keyword: KEYWORDS
    },
    contains: [
      QUOTED_SOURCE,
      HEADER
    ]
  };
}
