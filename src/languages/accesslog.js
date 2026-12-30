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
      // Protocol version markers within requests
      { match: /HTTP\/[12]\.\d'/ }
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

  // User agent strings starting with Mozilla/
  const USER_AGENT = {
    scope: "string",
    begin: /"Mozilla\/\d\.\d \(/,
    end: /"/,
  };

  // Fallback: any remaining quoted strings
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
      USER_AGENT,
      QUOTED_STRING
    ]
  };
}
