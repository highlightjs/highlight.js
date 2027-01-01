/*
Language: Apache config
Author: Ruslan Keba <rukeba@gmail.com>
Contributors: Ivan Sagalaev <maniac@softwaremaniacs.org>
Website: https://httpd.apache.org
Description: language definition for Apache configuration files (httpd.conf & .htaccess)
Category: config, web
Audit: 2020
*/

/** @type LanguageFn */
export default function(hljs) {
  // Matches numeric references with $ or % prefix(e.g., $1, %2 for CGI variables)
  const NUMBER_REFERENCE = {
    scope: "number",
    match: /[$%]\d+/
  };
  
  // Matches standalone decimal integers(e.g., port numbers, status codes)
  const NUMBER = {
    scope: "number",
    match: /\b\d+/
  };
  
  // Matches IPv4 addresses with optional port(e.g., 192.168.1.1:8080)
  const IP_ADDRESS = {
    scope: "number",
    match: /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d{1,5})?/
  };
  
  // Matches colon-prefixed port numbers(e.g., :80, :443)
  const PORT_NUMBER = {
    scope: "number",
    match: /:\d{1,5}/
  };
  
  // Matches section headers like <VirtualHost>, <Directory>, </VirtualHost>
  const SECTION = {
    scope: "section",
    begin: /<\/?/,
    end: />/,
    contains: [
      IP_ADDRESS,
      PORT_NUMBER,
      hljs.inherit(hljs.modes.DOUBLE_QUOTED_STRING)
    ]
  };
  
  // Matches configuration directives(attribute name followed by values until end-of-line)
  const ATTRIBUTE = {
    scope: "attribute",
    begin: /\w+/,
    starts: {
      end: /$/,
      keywords: {
        literal: [
          'all',
          'allow',
          'deny',
          'off',
          'on'
        ]
      },
      contains: [
        {
          scope: "punctuation",
          match: /\\\n/
        },
        {
          scope: "meta",
          begin: /\s\[/,
          end: /\]$/
        },
        {
          scope: "variable",
          begin: /[\$%]\{/,
          end: /\}/,
          contains: [
            'self',
            NUMBER_REFERENCE
          ]
        },
        IP_ADDRESS,
        NUMBER,
        hljs.modes.DOUBLE_QUOTED_STRING
      ]
    }
  };
  
  return {
    name: 'Apache config',
    aliases: [ 'apacheconf' ],
    case_insensitive: true,
    contains: [
      hljs.modes.HASH_COMMENT,
      SECTION,
      ATTRIBUTE
    ]
  };
}
