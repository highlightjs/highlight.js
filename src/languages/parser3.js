/*
Language: Parser3
Requires: xml.js
Website: https://www.parser.ru/en/
Category: template
*/

/** @type LanguageFn */
export default function(hljs) {
  const CURLY_SUBCOMMENT = hljs.COMMENT(
    /\{/,
    /\}/,
    { contains: [ "self" ] }
  );

  // A tag definition, e.g. `@create[aParam1;aParam2]`.
  const TAG = {
    scope: "title",
    match: /@[\w\-]+\[[\w^;\-]*\](?:\[[\w^;\-]*\])?(?:.*)/
  };

  // A variable reference, e.g. `$i` or `${value}`.
  const VARIABLE = {
    scope: "variable",
    match: /\$\{?[\w\-.:]+\}?/
  };

  // A directive, e.g. `^connect`.
  const KEYWORD = {
    scope: "keyword",
    match: /\^[\w\-.:]+/
  };

  // A hexadecimal number, e.g. `^#1F`.
  const HEX_NUMBER = {
    scope: "number",
    match: /\^#[0-9a-fA-F]+/
  };

  return {
    name: "Parser3",
    subLanguage: "xml",
    contains: [
      hljs.COMMENT(/^#/, /$/),
      hljs.COMMENT(
        /\^rem\{/,
        /\}/,
        {
          contains: [ CURLY_SUBCOMMENT ]
        }
      ),
      {
        scope: "meta.preprocessor",
        begin: /^@(?:BASE|USE|CLASS|OPTIONS)$/
      },
      TAG,
      VARIABLE,
      KEYWORD,
      HEX_NUMBER,
      hljs.modes.C_NUMBER
    ]
  };
}
