/*
Language: Batch file (DOS)
Author: Alexander Makarov <sam@rmcreative.ru>
Contributors: Anton Kochkov <anton.kochkov@gmail.com>
Website: https://en.wikipedia.org/wiki/Batch_file
Category: scripting
*/

/** @type LanguageFn */
export default function(hljs) {
  const COMMENT = hljs.COMMENT(
    /^\s*@?rem\b/, /$/,
    { relevance: 10 }
  );
  const DOUBLE_COLON_COMMENT = hljs.COMMENT(
    /^\s*::/, /$/
  );
  const LABEL = {
    scope: 'symbol',
    match: hljs.regex.concat(/^\s*/, /:[A-Za-z._?][A-Za-z0-9_$#@~.?]*/),
    relevance: 0,
    starts: {
      relevance: 0,
      contains: [
        // trailing content on a label line is ignored by cmd — scope it as a comment
        { scope: 'comment', match: /.+(?=$)/, relevance: 0 }
      ]
    }
  };
  const DISPATCH = {
    variants: [
      {
        // call :label / goto :label — the colon is required: `call` only jumps
        // to a label with it (without `:`, `call` invokes a command/script)
        match: [/\b(?:call|goto)\b/, /[ \t]*/, /:[A-Za-z._?][A-Za-z0-9_$#@~.?]*/],
        scope: { 1: 'keyword', 3: 'symbol' }
      },
      {
        // goto label — bare target; horizontal whitespace required so that
        // `goto.txt`-style filenames are not mis-scoped, and \s\n never matches
        match: [/\bgoto\b/, /[ \t]+/, /[A-Za-z._?][A-Za-z0-9_$#@~.?]*/],
        scope: { 1: 'keyword', 3: 'symbol' }
      }
    ]
  };
  const KEYWORDS = [
    "if",
    "else",
    "goto",
    "for",
    "in",
    "do",
    "call",
    "exit",
    "not",
    "exist",
    "errorlevel",
    "defined",
    "equ",
    "neq",
    "lss",
    "leq",
    "gtr",
    "geq"
  ];
  const BUILT_INS = [
    "prn",
    "nul",
    "lpt3",
    "lpt2",
    "lpt1",
    "con",
    "com4",
    "com3",
    "com2",
    "com1",
    "aux",
    "shift",
    "cd",
    "dir",
    "echo",
    "setlocal",
    "endlocal",
    "set",
    "pause",
    "copy",
    "append",
    "assoc",
    "at",
    "attrib",
    "break",
    "cacls",
    "cd",
    "chcp",
    "chdir",
    "chkdsk",
    "chkntfs",
    "cls",
    "cmd",
    "color",
    "comp",
    "compact",
    "convert",
    "date",
    "dir",
    "diskcomp",
    "diskcopy",
    "doskey",
    "erase",
    "fs",
    "find",
    "findstr",
    "format",
    "ftype",
    "graftabl",
    "help",
    "keyb",
    "label",
    "md",
    "mkdir",
    "mode",
    "more",
    "move",
    "path",
    "pause",
    "print",
    "popd",
    "pushd",
    "promt",
    "rd",
    "recover",
    "rem",
    "rename",
    "replace",
    "restore",
    "rmdir",
    "shift",
    "sort",
    "start",
    "subst",
    "time",
    "title",
    "tree",
    "type",
    "ver",
    "verify",
    "vol",
    // winutils
    "ping",
    "net",
    "ipconfig",
    "taskkill",
    "xcopy",
    "ren",
    "del"
  ];

  const VARIABLE = {
    scope: 'variable',
    // quotes and newlines excluded so a VARIABLE inside a string can't eat
    // the closing quote (or run past the line) — e.g. echo "100%"+100%
    begin: /%%[^ "'\n]|%[^ "'\n]+?%|![^ "'\n]+?!/
  };

  const STRINGS = [
    {
      scope: 'string',
      begin: /"/,
      end: /"/,
      contains: [
        VARIABLE
      ]
    }
    // NOTE: no single-quote mode — batch has no general single-quoted string
    // literals, and an unbounded '...' lets an ordinary apostrophe (Don't)
    // swallow the rest of the file (Neon review)
  ];

  return {
    name: 'Batch file (DOS)',
    aliases: [
      'bat',
      'batch',
      'cmd'
    ],
    case_insensitive: true,
    illegal: /\/\*/,
    keywords: {
      keyword: KEYWORDS,
      built_in: BUILT_INS
    },
    contains: [
      DOUBLE_COLON_COMMENT,
      COMMENT,
      ...STRINGS,
      VARIABLE,
      LABEL,
      DISPATCH,
      {
        scope: 'number',
        begin: /\b\d+/,
        relevance: 0
      }
    ]
  };
}
