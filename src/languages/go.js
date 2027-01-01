/*
Language: Go
Author: Stephan Kountso aka StepLg <steplg@gmail.com>
Contributors: Evgeny Stepanischev <imbolk@gmail.com>
Description: Google go language (golang). For info about language
Website: http://golang.org/
Category: common, system
*/

export default function(hljs) {
  const regex = hljs.regex;
  // https://go.dev/ref/spec#Identifiers - a letter or `_`, then letters,
  // `_` and decimal digits, where letters and digits may be any Unicode ones
  const IDENT_RE = /[\p{L}_][\p{L}\p{Nd}_]*/u;
  // `\b` only knows ASCII, even with the `u` flag, so the start of a number
  // needs its own check to not match the `2` of `π2`
  const NUMBER_START_RE = /-?(?<![\p{L}\p{Nd}_])/u;
  const LITERALS = [
    "true",
    "false",
    "iota",
    "nil"
  ];
  const BUILT_INS = [
    "append",
    "cap",
    "clear",
    "close",
    "complex",
    "copy",
    "imag",
    "len",
    "make",
    "max",
    "min",
    "new",
    "panic",
    "print",
    "println",
    "real",
    "recover",
    "delete"
  ];
  const TYPES = [
    "any",
    "bool",
    "byte",
    "comparable",
    "complex64",
    "complex128",
    "error",
    "float32",
    "float64",
    "int8",
    "int16",
    "int32",
    "int64",
    "string",
    "uint8",
    "uint16",
    "uint32",
    "uint64",
    "int",
    "uint",
    "uintptr",
    "rune"
  ];
  const KWS = [
    "break",
    "case",
    "chan",
    "const",
    "continue",
    "default",
    "defer",
    "else",
    "fallthrough",
    "for",
    "func",
    "go",
    "goto",
    "if",
    "import",
    "interface",
    "map",
    "package",
    "range",
    "return",
    "select",
    "struct",
    "switch",
    "type",
    "var",
  ];
  const KEYWORDS = {
    $pattern: IDENT_RE,
    keyword: KWS,
    type: TYPES,
    literal: LITERALS,
    built_in: BUILT_INS
  };
  const COMMENTS = [
    hljs.C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE
  ];
  // parentheses inside the parameters, ie the `(T)` of `(f func(T) bool)`
  const NESTED_PARENS = {
    begin: /\(/,
    end: /\)/,
    keywords: KEYWORDS,
    // Strings are consumed as units so a `(` inside one (a struct tag)
    // does not open a nested group of its own.
    contains: [ 'self', hljs.QUOTE_STRING_MODE, hljs.APOS_STRING_MODE, { begin: '`', end: '`' }, ...COMMENTS ]
  };
  const PARAMS = {
    scope: 'params',
    begin: /\(/,
    end: /\)/,
    endsParent: true,
    keywords: KEYWORDS,
    // Strings are consumed as units so a `(` inside one (a struct tag
    // in a direct parameter) does not open a nested group of its own.
    contains: [ hljs.QUOTE_STRING_MODE, hljs.APOS_STRING_MODE, { begin: '`', end: '`' }, NESTED_PARENS, ...COMMENTS ]
  };
  // the `[K comparable, V any]` of a generic function
  const TYPE_PARAMS = {
    begin: /\[/,
    end: /\]/,
    keywords: KEYWORDS,
    // Strings are consumed as units so a `]` inside one does not close
    // the type parameter list early.
    contains: [ 'self', hljs.QUOTE_STRING_MODE, hljs.APOS_STRING_MODE, { begin: '`', end: '`' }, ...COMMENTS ]
  };
  // a method's receiver, ie the `(c *exec.Cmd)` of `func (c *exec.Cmd) Run()` -
  // it must not end the function mode, otherwise the method name that follows
  // it is never seen; only a parenthesized group directly followed by
  // `name(` qualifies, so a plain function's argument list is unaffected
  const RECEIVER = hljs.inherit(PARAMS, {
    // The second `(` must not open a call: a conversion such as
    // `func(int) É(makeF(42))` has a call as its argument, while a
    // method's parameter list holds declarations.
    begin: regex.concat(/\(/, regex.lookahead(regex.concat(/[^)]+\)\s*(?!func(?![\p{L}\p{Nd}_]))/u, IDENT_RE, /\s*\(/, /(?![\p{L}_][\p{L}\p{Nd}_]*\s*\()/u))),
    endsParent: false
  });
  return {
    name: 'Go',
    aliases: [ 'golang' ],
    unicodeRegex: true,
    keywords: KEYWORDS,
    illegal: '</',
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      {
        className: 'string',
        variants: [
          hljs.QUOTE_STRING_MODE,
          hljs.APOS_STRING_MODE,
          {
            begin: '`',
            end: '`'
          }
        ]
      },
      {
        className: 'number',
        variants: [
          {
            match: regex.concat(NUMBER_START_RE, /0[xX]\.[a-fA-F0-9](_?[a-fA-F0-9])*[pP][+-]?\d(_?\d)*i?/), // hex without a present digit before . (making a digit afterwards required)
          },
          {
            match: regex.concat(NUMBER_START_RE, /0[xX](_?[a-fA-F0-9])+((\.([a-fA-F0-9](_?[a-fA-F0-9])*)?)?[pP][+-]?\d(_?\d)*)?i?/), // hex with a present digit before . (making a digit afterwards optional)
          },
          {
            match: regex.concat(NUMBER_START_RE, /0[oO](_?[0-7])*i?/), // leading 0o octal
          },
          {
            match: regex.concat(NUMBER_START_RE, /0[bB](_?[01])*i?/), // leading 0b binary
          },
          {
            match: /-?\.\d(_?\d)*([eE][+-]?\d(_?\d)*)?i?/, // decimal without a present digit before . (making a digit afterwards required)
          },
          {
            match: regex.concat(NUMBER_START_RE, /\d(_?\d)*(\.(\d(_?\d)*)?)?([eE][+-]?\d(_?\d)*)?i?/), // decimal with a present digit before . (making a digit afterwards optional)
          }
        ]
      },
      {
        // not `beginKeywords`, its `\b` would also match the `func` of `func名`
        begin: /(?<![\p{L}\p{Nd}_.])func(?![\p{L}\p{Nd}_.])/u,
        beginScope: 'keyword',
        end: '\\s*(\\{|$)',
        excludeEnd: true,
        contains: [
          RECEIVER,
          hljs.inherit(hljs.TITLE_MODE, { scope: "title.function", begin: IDENT_RE }),
          TYPE_PARAMS,
          PARAMS
        ]
      }
    ]
  };
}
