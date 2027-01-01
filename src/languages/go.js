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
    illegal: /["']/,
    contains: [ NESTED_PARENS, ...COMMENTS ]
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
  // `name(` or `name[T any](` qualifies, so a plain function's argument list
  // is unaffected
  // A method's receiver, ie the `(c *exec.Cmd)` of `func (c *exec.Cmd) Run()`.
  // Two shapes qualify, and both need the closing `(` after the name:
  // - a named receiver, `name Type` or `*Type`, optionally generic
  //   (`Run[T any](...)`), whose group has a space or `*` in it;
  // - an unnamed receiver, a single type (`func (int) M()`), with no
  //   brackets after the name. A conversion such as
  //   `func(int) Box[int](nil)` has brackets, so it does not qualify.
  const TYPE_PARAM_LIST = /\[(?:[^\[\]]|\[[^\[\]]*\])*\]/;
  const NAMED_RECEIVER = regex.concat(
    /[^)\s*]+[\s*][^)]*\)\s*(?!func\b)[a-zA-Z_]\w*\s*/,
    regex.concat('(?:', TYPE_PARAM_LIST, '\\s*)?'),
    /\(/
  );
  const UNNAMED_RECEIVER = /[^)]*\)\s*(?!func\b)[a-zA-Z_]\w*\s*\(/;
  const RECEIVER = hljs.inherit(PARAMS, {
    begin: regex.concat(/\(/, regex.lookahead(regex.either(
      NAMED_RECEIVER,
      UNNAMED_RECEIVER
    ))),
    endsParent: false
  });
  return {
    name: 'Go',
    aliases: [ 'golang' ],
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
            match: /-?\b0[xX]\.[a-fA-F0-9](_?[a-fA-F0-9])*[pP][+-]?\d(_?\d)*i?/, // hex without a present digit before . (making a digit afterwards required)
          },
          {
            match: /-?\b0[xX](_?[a-fA-F0-9])+((\.([a-fA-F0-9](_?[a-fA-F0-9])*)?)?[pP][+-]?\d(_?\d)*)?i?/, // hex with a present digit before . (making a digit afterwards optional)
          },
          {
            match: /-?\b0[oO](_?[0-7])*i?/, // leading 0o octal
          },
          {
            match: /-?\b0[bB](_?[01])*i?/, // leading 0b binary
          },
          {
            match: /-?\.\d(_?\d)*([eE][+-]?\d(_?\d)*)?i?/, // decimal without a present digit before . (making a digit afterwards required)
          },
          {
            match: /-?\b\d(_?\d)*(\.(\d(_?\d)*)?)?([eE][+-]?\d(_?\d)*)?i?/, // decimal with a present digit before . (making a digit afterwards optional)
          }
        ]
      },
      {
        beginKeywords: 'func',
        end: '\\s*(\\{|$)',
        excludeEnd: true,
        contains: [
          RECEIVER,
          hljs.inherit(hljs.TITLE_MODE, {scope: "title.function"}),
          TYPE_PARAMS,
          PARAMS
        ]
      }
    ]
  };
}
