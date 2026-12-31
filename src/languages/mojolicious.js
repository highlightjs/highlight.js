/*
Language: Mojolicious
Requires: xml.js, perl.js
Author: Dotan Dimet <dotan@corky.net>
Description: Mojolicious .ep (Embedded Perl) templates
Website: https://mojolicious.org
Category: template
*/

const PERL_DATA_MARKER = {
  match: /^__(END|DATA)__$/,
  scope: "meta"
};

const TEMPLATE_LINE = {
  begin: /^\s*%{1,2}={0,2}/,
  end: /$/,
  subLanguage: "perl"
};

const TEMPLATE_BLOCK = {
  begin: /<%{1,2}={0,2}/,
  end: /={0,1}%>/,
  subLanguage: "perl",
  // Keep the opening delimiter in the surrounding XML buffer.
  excludeBegin: true,
  // Consume the closer into the XML buffer so a line-leading %> cannot start TEMPLATE_LINE.
  excludeEnd: true
};

export default function(hljs) {
  return {
    name: "Mojolicious",
    subLanguage: "xml",
    contains: [PERL_DATA_MARKER, TEMPLATE_LINE, TEMPLATE_BLOCK]
  };
}
