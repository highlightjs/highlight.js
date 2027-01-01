/*
Language: Dust
Requires: xml.js
Description: Matcher for dust.js templates.
Website: https://www.dustjs.com
Category: template
*/

/** @type LanguageFn */
export default function(hljs) {
  const EXPRESSION_KEYWORDS = [
    "if",
    "eq",
    "ne",
    "lt",
    "lte",
    "gt",
    "gte",
    "select",
    "default",
    "math",
    "sep"
  ];

  // A block section, e.g. `{#users}` ... `{/users}`. The section name is
  // scoped as `name` and may contain a quoted string.
  const TEMPLATE_TAG = {
    scope: "template-tag",
    begin: /\{[#\/]/,
    end: /\}/,
    contains: [
      {
        scope: "name",
        begin: /[a-zA-Z\.-]+/,
        starts: {
          endsWithParent: true,
          contains: [ hljs.modes.DOUBLE_QUOTED_STRING ]
        }
      }
    ]
  };

  // A variable or helper expression, e.g. `{firstName}` or `{~n}`.
  const TEMPLATE_VARIABLE = {
    scope: "template-variable",
    begin: /\{/,
    end: /\}/,
    keywords: EXPRESSION_KEYWORDS
  };

  return {
    name: "Dust",
    aliases: [ "dst" ],
    case_insensitive: true,
    subLanguage: "xml",
    contains: [
      TEMPLATE_TAG,
      TEMPLATE_VARIABLE
    ]
  };
}
