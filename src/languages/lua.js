/*
Language: Lua
Description: Lua is a powerful, efficient, lightweight, embeddable scripting language.
Author: Andrew Fedorov <dmmdrs@mail.ru>
Category: common, gaming, scripting
Website: https://www.lua.org
*/

export default function(hljs) {
  const regex = hljs.regex;
  const OPENING_LONG_BRACKET = '\\[=*\\[';
  const CLOSING_LONG_BRACKET = '\\]=*\\]';
  // A long bracket of level n is closed only by `]`, n `=` and `]`. Levels 1
  // and up are matched whole with a backreference. END_SAME_AS_BEGIN can't
  // do it: a rejected end match skips the whole `]]`, which may hold the
  // first `]` of the real closer (`[=[[%w]]=]`). An unclosed one runs to the
  // end of the input, so the failed search isn't repeated at each later `[=[`.
  const LEVELED_LONG_BRACKET = '\\[(=+)\\[[\\s\\S]*?\\]\\1\\]';
  const UNCLOSED_LEVELED_LONG_BRACKET = '\\[=+\\[';
  const LONG_BRACKETS = {
    begin: OPENING_LONG_BRACKET,
    end: CLOSING_LONG_BRACKET,
    contains: [ 'self' ]
  };
  const COMMENTS = [
    hljs.COMMENT('--(?!' + OPENING_LONG_BRACKET + ')', '$'),
    {
      scope: 'comment',
      match: '--' + LEVELED_LONG_BRACKET
    },
    {
      scope: 'comment',
      begin: '--' + UNCLOSED_LEVELED_LONG_BRACKET,
      end: hljs.MATCH_NOTHING_RE
    },
    hljs.COMMENT(
      '--' + OPENING_LONG_BRACKET,
      CLOSING_LONG_BRACKET,
      {
        contains: [ LONG_BRACKETS ],
        relevance: 10
      }
    )
  ];
  // https://www.lua.org/manual/5.4/manual.html#3.1
  const HEX_EXPONENT = /([pP][-+]?\d+)?/;
  const NUMBER = {
    scope: 'number',
    relevance: 0,
    variants: [
      // hexadecimal float with a fraction: 0xA.8, 0xA., 0x.1p-2
      {
        match: regex.concat(
          /-?\b0[xX]/,
          regex.either(/[0-9a-fA-F]+\.[0-9a-fA-F]*/, /\.[0-9a-fA-F]+/),
          HEX_EXPONENT
        )
      },
      // hexadecimal integer, or float with only an exponent: 0xff, 0x1p4
      { match: regex.concat(/-?\b0[xX][0-9a-fA-F]+/, HEX_EXPONENT) },
      // decimal integer and float
      { match: hljs.C_NUMBER_RE }
    ]
  };
  return {
    name: 'Lua',
    aliases: ['pluto'],
    keywords: {
      $pattern: hljs.UNDERSCORE_IDENT_RE,
      literal: "true false nil",
      keyword: "and break do else elseif end for goto if in local global not or repeat return then until while",
      built_in:
        // Metatags and globals:
        '_G _ENV _VERSION __index __newindex __mode __call __metatable __tostring __len '
        + '__gc __add __sub __mul __div __mod __pow __concat __unm __eq __lt __le assert '
        // Standard methods and properties:
        + 'collectgarbage dofile error getfenv getmetatable ipairs load loadfile loadstring '
        + 'module next pairs pcall print rawequal rawget rawset require select setfenv '
        + 'setmetatable tonumber tostring type unpack xpcall arg self '
        // Library methods and properties (one line per library):
        + 'coroutine resume yield status wrap create running debug getupvalue '
        + 'debug sethook getmetatable gethook setmetatable setlocal traceback setfenv getinfo setupvalue getlocal getregistry getfenv '
        + 'io lines write close flush open output type read stderr stdin input stdout popen tmpfile '
        + 'math log max acos huge ldexp pi cos tanh pow deg tan cosh sinh random randomseed frexp ceil floor rad abs sqrt modf asin min mod fmod log10 atan2 exp sin atan '
        + 'os exit setlocale date getenv difftime remove time clock tmpname rename execute package preload loadlib loaded loaders cpath config path seeall '
        + 'string sub upper len gfind rep find match char dump gmatch reverse byte format gsub lower '
        + 'table setn insert getn foreachi maxn foreach concat sort remove'
    },
    contains: COMMENTS.concat([
      {
        className: 'function',
        beginKeywords: 'function',
        end: '\\)',
        contains: [
          hljs.inherit(hljs.TITLE_MODE, { begin: '([_a-zA-Z]\\w*\\.)*([_a-zA-Z]\\w*:)?[_a-zA-Z]\\w*' }),
          {
            className: 'params',
            begin: '\\(',
            endsWithParent: true,
            contains: COMMENTS
          }
        ].concat(COMMENTS)
      },
      NUMBER,
      hljs.APOS_STRING_MODE,
      hljs.QUOTE_STRING_MODE,
      {
        scope: 'string',
        match: LEVELED_LONG_BRACKET
      },
      {
        scope: 'string',
        begin: UNCLOSED_LEVELED_LONG_BRACKET,
        end: hljs.MATCH_NOTHING_RE
      },
      {
        className: 'string',
        begin: OPENING_LONG_BRACKET,
        end: CLOSING_LONG_BRACKET,
        contains: [ LONG_BRACKETS ],
        relevance: 5
      }
    ])
  };
}
