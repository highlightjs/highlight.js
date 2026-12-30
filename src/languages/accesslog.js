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
    'GET',
    'POST',
    'HEAD',
    'PUT',
    'DELETE',
    'CONNECT',
    'OPTIONS',
    'PATCH',
    'TRACE'
  ];

  return {
    name: 'Apache Access Log',
    keywords: HTTP_VERBS,
    contains: [
      // IP addresses
      {
        scope: 'number',
        match: /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d{1,5})?\b/,
      },
      // Other numeric values (status codes, byte counts)
      {
        scope: 'number',
        match: /\b\d+\b/,
      },
      // Request lines: "GET /path HTTP/1.1"
      {
        scope: 'string',
        begin: /"/,
        end: /"/,
        contains: [
          // Protocol version markers within requests
          { begin: /HTTP\/[12]\.\d'/ }
        ]
      },
      // Date/time stamps in brackets
      {
        scope: 'string',
        match: /\[\d[^\]\n]{8,}\]/,
      },
      // Generic bracketed content
      {
        scope: 'string',
        begin: /\[/,
        end: /\]/,
      },
      // User agent strings starting with Mozilla/
      {
        scope: 'string',
        begin: /"Mozilla\/\d\.\d \(/,
        end: /"/,
      },
      // Fallback: any remaining quoted strings
      {
        scope: 'string',
        begin: /"/,
        end: /"/,
      }
    ]
  };
}
