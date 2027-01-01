/*
Language: Lua
Description: Lua is a powerful, efficient, lightweight, embeddable scripting language.
Author: Andrew Fedorov <dmmdrs@mail.ru>
Category: common, gaming, scripting
Website: https://www.lua.org
*/

const OPENING_LONG_BRACKET = /\[=*\[/;
const CLOSING_LONG_BRACKET = /\]=*\]/;

// A long bracket of level n is closed only by `]`, n `=` and `]`. Levels 1
// and up are matched whole with a backreference. END_SAME_AS_BEGIN can't
// do it: a rejected end match skips the whole `]]`, which may hold the
// first `]` of the real closer (`[=[[%w]]=]`). An unclosed one runs to the
// end of the input, so the failed search isn't repeated at each later `[=[`.
const LEVELED_LONG_BRACKET = /\[(=+)\[[\s\S]*?\]\1\]/;
const UNCLOSED_LEVELED_LONG_BRACKET = /\[=+\[/;
const HEX_EXPONENT = /([pP][-+]?\d+)?/;

export default function(hljs) {
  const { regex, modes } = hljs;

  const LONG_BRACKETS = {
    begin: OPENING_LONG_BRACKET,
    end: CLOSING_LONG_BRACKET,
    contains: [ "self" ]
  };

  const LINE_COMMENT = modes.COMMENT(
    regex.concat(/--/, regex.negativeLookahead(OPENING_LONG_BRACKET)),
    /$/
  );
  const LEVELED_COMMENT = {
    scope: "comment",
    match: regex.concat(/--/, LEVELED_LONG_BRACKET)
  };
  const UNCLOSED_LEVELED_COMMENT = {
    scope: "comment",
    begin: regex.concat(/--/, UNCLOSED_LEVELED_LONG_BRACKET),
    end: hljs.MATCH_NOTHING_RE
  };
  const LONG_COMMENT = modes.COMMENT(
    regex.concat(/--/, OPENING_LONG_BRACKET),
    CLOSING_LONG_BRACKET,
    { contains: [ LONG_BRACKETS ] }
  );
  const COMMENTS = [
    LINE_COMMENT,
    LEVELED_COMMENT,
    UNCLOSED_LEVELED_COMMENT,
    LONG_COMMENT
  ];

  const FUNCTION_TITLE = hljs.inherit(modes.TITLE, {
    begin: /([_a-zA-Z]\w*\.)*([_a-zA-Z]\w*:)?[_a-zA-Z]\w*/,
    scope: "title.function"
  });
  const FUNCTION_PARAMETERS = {
    scope: "params",
    begin: /\(/,
    endsWithParent: true,
    contains: COMMENTS
  };
  const FUNCTION_DECLARATION = {
    beginKeywords: "function",
    end: /\)/,
    contains: [ FUNCTION_TITLE, FUNCTION_PARAMETERS, ...COMMENTS ]
  };

  // https://www.lua.org/manual/5.4/manual.html#3.1
  // hexadecimal float with a fraction: 0xA.8, 0xA., 0x.1p-2
  const HEXADECIMAL_FRACTION = {
    match: regex.concat(
      /-?\b0[xX]/,
      regex.either(/[0-9a-fA-F]+\.[0-9a-fA-F]*/, /\.[0-9a-fA-F]+/),
      HEX_EXPONENT
    )
  };
  // hexadecimal integer, or float with only an exponent: 0xff, 0x1p4
  const HEXADECIMAL_NUMBER = {
    match: regex.concat(/-?\b0[xX][0-9a-fA-F]+/, HEX_EXPONENT)
  };
  const DECIMAL_NUMBER = { match: hljs.C_NUMBER_RE };
  const NUMBER = {
    scope: "number",
    variants: [ HEXADECIMAL_FRACTION, HEXADECIMAL_NUMBER, DECIMAL_NUMBER ]
  };

  const LEVELED_STRING = {
    scope: "string",
    match: LEVELED_LONG_BRACKET
  };
  const UNCLOSED_LEVELED_STRING = {
    scope: "string",
    begin: UNCLOSED_LEVELED_LONG_BRACKET,
    end: hljs.MATCH_NOTHING_RE
  };
  const LONG_STRING = {
    scope: "string",
    begin: OPENING_LONG_BRACKET,
    end: CLOSING_LONG_BRACKET,
    contains: [ LONG_BRACKETS ]
  };

  return {
    name: "Lua",
    aliases: ["pluto"],
    keywords: {
      $pattern: hljs.UNDERSCORE_IDENT_RE,
      literal: [
        "false",
        "nil",
        "true"
      ],
      keyword: [
        "and",
        "break",
        "do",
        "else",
        "elseif",
        "end",
        "for",
        "global",
        "goto",
        "if",
        "in",
        "local",
        "not",
        "or",
        "repeat",
        "return",
        "then",
        "until",
        "while"
      ],
      built_in: [
        "_ENV",
        "_G",
        "_VERSION",
        "__add",
        "__call",
        "__concat",
        "__div",
        "__eq",
        "__gc",
        "__index",
        "__le",
        "__len",
        "__lt",
        "__metatable",
        "__mod",
        "__mode",
        "__mul",
        "__newindex",
        "__pow",
        "__tostring",
        "__unm",
        "abs",
        "acos",
        "arg",
        "asin",
        "assert",
        "atan",
        "atan2",
        "byte",
        "ceil",
        "char",
        "clock",
        "close",
        "collectgarbage",
        "concat",
        "config",
        "coroutine",
        "cos",
        "cosh",
        "cpath",
        "create",
        "date",
        "debug",
        "deg",
        "difftime",
        "dofile",
        "dump",
        "error",
        "execute",
        "exit",
        "exp",
        "find",
        "floor",
        "flush",
        "fmod",
        "foreach",
        "foreachi",
        "format",
        "frexp",
        "getenv",
        "getfenv",
        "gethook",
        "getinfo",
        "getlocal",
        "getmetatable",
        "getn",
        "getregistry",
        "getupvalue",
        "gfind",
        "gmatch",
        "gsub",
        "huge",
        "input",
        "insert",
        "io",
        "ipairs",
        "ldexp",
        "len",
        "lines",
        "load",
        "loaded",
        "loaders",
        "loadfile",
        "loadlib",
        "loadstring",
        "log",
        "log10",
        "lower",
        "match",
        "math",
        "max",
        "maxn",
        "min",
        "mod",
        "modf",
        "module",
        "next",
        "open",
        "os",
        "output",
        "package",
        "pairs",
        "path",
        "pcall",
        "pi",
        "popen",
        "pow",
        "preload",
        "print",
        "rad",
        "random",
        "randomseed",
        "rawequal",
        "rawget",
        "rawset",
        "read",
        "remove",
        "rename",
        "rep",
        "require",
        "resume",
        "reverse",
        "running",
        "seeall",
        "select",
        "self",
        "setfenv",
        "sethook",
        "setlocal",
        "setlocale",
        "setmetatable",
        "setn",
        "setupvalue",
        "sin",
        "sinh",
        "sort",
        "sqrt",
        "status",
        "stderr",
        "stdin",
        "stdout",
        "string",
        "sub",
        "table",
        "tan",
        "tanh",
        "time",
        "tmpfile",
        "tmpname",
        "tonumber",
        "tostring",
        "traceback",
        "type",
        "unpack",
        "upper",
        "wrap",
        "write",
        "xpcall",
        "yield"
      ]
    },
    contains: [
      ...COMMENTS,
      FUNCTION_DECLARATION,
      NUMBER,
      modes.SINGLE_QUOTED_STRING,
      modes.DOUBLE_QUOTED_STRING,
      LEVELED_STRING,
      UNCLOSED_LEVELED_STRING,
      LONG_STRING
    ]
  };
}
