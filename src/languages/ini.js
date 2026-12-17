/*
Language: TOML, also INI
Description: TOML aims to be a minimal configuration file format that's easy to read due to obvious semantics.
Contributors: Guillaume Gomez <guillaume1.gomez@gmail.com>
Category: common, config
Website: https://github.com/toml-lang/toml
*/

export default function(hljs) {
  const regex = hljs.regex;

  // TODO: post v12 lets use look-behind, until then a callback filter is used
  // const VALUE_BOUNDARY_RE = /(?<![\w.])/;
  function VALUE_BOUNDARY_CALLBACK(matchdata, response) {
    if (matchdata.index > 0) {
      const charBeforeMatch = matchdata.input[matchdata.index - 1];
      if (/[\w.]/.test(charBeforeMatch)) {
        // a number inside a larger bare token, like the `2` of `TLSv1.2`,
        // is not a value of its own
        response.ignoreMatch();
        return;
      }
    }

    // a number followed by `.digits` is part of a dotted token like `1.2.3`
    const nextTwo = matchdata.input.slice(matchdata.index + matchdata[0].length, matchdata.index + matchdata[0].length + 2);
    if (/^\.\d$/.test(nextTwo)) {
      response.ignoreMatch();
    }
  }

  const NUMBERS = {
    scope: 'number',
    relevance: 0,
    variants: [
      { begin: /([+-]+)?[\d]+_[\d_]+/, 'on:begin': VALUE_BOUNDARY_CALLBACK },
      { begin: hljs.NUMBER_RE, 'on:begin': VALUE_BOUNDARY_CALLBACK }
    ]
  };
  const COMMENTS = hljs.COMMENT();
  COMMENTS.variants = [
    {
      begin: /;/,
      end: /$/
    },
    {
      begin: /#/,
      end: /$/
    }
  ];
  const VARIABLES = {
    className: 'variable',
    variants: [
      { begin: /\$[\w\d"][\w\d_]*/ },
      { begin: /\$\{(.*?)\}/ }
    ]
  };
  const LITERALS = {
    className: 'literal',
    begin: /\b(?:on|off|true|false|yes|no)\b/
  };
  // TOML literal strings ('...') have no escapes, so `'C:\dir\'` ends at the
  // last quote. Up to two quotes may sit right before a multi-line closing
  // delimiter (`""""` is a quote followed by the delimiter).
  const STRINGS = {
    className: "string",
    variants: [
      {
        begin: "'''",
        end: /'{3,5}/,
        relevance: 10
      },
      {
        begin: '"""',
        end: /"{3,5}/,
        contains: [ hljs.BACKSLASH_ESCAPE ],
        relevance: 10
      },
      {
        begin: '"',
        end: '"',
        contains: [ hljs.BACKSLASH_ESCAPE ]
      },
      {
        begin: "'",
        end: "'"
      }
    ]
  };
  const ARRAY = {
    begin: /\[/,
    end: /\]/,
    contains: [
      COMMENTS,
      LITERALS,
      VARIABLES,
      STRINGS,
      NUMBERS,
      'self'
    ],
    relevance: 0
  };

  const BARE_KEY = /[A-Za-z0-9_-]+/;
  const QUOTED_KEY_DOUBLE_QUOTE = /"(\\"|[^"])*"/;
  const QUOTED_KEY_SINGLE_QUOTE = /'[^']*'/;
  const ANY_KEY = regex.either(
    BARE_KEY, QUOTED_KEY_DOUBLE_QUOTE, QUOTED_KEY_SINGLE_QUOTE
  );
  const DOTTED_KEY = regex.concat(
    ANY_KEY, '(\\s*\\.\\s*', ANY_KEY, ')*',
    regex.lookahead(/\s*=\s*[^#\s]/)
  );

  return {
    name: 'TOML, also INI',
    aliases: [ 'toml' ],
    case_insensitive: true,
    illegal: /\S/,
    contains: [
      COMMENTS,
      {
        className: 'section',
        begin: /\[+/,
        end: /\]+/
      },
      {
        begin: DOTTED_KEY,
        className: 'attr',
        starts: {
          end: /$/,
          contains: [
            COMMENTS,
            ARRAY,
            LITERALS,
            VARIABLES,
            STRINGS,
            NUMBERS
          ]
        }
      }
    ]
  };
}
