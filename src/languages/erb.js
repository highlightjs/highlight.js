/*
Language: ERB (Embedded Ruby)
Requires: xml.js, ruby.js
Author: Lucas Mazza <lucastmazza@gmail.com>
Contributors: Kassio Borges <kassioborgesm@gmail.com>
Description: "Bridge" language defining fragments of Ruby in HTML within <% .. %>
Website: https://docs.ruby-lang.org/en/master/ERB.html
Category: template
*/

const RUBY_TAG = {
  begin: /<%[%=-]?/,
  end: /(?=[%-]?%>)/,
  subLanguage: "ruby",
  // Keep the opening delimiter in the surrounding XML buffer.
  excludeBegin: true
};

/** @type LanguageFn */
export default function(hljs) {
  const COMMENT = hljs.COMMENT(/<%#/, /%>/);

  return {
    name: "ERB",
    subLanguage: "xml",
    contains: [COMMENT, RUBY_TAG]
  };
}
