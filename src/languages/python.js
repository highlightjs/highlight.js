/*
Language: Python
Description: Python is an interpreted, object-oriented, high-level programming language with dynamic semantics.
Website: https://www.python.org
Category: common
*/

export default function(hljs) {
  const regex = hljs.regex;
  const IDENT_RE = /[\p{XID_Start}_]\p{XID_Continue}*/u;
  // Left boundary for keywords: not preceded by a Unicode identifier
  // continuation character (\b is ASCII-only).
  const IDENT_BOUNDARY = /(?<!\p{XID_Continue})/u;
  // A prompt such as ">>> " already consumed its trailing space,
  // so the lookbehind below checks the preceding code point instead.
  const IMPORT_KEYWORD = /import(?!\p{XID_Continue})/u;
  const MODULE_PATH = regex.concat(IDENT_RE, '(?:', /[ \t]*\.[ \t]*/, IDENT_RE, ')*');
  const IMPORT_FROM = regex.concat(
    /[ \t]*/,
    regex.either(
      regex.concat(/(?:\.[ \t]*)*/, MODULE_PATH, /[ \t]+/),
      /(?:\.[ \t]*)+/
    ),
    IMPORT_KEYWORD
  );
  const RESERVED_WORDS = [
    'and',
    'as',
    'assert',
    'async',
    'await',
    'break',
    'class',
    'continue',
    'def',
    'del',
    'elif',
    'else',
    'except',
    'finally',
    'for',
    'from',
    'global',
    'if',
    'import',
    'in',
    'is',
    'lambda',
    'nonlocal|10',
    'not',
    'or',
    'pass',
    'raise',
    'return',
    'try',
    'while',
    'with',
    'yield'
  ];

  const BUILT_INS = [
    '__import__',
    'abs',
    'aiter',
    'all',
    'anext',
    'any',
    'ascii',
    'bin',
    'bool',
    'breakpoint',
    'bytearray',
    'bytes',
    'callable',
    'chr',
    'classmethod',
    'compile',
    'complex',
    'delattr',
    'dict',
    'dir',
    'divmod',
    'enumerate',
    'eval',
    'exec',
    'filter',
    'float',
    'format',
    'frozendict',
    'frozenset',
    'getattr',
    'globals',
    'hasattr',
    'hash',
    'help',
    'hex',
    'id',
    'input',
    'int',
    'isinstance',
    'issubclass',
    'iter',
    'len',
    'list',
    'locals',
    'map',
    'max',
    'memoryview',
    'min',
    'next',
    'object',
    'oct',
    'open',
    'ord',
    'pow',
    'print',
    'property',
    'range',
    'repr',
    'reversed',
    'round',
    'sentinel',
    'set',
    'setattr',
    'slice',
    'sorted',
    'staticmethod',
    'str',
    'sum',
    'super',
    'tuple',
    'type',
    'vars',
    'zip'
  ];

  const LITERALS = [
    '__debug__',
    'Ellipsis',
    'False',
    'None',
    'NotImplemented',
    'True'
  ];

  // https://docs.python.org/3/library/typing.html
  // TODO: Could these be supplemented by a CamelCase matcher in certain
  // contexts?
  const TYPES = [
    "Any",
    "Callable",
    "Coroutine",
    "Dict",
    "List",
    "Literal",
    "Generic",
    "Optional",
    "Sequence",
    "Set",
    "Tuple",
    "Type",
    "Union"
  ];

  // `match`, `case` and `lazy` are soft keywords: ordinary names unless they
  // start a statement, as in `if match:` or `raises(Error, match="x")`.
  // https://docs.python.org/3/reference/lexical_analysis.html#soft-keywords
  const MATCH_OR_CASE = /(?:match|case)(?<=^[ \t]*(?:(?:>>>|\.\.\.)[ \t]+)?(?:match|case))/;
  const SOFT_KEYWORD = {
    scope: "keyword",
    match: regex.either(
      // `match x:`, `case [1, *rest]:`. What follows the space is a value, not
      // an operator as in `match = x`, `match += x` or `match in x`.
      regex.concat(
        MATCH_OR_CASE,
        /(?=[ \t]+(?!(?:and|as|else|for|if|in|is|not[ \t]+in|or)(?!\p{XID_Continue}))(?:[\p{XID_Start}_0-9"'([{~]|[*-](?!=)|\.[0-9.]))/u
      ),
      // `match(x):` and `case[x]:`, but not `match(x)` or `case[0] = x`
      regex.concat(MATCH_OR_CASE, /(?=[([{].*[)\]}][ \t]*:)/),
      regex.concat(IDENT_BOUNDARY, /lazy(?=[ \t]+(?:from|import)(?!\p{XID_Continue}))/u)
    )
  };

  const KEYWORDS = {
    $pattern: IDENT_RE,
    keyword: RESERVED_WORDS,
    built_in: BUILT_INS,
    literal: LITERALS,
    type: TYPES
  };

  const PROMPT = {
    variants: [
      {
        match: [/^[ \t]{0,40}/, />>> /],
        scope: { 2: 'meta.prompt' }
      },
      {
        match: /^\.\.\. /,
        scope: 'meta.prompt'
      }
    ]
  };

  // since Python 3.12 (PEP 701) a replacement field may span lines and hold
  // `#` comments, which run to the end of the line (a `}` in them is text)
  const SUBST = {
    scope: 'subst',
    begin: /\{/,
    end: /\}/,
    keywords: KEYWORDS
  };

  // format spec after ':' in a replacement field, may hold nested fields
  const FORMAT_SPEC = {
    begin: /:/,
    end: /(?=\})/,
    contains: []
  };

  // dict or set literal inside an expression, not a replacement field
  const BRACES = {
    begin: /\{/,
    end: /\}/,
    keywords: KEYWORDS,
    contains: []
  };

  // calls, grouping, slices, and subscripts. A ':' inside these is not a
  // format spec (walrus, lambda, slice).
  const PARENS = {
    begin: /\(/,
    end: /\)/,
    keywords: KEYWORDS,
    contains: []
  };
  const BRACKETS = {
    begin: /\[/,
    end: /\]/,
    keywords: KEYWORDS,
    contains: []
  };

  const LITERAL_BRACKET = {
    begin: /\{\{/,
  };

  // a backslash never escapes `{` in f-strings and t-strings: in `rf"\{x}"`
  // (or `f"\{x}"`) the brace still opens a replacement field
  const FSTRING_ESCAPE = {
    begin: /\\[^{]/
  };

  // `\N{NAME}` is a named Unicode escape, not a replacement field
  // (non-raw strings only)
  const NAMED_UNICODE_ESCAPE = {
    begin: /\\N\{[^{}\n]*\}/
  };

  const STRING = {
    className: 'string',
    contains: [ hljs.BACKSLASH_ESCAPE ],
    variants: [
      {
        begin: /([uU]|[bB]|[rR]|[bB][rR]|[rR][bB])?'''/,
        end: /'''/,
        contains: [
          hljs.BACKSLASH_ESCAPE,
          PROMPT
        ],
      },
      {
        begin: /([uU]|[bB]|[rR]|[bB][rR]|[rR][bB])?"""/,
        end: /"""/,
        contains: [
          hljs.BACKSLASH_ESCAPE,
          PROMPT
        ],
      },
      {
        begin: /[fFtT]'''/,
        end: /'''/,
        contains: [
          NAMED_UNICODE_ESCAPE,
          FSTRING_ESCAPE,
          PROMPT,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /[fFtT]"""/,
        end: /"""/,
        contains: [
          NAMED_UNICODE_ESCAPE,
          FSTRING_ESCAPE,
          PROMPT,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /([fFtT][rR]|[rR][fFtT])'''/,
        end: /'''/,
        contains: [
          FSTRING_ESCAPE,
          PROMPT,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /([fFtT][rR]|[rR][fFtT])"""/,
        end: /"""/,
        contains: [
          FSTRING_ESCAPE,
          PROMPT,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /([uU]|[rR])'/,
        end: /'/,
      },
      {
        begin: /([uU]|[rR])"/,
        end: /"/,
      },
      {
        begin: /([bB]|[bB][rR]|[rR][bB])'/,
        end: /'/
      },
      {
        begin: /([bB]|[bB][rR]|[rR][bB])"/,
        end: /"/
      },
      {
        begin: /[fFtT]'/,
        end: /'/,
        contains: [
          NAMED_UNICODE_ESCAPE,
          FSTRING_ESCAPE,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /[fFtT]"/,
        end: /"/,
        contains: [
          NAMED_UNICODE_ESCAPE,
          FSTRING_ESCAPE,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /([fFtT][rR]|[rR][fFtT])'/,
        end: /'/,
        contains: [
          FSTRING_ESCAPE,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      {
        begin: /([fFtT][rR]|[rR][fFtT])"/,
        end: /"/,
        contains: [
          FSTRING_ESCAPE,
          LITERAL_BRACKET,
          SUBST
        ]
      },
      hljs.APOS_STRING_MODE,
      hljs.QUOTE_STRING_MODE
    ]
  };

  // https://docs.python.org/3.9/reference/lexical_analysis.html#numeric-literals
  const digitpart = '[0-9](_?[0-9])*';
  const pointfloat = `(\\b(${digitpart}))?\\.(${digitpart})|\\b(${digitpart})\\.`;
  // Whitespace after a number (or any lexical token) is needed only if its absence
  // would change the tokenization
  // https://docs.python.org/3.9/reference/lexical_analysis.html#whitespace-between-tokens
  // We deviate slightly, requiring a word boundary or a keyword
  // to avoid accidentally recognizing *prefixes* (e.g., `0` in `0x41` or `08` or `0__1`)
  const lookahead = `\\b|${RESERVED_WORDS.join('|')}`;
  const NUMBER = {
    className: 'number',
    variants: [
      // exponentfloat, pointfloat
      // https://docs.python.org/3.9/reference/lexical_analysis.html#floating-point-literals
      // optionally imaginary
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      // Note: no leading \b because floats can start with a decimal point
      // and we don't want to mishandle e.g. `fn(.5)`,
      // no trailing \b for pointfloat because it can end with a decimal point
      // and we don't want to mishandle e.g. `0..hex()`; this should be safe
      // because both MUST contain a decimal point and so cannot be confused with
      // the interior part of an identifier
      {
        match: `(\\b(${digitpart})|(${pointfloat}))[eE][+-]?(${digitpart})[jJ]?(?=${lookahead})`
      },
      {
        match: `(${pointfloat})[jJ]?`
      },

      // decinteger, bininteger, octinteger, hexinteger
      // https://docs.python.org/3.9/reference/lexical_analysis.html#integer-literals
      // optionally "long" in Python 2
      // https://docs.python.org/2.7/reference/lexical_analysis.html#integer-and-long-integer-literals
      // decinteger is optionally imaginary
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        // `0(_?0)*` not `0+(_?0)*`: same language (the first zero pins the
        // match, remaining zeros are absorbed deterministically by the
        // `(_?0)` iterations), but without the quantifier-inside-quantifier
        // shape that backtracked quadratically on long zero runs (#4879).
        match: `\\b([1-9](_?[0-9])*|0(_?0)*)[lLjJ]?(?=${lookahead})`
      },
      {
        match: `\\b0[bB](_?[01])+[lL]?(?=${lookahead})`
      },
      {
        match: `\\b0[oO](_?[0-7])+[lL]?(?=${lookahead})`
      },
      {
        match: `\\b0[xX](_?[0-9a-fA-F])+[lL]?(?=${lookahead})`
      },

      // imagnumber (digitpart-based)
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        match: `\\b(${digitpart})[jJ](?=${lookahead})`
      }
    ]
  };
  const COMMENT_TYPE = {
    className: "comment",
    begin: regex.lookahead(/# type:/),
    end: /$/,
    keywords: KEYWORDS,
    contains: [
      { // prevent keywords from coloring `type`
        begin: /# type:/
      },
      // comment within a datatype comment includes no keywords
      {
        begin: /#/,
        end: /\b\B/,
        endsWithParent: true
      }
    ]
  };
  const PARAMS = {
    className: 'params',
    variants: [
      // Exclude params in functions without params
      {
        className: "",
        begin: /\(\s*\)/,
        skip: true
      },
      {
        begin: /\(/,
        end: /\)/,
        excludeBegin: true,
        excludeEnd: true,
        keywords: KEYWORDS,
        contains: [
          'self',
          PROMPT,
          NUMBER,
          STRING,
          hljs.HASH_COMMENT_MODE
        ]
      }
    ]
  };
  FORMAT_SPEC.contains = [ SUBST, NUMBER ];
  const COMMENT = hljs.HASH_COMMENT_MODE;
  PARENS.contains = [ 'self', BRACKETS, BRACES, STRING, NUMBER, PROMPT, COMMENT ];
  BRACKETS.contains = [ 'self', PARENS, BRACES, STRING, NUMBER, PROMPT, COMMENT ];
  BRACES.contains = [ 'self', PARENS, BRACKETS, STRING, NUMBER, PROMPT, COMMENT ];
  SUBST.contains = [
    FORMAT_SPEC,
    PARENS,
    BRACKETS,
    BRACES,
    STRING,
    NUMBER,
    PROMPT,
    COMMENT
  ];

  return {
    name: 'Python',
    aliases: [
      'py',
      'gyp',
      'ipython'
    ],
    unicodeRegex: true,
    keywords: KEYWORDS,
    illegal: /(<\/|\?)|=>/,
    contains: [
      PROMPT,
      NUMBER,
      {
        // very common convention
        scope: 'variable.language',
        match: regex.concat(IDENT_BOUNDARY, /self(?!\p{XID_Continue})/u),
      },
      {
        // eat "if" and "or" prior to string so that they won't accidentally be
        // labeled as f-strings (`if"..."`) or raw strings (`or"..."`)
        match: regex.concat(IDENT_BOUNDARY, /(?:if|or)(?!\p{XID_Continue})/u),
        scope: "keyword"
      },
      {
        // Only enter import mode for `from` followed by a module and `import`.
        // Leave `yield from` and `raise ... from` in expression mode.
        begin: regex.either(
          regex.concat(IDENT_BOUNDARY, IMPORT_KEYWORD),
          regex.concat(regex.concat(IDENT_BOUNDARY, /from(?!\p{XID_Continue})/u), regex.lookahead(IMPORT_FROM))
        ),
        end: /$/,
        keywords: { $pattern: IDENT_RE, keyword: "from import as" },
        contains: [ hljs.HASH_COMMENT_MODE ]
      },
      {
        match: [
          /\./,
          IDENT_RE,
          /(?=\s*\()/
        ],
        scope: {
          2: "title.function.invoke"
        }
      },
      {
        match: [
          /\./,
          IDENT_RE,
          /(?!\s*[\(\[])/
        ],
        scope: {
          2: "property"
        }
      },
      SOFT_KEYWORD,
      {
        // PEP 695 `type` statement (soft keyword): `type Point[T] = tuple[T, T]`
        // `type(obj)` and other uses keep the built-in scope.
        match: regex.concat(
          regex.concat(IDENT_BOUNDARY, /type/u),
          regex.lookahead(regex.concat(
            /[ \t]+/,
            `(?!(?:${RESERVED_WORDS.join('|')})(?!\\p{XID_Continue}))`,
            IDENT_RE,
            /[ \t]*(?:\[|=(?!=))/
          ))
        ),
        scope: "keyword"
      },
      STRING,
      COMMENT_TYPE,
      hljs.HASH_COMMENT_MODE,
      {
        match: [
          regex.concat(IDENT_BOUNDARY, /def/u), /\s+/,
          IDENT_RE,
        ],
        scope: {
          1: "keyword",
          3: "title.function"
        },
        // `BRACKETS` consumes a PEP 695 type parameter list (`def f[T](x)`)
        // so the parameter list after it is still highlighted.
        contains: [
          BRACKETS,
          PARAMS
        ]
      },
      {
        // PEP 695 generic class: `class Box[T](Base):`
        match: [
          regex.concat(IDENT_BOUNDARY, /class/u), /\s+/,
          IDENT_RE,
          /(?=\[)/
        ],
        scope: {
          1: "keyword",
          3: "title.class"
        },
        contains: [
          BRACKETS,
          {
            match: [
              /\(\s*/, IDENT_RE, /\s*\)/
            ],
            scope: { 2: "title.class.inherited" }
          }
        ]
      },
      {
        variants: [
          {
            match: [
              regex.concat(IDENT_BOUNDARY, /class/u), /\s+/,
              IDENT_RE, /\s*/,
              /\(\s*/, IDENT_RE,/\s*\)/
            ],
          },
          {
            match: [
              regex.concat(IDENT_BOUNDARY, /class/u), /\s+/,
              IDENT_RE
            ],
          }
        ],
        scope: {
          1: "keyword",
          3: "title.class",
          6: "title.class.inherited",
        },
      },
      {
        scope: 'meta.annotation',
        begin: /^[\t ]*@/,
        end: /(?=#)|$/,
        contains: [
          NUMBER,
          PARAMS,
          STRING
        ]
      }
    ]
  };
}
