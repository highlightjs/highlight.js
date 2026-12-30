/*
Language: TOML, also INI
Description: TOML aims to be a minimal configuration file format that's easy to read due to obvious semantics.
Contributors: Guillaume Gomez <guillaume1.gomez@gmail.com>
Category: common, config
Website: https://github.com/toml-lang/toml
*/

export default function(hljs) {
  const regex = hljs.regex;

  const VALUE_BOUNDARY_RE = /(?<![\w.])/;
  // A number followed by a digit/underscore or `.digit` is part of a larger
  // bare token (192.168.1.1, 12_34.5), not a value of its own. The lookahead
  // must include the digit/underscore class: without it the regex backtracks
  // one digit inside `\d+`, the `.digit` lookahead then sees a digit and
  // succeeds, and the dotted token is split at a truncated prefix.
  const VALUE_END_RE = /(?![\d_]|\.\d)/;

  const NUMBERS = {
    scope: 'number',
    variants: [
      { begin: regex.concat(VALUE_BOUNDARY_RE, /([+-]+)?[\d]+_[\d_]+/, VALUE_END_RE) },
      { begin: regex.concat(VALUE_BOUNDARY_RE, hljs.NUMBER_RE, VALUE_END_RE) }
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
    scope: 'literal',
    begin: /\b(?:on|off|true|false|yes|no)\b/
  };
  // TOML literal strings ('...') have no escapes, so `'C:\dir\'` ends at the
  // last quote. Up to two quotes may sit right before a multi-line closing
  // delimiter (`""""` is a quote followed by the delimiter).
  const STRINGS = {
    scope: "string",
    variants: [
      {
        begin: "'''",
        end: /'{3,5}/
      },
      {
        begin: '"""',
        end: /"{3,5}/,
        contains: [ hljs.BACKSLASH_ESCAPE ]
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
        end: /\]+(?=[ \t]*($|[;#]))/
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
