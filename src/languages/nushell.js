/*
Language: Nushell
Description: A new type of shell operating on structured data
Website: https://www.nushell.sh/
Category: scripting
*/

/** @type LanguageFn */
export default function (hljs) {
  const regex = hljs.regex;

  const KEYWORDS = [
    "alias",
    "and",
    "as",
    "bit-and",
    "bit-or",
    "bit-shl",
    "bit-shr",
    "bit-xor",
    "break",
    "catch",
    "collect",
    "const",
    "continue",
    "def",
    "else",
    "ends-with",
    "export",
    "export-env",
    "extern",
    "finally",
    "for",
    "has",
    "hide",
    "if",
    "in",
    "let",
    "like",
    "loop",
    "match",
    "mod",
    "module",
    "mut",
    "newer-than",
    "not",
    "not-ends-with",
    "not-has",
    "not-in",
    "not-like",
    "not-starts-with",
    "older-than",
    "or",
    "overlay",
    "return",
    "run",
    "source",
    "source-env",
    "starts-with",
    "try",
    "use",
    "where",
    "while",
    "xor",
  ];

  const LITERALS = [
    "true",
    "false",
    "null",
    "inf",
    "nan",
    "NaN",
  ];

  // Types that do not collide with standalone built-in commands
  const TYPES = [
    "binary",
    "bool",
    "cell-path",
    "closure",
    "datetime",
    "directory",
    "duration",
    "error",
    "filesize",
    "float",
    "int",
    "list",
    "matrix",
    "nothing",
    "number",
    "oneof",
    "path",
    "range",
    "record",
    "semver-range",
    "semver",
    "string",
  ];

  // Full set of built-in types (including `any`, `glob`, `table` which are also commands)
  const ALL_TYPES = TYPES.concat([
    "any",
    "glob",
    "table",
  ]);

  // Executable single-word built-in commands (excluding namespace-only help stubs)
  const BUILT_INS = [
    "all",
    "ansi",
    "any",
    "append",
    "ast",
    "cal",
    "cd",
    "char",
    "chunk-by",
    "chunks",
    "clear",
    "columns",
    "combinations",
    "commandline",
    "compact",
    "complete",
    "cp",
    "debug",
    "decode",
    "default",
    "describe",
    "difference",
    "do",
    "drop",
    "du",
    "each",
    "echo",
    "encode",
    "enumerate",
    "every",
    "exec",
    "exit",
    "explain",
    "explore",
    "fill",
    "find",
    "first",
    "flatten",
    "generate",
    "get",
    "glob",
    "grid",
    "group-by",
    "headers",
    "help",
    "hide-env",
    "histogram",
    "history",
    "http",
    "idx",
    "ignore",
    "input",
    "insert",
    "inspect",
    "interleave",
    "intersect",
    "is-admin",
    "is-empty",
    "is-not-empty",
    "is-redirected",
    "is-terminal",
    "items",
    "join",
    "kill",
    "last",
    "length",
    "lines",
    "load-env",
    "ls",
    "merge",
    "metadata",
    "mkdir",
    "mktemp",
    "move",
    "mv",
    "nu-check",
    "nu-highlight",
    "open",
    "panic",
    "par-each",
    "parse",
    "peek",
    "permutations",
    "plugin",
    "port",
    "prepend",
    "print",
    "ps",
    "reduce",
    "reject",
    "rename",
    "reverse",
    "rm",
    "rotate",
    "run-external",
    "run-internal",
    "save",
    "schema",
    "scope",
    "select",
    "seq",
    "shuffle",
    "skip",
    "sleep",
    "slice",
    "sort",
    "sort-by",
    "start",
    "table",
    "take",
    "tee",
    "timeit",
    "touch",
    "transpose",
    "tutor",
    "ulimit",
    "umask",
    "uname",
    "union",
    "uniq",
    "uniq-by",
    "unlet",
    "update",
    "upsert",
    "values",
    "version",
    "watch",
    "which",
    "whoami",
    "window",
    "with-env",
    "wrap",
    "zip",
  ];

  function subcmd(parent, children) {
    return regex.concat(parent, /[ \t]+/, regex.either.apply(null, children));
  }

  const SUBCOMMAND_PATTERNS = [
    subcmd("abbr", ["list"]),
    subcmd("ansi", ["gradient", "link", "opt", "strip"]),
    subcmd("attr", [
      "complete[ \\t]+external",
      "category",
      "complete",
      "deprecated",
      "example",
      "interactive",
      "search-terms",
      "structured",
    ]),
    subcmd("bits", ["and", "not", "or", "rol", "ror", "shl", "shr", "xor"]),
    subcmd("bytes", [
      "add",
      "at",
      "build",
      "collect",
      "ends-with",
      "index-of",
      "length",
      "remove",
      "replace",
      "reverse",
      "split",
      "starts-with",
    ]),
    subcmd("commandline", [
      "complete",
      "edit",
      "get-cursor",
      "set-cursor",
      "set-prompt",
    ]),
    subcmd("config", [
      "default",
      "env",
      "flatten",
      "nu",
      "reset",
      "use-colors",
    ]),
    subcmd("date", [
      "from-human",
      "humanize",
      "list-timezone",
      "now",
      "to-timezone",
    ]),
    subcmd("debug", ["env", "experimental-options", "info", "profile"]),
    subcmd("decode", ["base32hex", "base32", "base64", "hex"]),
    subcmd("detect", ["columns", "type"]),
    subcmd("drop", ["column", "nth"]),
    subcmd("each", ["while"]),
    subcmd("encode", ["base32hex", "base32", "base64", "hex"]),
    subcmd("error", ["make"]),
    subcmd("explore", ["config", "regex"]),
    subcmd("format", [
      "bits",
      "date",
      "duration",
      "filesize",
      "number",
      "pattern",
    ]),
    subcmd("from", [
      "csv",
      "dotenv",
      "json",
      "kdl",
      "md",
      "msgpackz",
      "msgpack",
      "nuon",
      "ods",
      "ssv",
      "toml",
      "tsv",
      "url",
      "xlsx",
      "xml",
      "yaml",
      "yml",
    ]),
    subcmd("generate", ["completions"]),
    subcmd("hash", ["md5", "sha256", "sha512"]),
    subcmd("help", [
      "aliases",
      "commands",
      "escapes",
      "externs",
      "modules",
      "operators",
      "pipe-and-redirect",
    ]),
    subcmd("history", ["import", "session"]),
    subcmd("http", [
      "delete",
      "get",
      "head",
      "options",
      "patch",
      "pool",
      "post",
      "put",
    ]),
    subcmd("idx", [
      "dirs",
      "drop",
      "files",
      "find",
      "init",
      "search",
      "status",
      "watch",
    ]),
    subcmd("input", ["list", "listen"]),
    subcmd("into", [
      "binary",
      "bool",
      "cell-path",
      "datetime",
      "duration",
      "filesize",
      "float",
      "glob",
      "int",
      "matrix",
      "record",
      "semver-range",
      "semver",
      "sqlite",
      "string",
      "value",
    ]),
    subcmd("job", [
      "describe",
      "flush",
      "id",
      "kill",
      "list",
      "recv",
      "send",
      "spawn",
      "unfreeze",
    ]),
    subcmd("keybindings", ["default", "list", "listen"]),
    subcmd("math", [
      "abs",
      "arccosh",
      "arccos",
      "arcsinh",
      "arcsin",
      "arctanh",
      "arctan",
      "avg",
      "cbrt",
      "ceil",
      "cosh",
      "cos",
      "exp",
      "floor",
      "ln",
      "log",
      "max",
      "median",
      "min",
      "mode",
      "product",
      "round",
      "sinh",
      "sin",
      "sqrt",
      "stddev",
      "sum",
      "tanh",
      "tan",
      "variance",
    ]),
    subcmd("matrix", [
      "add",
      "get-col",
      "get-row",
      "identity",
      "into-nu",
      "map",
      "max",
      "mean",
      "multiply",
      "reduce",
      "reshape",
      "scale",
      "set-col",
      "set-row",
      "subtract",
      "sum",
      "transpose",
      "zeros",
    ]),
    subcmd("merge", ["deep"]),
    subcmd("metadata", ["access", "set"]),
    subcmd("overlay", ["list"]),
    subcmd("path", [
      "basename",
      "dirname",
      "exists",
      "expand",
      "join",
      "parse",
      "relative-to",
      "self",
      "split",
      "type",
    ]),
    subcmd("plugin", ["add", "list", "rm", "stop"]),
    subcmd("query", ["db"]),
    subcmd("random", [
      "binary",
      "bool",
      "chars",
      "float",
      "int",
      "pass",
      "uuid",
    ]),
    subcmd("record", ["apply", "each", "walk", "where"]),
    subcmd("roll", ["down", "left", "right", "up"]),
    subcmd("scope", [
      "aliases",
      "commands",
      "engine-stats",
      "externs",
      "modules",
      "variables",
    ]),
    subcmd("semver", ["bump"]),
    subcmd("seq", ["char", "date"]),
    subcmd("skip", ["until", "while"]),
    subcmd("split", ["cell-path", "chars", "column", "list", "row", "words"]),
    subcmd("stor", [
      "create",
      "delete",
      "export",
      "import",
      "insert",
      "open",
      "reset",
      "update",
    ]),
    subcmd("str", [
      "camel-case",
      "capitalize",
      "contains",
      "distance",
      "downcase",
      "ends-with",
      "escape-regex",
      "expand",
      "index-of",
      "join",
      "kebab-case",
      "length",
      "lowercase",
      "pascal-case",
      "replace",
      "reverse",
      "screaming-snake-case",
      "snake-case",
      "starts-with",
      "stats",
      "substring",
      "title-case",
      "trim",
      "upcase",
      "uppercase",
    ]),
    subcmd("sys", ["cpu", "disks", "host", "mem", "net", "temp", "users"]),
    subcmd("take", ["until", "while"]),
    subcmd("term", ["query", "size"]),
    subcmd("to", [
      "csv",
      "dotenv",
      "html",
      "json",
      "kdl",
      "md",
      "msgpackz",
      "msgpack",
      "nuon",
      "text",
      "toml",
      "tsv",
      "txt",
      "xml",
      "yaml",
      "yml",
    ]),
    subcmd("tui", [
      "bind",
      "box",
      "button",
      "debug",
      "label",
      "log",
      "menu",
      "preview",
      "progress",
      "run",
      "search",
      "select",
      "split",
      "tab",
      "table",
      "textbox",
      "tree",
    ]),
    subcmd("update", ["cells"]),
    subcmd("url", [
      "build-query",
      "decode",
      "encode",
      "join",
      "parse",
      "split-query",
    ]),
    subcmd("version", ["check"]),
    subcmd("view", ["blocks", "files", "ir", "source", "span"]),
  ];

  // A comment begins at start of input or after whitespace / block delimiters;
  // `foo#bar` (e.g. `nix run nixpkgs#hello` or URL anchors) is not a comment.
  // (Callback used because grammars must remain ES2015 without lookbehind.)
  function commentBoundary(match, response) {
    if (match.index === 0) return;
    const prev = match.input[match.index - 1];
    if (/[\s(\[{;|]/.test(prev)) return;
    response.ignoreMatch();
  }

  // Prevent matching tokens immediately after `-`, `.`, or `/` inside barewords/paths
  // (while still allowing spread/range `..` / `...` before parameter names like `...paths: path`)
  function wordBoundaryBefore(match, response) {
    if (match.index === 0) return;
    const prev = match.input[match.index - 1];
    if (/[\w./-]/.test(prev)) {
      if (
        prev === "." && match.index >= 2 && match.input[match.index - 2] === "."
      ) {
        return;
      }
      response.ignoreMatch();
    }
  }

  // Prevent matching `8` in `utf-8` or `2` in `v1.2` as standalone numbers
  function numberBoundary(match, response) {
    if (match.index === 0) return;
    const prev = match.input[match.index - 1];
    if (/[\w./-]/.test(prev)) {
      if (
        prev === "-" &&
        (match.index === 1 ||
          /[\s(\[{,=:;|.]/.test(match.input[match.index - 2]))
      ) {
        return;
      }
      if (
        prev === "." && match.index >= 2 && match.input[match.index - 2] === "."
      ) {
        return;
      }
      response.ignoreMatch();
    }
  }

  function flagBoundary(match, response) {
    if (match.index === 0) return;
    if (!/[\s(\[]/.test(match.input[match.index - 1])) {
      response.ignoreMatch();
    }
  }

  function whitespaceBefore(match, response) {
    if (match.index === 0) return;
    if (!/\s/.test(match.input[match.index - 1])) {
      response.ignoreMatch();
    }
  }

  function unaryMinusBoundary(match, response) {
    if (match.index === 0) return;
    if (!/[\s(\[{,;:|=]/.test(match.input[match.index - 1])) {
      response.ignoreMatch();
    }
  }

  const SHEBANG = hljs.SHEBANG({
    binary: /nu(?:shell)?/,
  });

  const COMMENT = hljs.inherit(
    hljs.COMMENT(/#/, /$/),
    { "on:begin": commentBoundary },
  );

  const ESCAPE = {
    scope: "char.escape",
    match: /\\(?:["'\\/(){}$^#|~abefnrt]|u\{[0-9a-fA-F]{1,6}\})/,
  };

  const DOUBLE_STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [ESCAPE],
  };

  const SINGLE_STRING = {
    scope: "string",
    begin: /'/,
    end: /'/,
    contains: [{ match: /''/ }],
  };

  const BACKTICK_STRING = {
    scope: "string",
    begin: /`/,
    end: /`/,
  };

  const RAW_STRING = hljs.END_SAME_AS_BEGIN({
    scope: "string",
    begin: /\br(#{1,255})'/,
    end: /'(#{1,255})/,
  });

  const SUBST = {
    scope: "subst",
    begin: /\(/,
    end: /\)/,
    keywords: {
      $pattern: /[./]?[A-Za-z_][\w-]*/,
      keyword: KEYWORDS,
      type: TYPES,
      literal: LITERALS,
      built_in: BUILT_INS,
    },
    contains: [],
  };

  const INTERP_DOUBLE_STRING = {
    scope: "string",
    begin: /\$"/,
    end: /"/,
    contains: [
      ESCAPE,
      SUBST,
    ],
  };

  const INTERP_SINGLE_STRING = {
    scope: "string",
    begin: /\$'/,
    end: /'/,
    contains: [
      { match: /''/ },
      SUBST,
    ],
  };

  const BINARY_LITERAL = {
    scope: "number",
    begin: /\b0[xbo]\[/,
    end: /\]/,
    "on:begin": numberBoundary,
    contains: [COMMENT],
  };

  const DATETIME = {
    scope: "number",
    match:
      /\b\d{4}-\d{2}-\d{2}(?:[Tt]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[Zz]|[+-]\d{2}:\d{2})?)?\b/,
    "on:begin": numberBoundary,
  };

  const NUMBER_UNITS =
    /(?:ns|us|µs|ms|sec|min|hr|day|wk|[bB]|[kmgtpeKMGTPE][iI]?[bB])/;
  const NUMBER = {
    scope: "number",
    "on:begin": numberBoundary,
    variants: [
      { match: /\b0b[01_]+\b/ },
      { match: /\b0o[0-7_]+\b/ },
      { match: /\b0x[0-9a-fA-F_]+\b/ },
      {
        match: regex.concat(
          /\b\d[\d_]*/,
          regex.optional(/\.\d[\d_]*/),
          regex.optional(/[eE][+-]?\d[\d_]*/),
          regex.optional(NUMBER_UNITS),
          /\b/,
        ),
      },
    ],
  };

  const CELL_PATH_TAIL = {
    end: /(?!(?:\.["'\dA-Za-z_]))/,
    contains: [
      {
        scope: "string",
        begin: /\."/,
        end: /"[?!]?/,
        contains: [ESCAPE],
      },
      {
        scope: "string",
        begin: /\.'/,
        end: /'[?!]?/,
        contains: [{ match: /''/ }],
      },
      {
        match: [
          /\./,
          /\d+/,
          /[?!]?/,
        ],
        scope: {
          2: "number",
          3: "operator",
        },
      },
      {
        match: [
          /\./,
          /[A-Za-z_][\w-]*/,
          /[?!]?/,
        ],
        scope: {
          2: "property",
          3: "operator",
        },
      },
    ],
  };

  const LANGUAGE_VARIABLE = {
    scope: "variable.language",
    match: /\$(?:in|nu|env|it)\b/,
    starts: CELL_PATH_TAIL,
  };

  const CONSTANT_VARIABLE = {
    scope: "variable.constant",
    match: /\$(?:NU_LIB_DIRS|NU_PLUGIN_DIRS)\b/,
    starts: CELL_PATH_TAIL,
  };

  const VARIABLE = {
    scope: "variable",
    match: /\$\w+/,
    starts: CELL_PATH_TAIL,
  };

  const CELL_PATH_ROOT = {
    scope: "variable",
    match: /\$(?=\.["'\dA-Za-z_])/,
    starts: CELL_PATH_TAIL,
  };

  const ATTRIBUTE = {
    match: [
      /(?:^|;)[ \t]*/,
      /@[A-Za-z_][\w-]*/,
    ],
    scope: {
      2: "meta",
    },
  };

  // Bounded to 128 chars so long lines without `:` are not rescanned quadratically (see #4582)
  const RECORD_KEY = {
    scope: "attr",
    match: /\b[A-Za-z_][\w-]{0,127}(?=\??:(?![:/\\]))/,
    "on:begin": wordBoundaryBefore,
  };

  const ALL_TYPES_RE = regex.concat(
    /\b/,
    regex.either.apply(null, ALL_TYPES),
    /(?![\w<-])/,
  );

  const GENERIC_TYPE = {
    begin: [
      /\b(?:list|record|table|oneof)/,
      /</,
    ],
    beginScope: {
      1: "type",
      2: "punctuation",
    },
    end: />|(?=[;\n#])/,
    endScope: "punctuation",
    keywords: {
      $pattern: /[A-Za-z_][\w-]*/,
      type: ALL_TYPES,
    },
    contains: [
      "self",
      RECORD_KEY,
    ],
  };

  const TYPE_ANNOTATION = {
    variants: [
      {
        match: [
          /\?/,
          /:/,
          /[ \t]*/,
          ALL_TYPES_RE,
        ],
        scope: {
          1: "operator",
          4: "type",
        },
      },
      {
        match: [
          /:/,
          /[ \t]*/,
          ALL_TYPES_RE,
        ],
        scope: {
          3: "type",
        },
      },
      {
        match: [
          /->/,
          /[ \t]*/,
          ALL_TYPES_RE,
        ],
        scope: {
          1: "operator",
          3: "type",
        },
      },
      {
        match: [
          ALL_TYPES_RE,
          /[ \t]+/,
          /->/,
        ],
        scope: {
          1: "type",
          3: "operator",
        },
      },
    ],
  };

  const DEF_COMMAND = {
    begin: /\b(?:export[ \t]+)?(?:def|extern)\b/,
    beginScope: "keyword",
    "on:begin": wordBoundaryBefore,
    end: /(?=[[{\n;#])|$/,
    contains: [
      COMMENT,
      {
        scope: "attr",
        match: /--(?:env|wrapped|strict)\b/,
      },
      {
        scope: "title.function",
        variants: [
          {
            begin: /"/,
            end: /"/,
            contains: [ESCAPE],
          },
          {
            begin: /'/,
            end: /'/,
          },
          {
            match: /[A-Za-z_][\w-]*/,
          },
        ],
      },
    ],
  };

  const TYPE_DECLARATION = {
    begin: [
      /\b(?:export[ \t]+)?type\b/,
      /[ \t]+/,
      /[A-Za-z_][\w-]*/,
      /[ \t]*/,
      /=(?!=)/,
    ],
    beginScope: {
      1: "keyword",
      3: "title.class",
      5: "operator",
    },
    "on:begin": wordBoundaryBefore,
    end: /(?=[;\n#])|$/,
    keywords: {
      $pattern: /[A-Za-z_][\w-]*/,
      type: ALL_TYPES,
    },
    contains: [
      COMMENT,
      GENERIC_TYPE,
      RECORD_KEY,
    ],
  };

  const ALIAS_DECLARATION = {
    match: [
      /\b(?:export[ \t]+)?alias\b/,
      /[ \t]+/,
      /[A-Za-z_][\w-]*/,
      /[ \t]*/,
      /=(?!=)/,
    ],
    scope: {
      1: "keyword",
      3: "title.function",
      5: "operator",
    },
    "on:begin": wordBoundaryBefore,
  };

  const MODULE_DECLARATION = {
    match: [
      /\b(?:export[ \t]+)?module\b/,
      /[ \t]+/,
      /[A-Za-z_][\w-]*/,
    ],
    scope: {
      1: "keyword",
      3: "title.class",
    },
    "on:begin": wordBoundaryBefore,
  };

  const VAR_DECLARATION = {
    begin: [
      /\b(?:let|mut|(?:export[ \t]+)?const)\b/,
      /[ \t]+/,
      /\$?\w+/,
    ],
    beginScope: {
      1: "keyword",
      3: "variable",
    },
    "on:begin": wordBoundaryBefore,
    end: /(?=[=;\n#])|$/,
    keywords: {
      $pattern: /[A-Za-z_][\w-]*/,
      type: ALL_TYPES,
    },
    contains: [
      COMMENT,
      GENERIC_TYPE,
      RECORD_KEY,
    ],
  };

  const FOR_LOOP = {
    match: [
      /\bfor\b/,
      /[ \t]+/,
      /\$?\w+/,
      /[ \t]+/,
      /\bin\b/,
    ],
    scope: {
      1: "keyword",
      3: "variable",
      5: "keyword",
    },
    "on:begin": wordBoundaryBefore,
  };

  const MULTI_WORD_KEYWORDS = {
    scope: "keyword",
    match:
      /\b(?:overlay[ \t]+(?:use|hide|new)|plugin[ \t]+use|export[ \t]+use)(?![\w-])/,
    "on:begin": wordBoundaryBefore,
  };

  const SUBCOMMANDS = {
    scope: "built_in",
    match: regex.concat(
      /\b/,
      regex.either.apply(null, SUBCOMMAND_PATTERNS),
      /(?![\w-])/,
    ),
    "on:begin": wordBoundaryBefore,
  };

  const EXTERNAL_COMMAND = {
    variants: [
      {
        match: [
          /\^/,
          /[A-Za-z0-9_./-]+/,
        ],
        scope: {
          1: "meta",
          2: "title.function.invoke",
        },
      },
      {
        scope: "meta",
        match: /\^(?=[$"'(])/,
      },
    ],
  };

  const FLAGS = {
    scope: "attr",
    match: /--[A-Za-z0-9][\w-]*|-(?!inf\b)[A-Za-z]+\b/,
    "on:begin": flagBoundary,
  };

  const CLOSURE_PARAMS = {
    begin: [
      /\{/,
      /\s*/,
      /\|/,
    ],
    beginScope: {
      3: "punctuation",
    },
    end: /\|/,
    endScope: "punctuation",
    keywords: {
      $pattern: /[A-Za-z_][\w-]*/,
      type: ALL_TYPES,
      literal: LITERALS,
    },
    contains: [
      COMMENT,
      INTERP_DOUBLE_STRING,
      INTERP_SINGLE_STRING,
      RAW_STRING,
      DOUBLE_STRING,
      SINGLE_STRING,
      BACKTICK_STRING,
      BINARY_LITERAL,
      DATETIME,
      NUMBER,
      GENERIC_TYPE,
      TYPE_ANNOTATION,
      LANGUAGE_VARIABLE,
      CONSTANT_VARIABLE,
      VARIABLE,
      {
        scope: "variable",
        match: /\b[A-Za-z_]\w*/,
      },
    ],
  };

  // In Nushell's lexer, binary, assignment, and arrow operators require surrounding
  // whitespace (unlike barewords such as `1+2`, `--color=always`, or `src/**/*.nu`).
  // Pipes (`|`, `e>|`, `o+e>|`), range/spread (`..`, `..=`, `..<`, `...`), and unary `-`
  // do not require surrounding spaces.
  const OPERATORS = {
    scope: "operator",
    variants: [
      {
        match:
          /\b(?:o\+e>\||e>\||o\+e>>?(?=\s)|[oe]>>?(?=\s))|\.\.\.|\.\.[<=]?|\|/,
      },
      {
        match:
          /(?:\+\+=|\+\+|\*\*|\/\/|[+\-*/=!<>]=|=[~>]|!~|->|[+\-*/=<>])(?=\s|$)/,
        "on:begin": whitespaceBefore,
      },
      {
        match: /[+-](?=[$(\d]|inf\b)/,
        "on:begin": unaryMinusBoundary,
      },
    ],
  };

  const MAIN_CONTAINS = [
    SHEBANG,
    COMMENT,
    ATTRIBUTE,
    INTERP_DOUBLE_STRING,
    INTERP_SINGLE_STRING,
    RAW_STRING,
    DOUBLE_STRING,
    SINGLE_STRING,
    BACKTICK_STRING,
    CLOSURE_PARAMS,
    DEF_COMMAND,
    TYPE_DECLARATION,
    ALIAS_DECLARATION,
    MODULE_DECLARATION,
    VAR_DECLARATION,
    FOR_LOOP,
    MULTI_WORD_KEYWORDS,
    SUBCOMMANDS,
    EXTERNAL_COMMAND,
    GENERIC_TYPE,
    RECORD_KEY,
    TYPE_ANNOTATION,
    LANGUAGE_VARIABLE,
    CONSTANT_VARIABLE,
    VARIABLE,
    CELL_PATH_ROOT,
    BINARY_LITERAL,
    DATETIME,
    NUMBER,
    FLAGS,
    OPERATORS,
  ];

  const NESTED_PARENS = {
    begin: /\(/,
    end: /\)/,
    keywords: {
      $pattern: /[./]?[A-Za-z_][\w-]*/,
      keyword: KEYWORDS,
      type: TYPES,
      literal: LITERALS,
      built_in: BUILT_INS,
    },
    contains: [],
  };

  const SUBST_CONTAINS = [NESTED_PARENS].concat(MAIN_CONTAINS);
  NESTED_PARENS.contains = SUBST_CONTAINS;
  SUBST.contains = SUBST_CONTAINS;

  return {
    name: "Nushell",
    aliases: [
      "nu",
      "nushell",
    ],
    keywords: {
      $pattern: /[./]?[A-Za-z_][\w-]*/,
      keyword: KEYWORDS,
      type: TYPES,
      literal: LITERALS,
      built_in: BUILT_INS,
    },
    disableAutodetect: true,
    contains: MAIN_CONTAINS,
  };
}
