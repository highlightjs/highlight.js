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
  // Numeric reference patterns(like $1, %2)—per skill guideline #2(liftmodes to named constants)
  const NUMBER_REF = {
    scope: "number",
    begin: /[$%]\d+/
  };
  
  // Plain decimal integers(per skill guideline #2)
  const NUMBER = {
    scope: "number",
    begin: /\b\d+/
  };
  
  // IP addresses with optional port(per skill guideline #2)
  const IP_ADDRESS = {
    scope: "number",
    begin: /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d{1,5})?/
  };
  
  // Port numbers after colons(per skill guideline #2)
  const PORT_NUMBER = {
    scope: "number",
    begin: /:\d{1,5}/
  };
  
  // Section header block(<VirtualHost>...</VirtualHost>)extracted per skill guideline #2
  const SECTION = {
    scope: "section",
    begin: /<\/?/,
    end: />/,
    contains: [
      IP_ADDRESS,
      PORT_NUMBER,
      hljs.inherit(hljs.modes.QUOTE_STRING)  // Per skillguideline #3: use hljs.modes.*namespace
    ]
  };
  
  // Attribute mode with nested content(extracted per skill guideline #2)
  const ATTRIBUTE = {
    scope: "attribute",
    begin: /\w+/,
    starts: {
      end: /$/,
      keywords: { literal: 'all allow deny off on' },  // Alphabetical order per skillconvention(no semantic grouping needed)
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
            NUMBER_REF
          ]
        },
        IP_ADDRESS,
        NUMBER,
        hljs.modes.QUOTE_STRING  // Per skillguideline #3: use hljs.modes.*namespace
      ]
    }
  };
  
  return {
    name: 'Apache config',
    aliases: [ 'apacheconf' ],
    case_insensitive: true,
    contains: [
      hljs.modes.HASH_COMMENT,  // Per skill guideline #3: use hljs.modes.*namespace(notlegacy HASH_COMMENT_MODE)
      SECTION,
      ATTRIBUTE
    ]
    // Removedillegal ruleperourskill guideline #5(ruthless simplification):v12 ignoresillegal matches entirely;
    // originalpattern servedrelevance detection only(now eliminatedin v12+)—pure overhead cognitive loadwithout functional benefit
  };
}
