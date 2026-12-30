/*
 Language: Apache Access Log
 Author: Oleg Efimov <efimovov@gmail.com>
 Description: Apache/Nginx Access Logs
 Website: https://httpd.apache.org/docs/2.4/logs.html#accesslog
 Category: web, logs
 Audit: 2020
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods
  const HTTP_VERBS = [
    "CONNECT",
    "DELETE",
    "GET",
    "HEAD",
    "OPTIONS",
    "PATCH",
    "POST",
    "PUT",
    "TRACE"
  ];

  // IP addresses with optional port
  const IP_ADDRESS = {
    scope: "number",
    match: /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d{1,5})?\b/,
  };

  // Other numeric values (status codes, byte counts)
  const NUMBER = {
    scope: "number",
    match: /\b\d+\b/,
  };

  // Request line: a quote immediately followed by an HTTP method. The method
  // is part of the begin match so the mode's keywords give it keyword scope
  // (same as base); the rest of the field stays plain string text. Only
  // request-looking quotes enter this mode, so referrer/user-agent fields
  // fall through to QUOTED_STRING. No nested modes: a # inside a URL must
  // not start a comment that swallows later quoted fields.
  const REQUEST_LINE = {
    scope: "string",
    begin: regex.concat(/"/, regex.either(...HTTP_VERBS)),
    end: /"/,
    keywords: HTTP_VERBS,
  };

  // Date/time stamps in brackets like [10/Oct/2000:13:55:36 -0700]
  const TIMESTAMP = {
    scope: "string",
    match: /\[\d[^\]\n]{8,}\]/,
  };

  // Generic bracketed content
  const BRACKETED_CONTENT = {
    scope: "string",
    begin: /\[/,
    end: /\]/,
  };

  // All other quoted fields (referrer, user agent, "-") stay plain strings
  const QUOTED_STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
  };

  return {
    name: "Apache Access Log",
    keywords: HTTP_VERBS,
    contains: [
      IP_ADDRESS,
      NUMBER,
      REQUEST_LINE,
      TIMESTAMP,
      BRACKETED_CONTENT,
      QUOTED_STRING
    ]
  };
}