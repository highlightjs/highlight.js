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
  // https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods
  const HTTP_VERBS = [
    "GET",
    "POST",
    "HEAD",
    "PUT",
    "DELETE",
    "CONNECT",
    "OPTIONS",
    "PATCH",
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

  // Request lines: "GET /path HTTP/1.1"
  const REQUEST_LINE = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [
      // Protocol version markers within requests(review M2fix:generalpatternhandlesHTTP/1+,HTTP/2,multiplefraction digits)
      { match: /HTTP\/\d(?:\.\d+)?/, scope: "number" }
    ]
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

  // All quoted strings (user agents, paths, etc.) - single catch-all mode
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
