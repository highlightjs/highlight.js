/*
Language: Bash
Author: vah <vahtenberg@gmail.com>
Contributrors: Benjamin Pannell <contact@sierrasoftworks.com>
Website: https://www.gnu.org/software/bash/
Category: common, scripting
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const VAR = {};
  const BRACED_VAR = {
    begin: /\$\{/,
    end: /\}/,
    contains: [
      "self",
      {
        begin: /:-/,
        contains: [ VAR ]
      } // default values
    ]
  };
  Object.assign(VAR, {
    className: 'variable',
    variants: [
      { begin: regex.concat(/\$[\w\d#@][\w\d_]*/,
        // negative look-ahead tries to avoid matching patterns that are not
        // Perl at all like $ident$, @ident@, etc.
        `(?![\\w\\d])(?![$])`) },
      BRACED_VAR
    ]
  });

  const SUBST = {
    className: 'subst',
    begin: /\$\(/,
    end: /\)/,
    contains: [ hljs.BACKSLASH_ESCAPE ]
  };
  // a comment begins at the start of a line or after whitespace,
  // `foo#bar` (as in `nix run nixpkgs#btop`) is not a comment
  // note: we can not use an array `match` + `scope: {}` here as that
  // would silently drop the `contains` of COMMENT() (ie. doctags)
  const COMMENT = hljs.inherit(
    hljs.COMMENT(/#/, /$/),
    { begin: /(?<!\S)#/ }
  );
  // Consume <<< before its last two characters can start a heredoc.
  // After an odd number of backslashes the first < is literal, leaving <<.
  const HERE_STRING = {
    match: /(?<!\\)(?:\\\\)*<<</
  };
  const QUOTE_STRING = {
    className: 'string',
    begin: /"/,
    end: /"/,
    contains: [
      hljs.BACKSLASH_ESCAPE,
      VAR,
      SUBST
    ]
  };
  SUBST.contains.push(QUOTE_STRING);
  const ESCAPED_QUOTE = {
    match: /\\"/
  };
  const APOS_STRING = {
    className: 'string',
    begin: /'/,
    end: /'/
  };
  const ANSI_C_STRING = {
    scope: 'string',
    begin: /\$'/,
    end: /'/,
    contains: [ hljs.BACKSLASH_ESCAPE ],
    // Parity invariant: ANSI-C quoting applies when the run of `$` ending at
    // this match (counting it) minus the run of backslashes before it, mod 2,
    // is ODD. The even cases are ignored here: `\$'` (escaped dollar leaves a
    // literal `$`, so the quote opens a plain string) and `$$'` / `$$$$'`
    // (PID variables swallow the dollars).
    /** @type {import('highlight.js').ModeCallback} */
    'on:begin': (match, response) => {
      let i = match.index - 1;
      let dollars = 1;
      while (i >= 0 && match.input[i] === '$') {
        dollars++;
        i--;
      }
      let backslashes = 0;
      while (i >= 0 && match.input[i] === '\\') {
        backslashes++;
        i--;
      }
      if ((dollars - (backslashes % 2)) % 2 === 0) {
        response.ignoreMatch();
      }
    }
  };
  const ESCAPED_APOS = {
    match: /\\'/
  };
  // At a word boundary: preceded by whitespace or the start of input.
  const PRECEDING_WS = /(?<!\S)/;
  // The body of a [[ ... =~ pattern ]] regex: one unquoted word, leaving
  // expansions like $((...)) alone. A $ anchor can also end an alternative
  // or a group, as in (-|$).
  const REGEX_BODY = /(?:\\.|\$(?=[|)\]\s])|[^\s\\'"`$&<>])+/;
  // In [[ ... =~ pattern ]], (( can open nested groups. Consume the
  // unquoted pattern as one word, leaving expansions like $((...)) alone.
  const REGEX_TEST = {
    match: regex.concat(
      PRECEDING_WS,
      /=~[ \t]+(?![#<>&|;])/,
      REGEX_BODY,
      /(?=\s+(?:\]\]|\)|&&|\|\|))/
    )
  };
  const ARITHMETIC = {
    begin: /\$?\(\(/,
    end: /\)\)/,
    contains: [
      {
        begin: /\d+#[0-9a-f]+/,
        className: "number"
      },
      hljs.NUMBER_MODE,
      VAR
    ]
  };
  const SH_LIKE_SHELLS = [
    "fish",
    "bash",
    "zsh",
    "sh",
    "csh",
    "ksh",
    "tcsh",
    "dash",
    "scsh",
  ];
  const KNOWN_SHEBANG = hljs.SHEBANG({
    binary: `(${SH_LIKE_SHELLS.join("|")})`,
  });
  const FUNCTION = {
    scope: 'title.function',
    begin: /\b\w+(?=\s*\(\s*\)\s*\{)/
  };

  const bashArguments = (whitespace = /\s/) => ({
    match: [ whitespace, /-{1,2}[\w-]+/ ],
    scope: { 2: "attr" }
  });

  const KEYWORDS = [
    "if",
    "then",
    "else",
    "elif",
    "fi",
    "time",
    "for",
    "while",
    "until",
    "in",
    "do",
    "done",
    "case",
    "esac",
    "coproc",
    "function",
    "select"
  ];

  const LITERALS = [
    "true",
    "false"
  ];

  // to consume paths to prevent keyword matches inside them
  const PATH_MODE = { match: /(\/[a-z._-]+)+/ };

  // http://www.gnu.org/software/bash/manual/html_node/Shell-Builtin-Commands.html
  const SHELL_BUILT_INS = [
    "break",
    "cd",
    "continue",
    "eval",
    "exec",
    "exit",
    "export",
    "getopts",
    "hash",
    "pwd",
    "readonly",
    "return",
    "shift",
    "test",
    "times",
    "trap",
    "umask",
    "unset"
  ];

  const COMPARISONS = [
    "-eq",
    "-ne",
    "-lt",
    "-le",
    "-gt",
    "-ge"
  ];

  const BASH_BUILT_INS = [
    "alias",
    "bind",
    "builtin",
    "caller",
    "command",
    "declare",
    "echo",
    "enable",
    "help",
    "let",
    "local",
    "logout",
    "mapfile",
    "printf",
    "read",
    "readarray",
    "source",
    "sudo",
    "type",
    "typeset",
    "ulimit",
    "unalias"
  ];

  const ZSH_BUILT_INS = [
    "autoload",
    "bg",
    "bindkey",
    "bye",
    "cap",
    "chdir",
    "clone",
    "comparguments",
    "compcall",
    "compctl",
    "compdescribe",
    "compfiles",
    "compgroups",
    "compquote",
    "comptags",
    "comptry",
    "compvalues",
    "dirs",
    "disable",
    "disown",
    "echotc",
    "echoti",
    "emulate",
    "fc",
    "fg",
    "float",
    "functions",
    "getcap",
    "getln",
    "history",
    "integer",
    "jobs",
    "kill",
    "limit",
    "log",
    "noglob",
    "popd",
    "print",
    "pushd",
    "pushln",
    "rehash",
    "sched",
    "setcap",
    "setopt",
    "stat",
    "suspend",
    "ttyctl",
    "unfunction",
    "unhash",
    "unlimit",
    "unsetopt",
    "vared",
    "wait",
    "whence",
    "where",
    "which",
    "zcompile",
    "zformat",
    "zftp",
    "zle",
    "zmodload",
    "zparseopts",
    "zprof",
    "zpty",
    "zregexparse",
    "zsocket",
    "zstyle",
    "ztcp"
  ];

  const GNU_CORE_UTILS = [
    "chcon",
    "chgrp",
    "chown",
    "chmod",
    "cp",
    "dd",
    "df",
    "dir",
    "dircolors",
    "ln",
    "ls",
    "mkdir",
    "mkfifo",
    "mknod",
    "mktemp",
    "mv",
    "realpath",
    "rm",
    "rmdir",
    "shred",
    "sync",
    "touch",
    "truncate",
    "vdir",
    "b2sum",
    "base32",
    "base64",
    "cat",
    "cksum",
    "comm",
    "csplit",
    "cut",
    "expand",
    "fmt",
    "fold",
    "head",
    "join",
    "md5sum",
    "nl",
    "numfmt",
    "od",
    "paste",
    "ptx",
    "pr",
    "sha1sum",
    "sha224sum",
    "sha256sum",
    "sha384sum",
    "sha512sum",
    "shuf",
    "sort",
    "split",
    "sum",
    "tac",
    "tail",
    "tr",
    "tsort",
    "unexpand",
    "uniq",
    "wc",
    "arch",
    "basename",
    "chroot",
    "date",
    "dirname",
    "du",
    "echo",
    "env",
    "expr",
    "factor",
    // "false", // keyword literal already
    "groups",
    "hostid",
    "id",
    "link",
    "logname",
    "nice",
    "nohup",
    "nproc",
    "pathchk",
    "pinky",
    "printenv",
    "printf",
    "pwd",
    "readlink",
    "runcon",
    "seq",
    "sleep",
    "stat",
    "stdbuf",
    "stty",
    "tee",
    "test",
    "timeout",
    // "true", // keyword literal already
    "tty",
    "uname",
    "unlink",
    "uptime",
    "users",
    "who",
    "whoami",
    "yes"
  ];

  const COMPARISON = {
    // Comparison operators are test operators (inside `[ ]`), never CLI
    // flags — scope them `operator` everywhere. Consumes leading HORIZONTAL
    // whitespace ([ \t], NOT \s — a \s+ run across blank lines backtracks
    // O(n²) and trips the blank-lines-backtracking guard) so it ties with
    // bashArguments at the same match position and (being ordered before it
    // in `contains`) wins the tie; `(?![\w-])` keeps `-equal`/`-eq-foo` out.
    match: [/[ \t]+/, regex.concat(regex.either(...COMPARISONS), /(?![\w-])/)],
    scope: { 2: "operator" }
  };


  const BASH_KEYWORDS = {

    $pattern: /\b[a-z][a-z0-9._-]+\b/,
    keyword: KEYWORDS,
    literal: LITERALS,
    built_in: [
      ...SHELL_BUILT_INS,
      ...BASH_BUILT_INS,
      // Shell modifiers
      "set",
      "shopt",
      ...ZSH_BUILT_INS,
      ...GNU_CORE_UTILS
    ]
  };


  const COMMAND_LINE_MODES = [

    FUNCTION,
    ARITHMETIC,
    COMMENT,
    COMPARISON,

    // Leave the newline to the heredoc opener's end rule.
    bashArguments(/[ \t]/),
    HERE_STRING,

    PATH_MODE,
    QUOTE_STRING,
    ESCAPED_QUOTE,
    ANSI_C_STRING,
    APOS_STRING,
    ESCAPED_APOS,
    VAR
  ];


  // Look for [[ in common command positions, not as an ordinary argument.
  // Reuse the shell modes so quoted or expanded text does not close the test.
  const CONDITIONAL = {
    // Check the prefix after matching [[, without consuming its keywords.
    begin: /\[\[(?=[ \t\n(])(?<=(?:^|(?<!\\)[;&|(])[ \t]*(?:(?:if|elif|while|until|then|else|do|!|\{)[ \t]+)*\[\[)/,
    end: /[ \t\n)]\]\](?=$|[ \t\n;&|)<>])/,
    keywords: BASH_KEYWORDS,
    contains: [ REGEX_TEST, ...COMMAND_LINE_MODES ]
  };

  // Heredoc with nothing else on the opening line keeps delimiter and body in
  // one string span.
  const HERE_DOC = {
    begin: /<<-?[ \t]*(?=\w+[ \t]*(?:\n|$))/,
    starts: {
      contains: [
        hljs.END_SAME_AS_BEGIN({
          begin: /(\w+)/,
          end: /^[ \t]*(\w+)$/,
          scope: 'string'
        })
      ]
    }
  };
  // Heredoc with commands/redirects/comments following on the opening line:
  // highlight the rest of that command line before entering the heredoc body.
  // Also covers delimiters that are quoted (`<<'EOF'`, `<<"EOF"`, `<<\EOF`) or
  // hold other characters (`<<END-OF`), with or without anything after them.
  let heredocDelimiter = "";
  const HERE_DOC_TRAILING = {
    begin: [ /<<-?[ \t]*/, /'[^'\n]+'|"[^"\n]+"|\\?\w[\w.-]*/ ],
    beginScope: { 2: 'string' },
    end: /\n/,
    keywords: BASH_KEYWORDS,
    contains: [
      { match: /\\\\/ },
      { match: /\\\n/ },
      ...COMMAND_LINE_MODES,
      CONDITIONAL
    ],
    /** @type {import('highlight.js').ModeCallback} */
    'on:begin': (m) => {
      // the closing line never repeats the quotes or the backslash
      heredocDelimiter = m[2].replace(/^\\|^(['"])(.*)\1$/, "$2");
    },
    starts: {
      scope: 'string',
      end: /^[ \t]*(\S.*)$/,
      /** @type {import('highlight.js').ModeCallback} */
      'on:end': (m, resp) => {
        if (heredocDelimiter !== m[1]) resp.ignoreMatch();
      }
    }

  };

  return {
    name: 'Bash',
    aliases: [
      'sh',
      'zsh'
    ],

    keywords: BASH_KEYWORDS,
    contains: [
      KNOWN_SHEBANG, // to catch known shells
      hljs.SHEBANG(), // to catch unknown shells but still highlight the shebang
      CONDITIONAL,
      FUNCTION,
      ARITHMETIC,
      COMMENT,
      COMPARISON,
      bashArguments(),
      HERE_STRING,
      HERE_DOC,
      HERE_DOC_TRAILING,
      PATH_MODE,
      QUOTE_STRING,
      ESCAPED_QUOTE,
      ANSI_C_STRING,
      APOS_STRING,
      ESCAPED_APOS,
      VAR

    ]
  };
}
