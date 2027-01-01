/*
Language: C
Category: common, system
Website: https://en.wikipedia.org/wiki/C_(programming_language)
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  // added for historic reasons because `hljs.C_LINE_COMMENT_MODE` does
  // not include such support nor can we be sure all the grammars depending
  // on it would desire this behavior
  const C_LINE_COMMENT_MODE = hljs.COMMENT('//', '$', { contains: [ { begin: /\\\n/ } ] });
  const DECLTYPE_AUTO_RE = 'decltype\\(auto\\)';
  const NAMESPACE_RE = '[a-zA-Z_]\\w*::';
  const TEMPLATE_ARGUMENT_RE = '<[^<>]+>';
  const FUNCTION_TYPE_RE = '('
    + DECLTYPE_AUTO_RE + '|'
    + regex.optional(NAMESPACE_RE)
    + '[a-zA-Z_]\\w*' + regex.optional(TEMPLATE_ARGUMENT_RE)
  + ')';


  // C11 <stdatomic.h> atomic type names. This is an explicit whitelist so that
  // C11 atomic *functions* (atomic_init, atomic_store, atomic_load,
  // atomic_fetch_add, ...) are not mistakenly highlighted as types. See #3837.
  const ATOMIC_TYPES = regex.concat(/\batomic_/, regex.either(
    'bool',
    'char',
    'schar',
    'uchar',
    'short',
    'ushort',
    'int',
    'uint',
    'long',
    'ulong',
    'llong',
    'ullong',
    'char16_t',
    'char32_t',
    'wchar_t',
    'int_least8_t',
    'uint_least8_t',
    'int_least16_t',
    'uint_least16_t',
    'int_least32_t',
    'uint_least32_t',
    'int_least64_t',
    'uint_least64_t',
    'int_fast8_t',
    'uint_fast8_t',
    'int_fast16_t',
    'uint_fast16_t',
    'int_fast32_t',
    'uint_fast32_t',
    'int_fast64_t',
    'uint_fast64_t',
    'intptr_t',
    'uintptr_t',
    'size_t',
    'ptrdiff_t',
    'intmax_t',
    'uintmax_t'
  ), /\b/);
  const TYPES = {
    className: 'type',
    variants: [
      { begin: '\\b[a-z\\d_]*_t\\b' },
      { match: ATOMIC_TYPES }
    ]

  };

  // https://en.cppreference.com/w/cpp/language/escape
  // \\ \x \xFF \u2837 \u00323747 \374
  const CHARACTER_ESCAPES = '\\\\(x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4,8}|[0-7]{3}|\\S)';
  const STRINGS = {
    className: 'string',
    variants: [
      {
        begin: '(u8?|U|L)?"',
        end: '"',
        illegal: '\\n',
        contains: [ hljs.BACKSLASH_ESCAPE ]
      },
      {
        begin: '(u8?|U|L)?\'(' + CHARACTER_ESCAPES + "|.)",
        end: '\'',
        illegal: '.'
      },
      // https://en.cppreference.com/w/cpp/language/string_literal
      // a d-char-sequence never contains parentheses, backslashes or whitespace;
      // quotes are excluded as well so the closing delimiter cannot swallow the
      // quote that actually terminates the literal
      hljs.END_SAME_AS_BEGIN({
        begin: /(?:u8?|U|L)?R"([^()\\\s"]{0,16})\(/,
        end: /\)([^()\\\s"]{0,16})"/
      })
    ]
  };

  const PP_SPLICE = /(?:\\\n)?/;
  const PP_RADIX_PREFIX = (radix) => regex.concat(/0/, PP_SPLICE, radix, PP_SPLICE);
  const PP_WB_SUFFIX = /(?:w(?:\\\n)?b|W(?:\\\n)?B)/;
  const PP_LL_SUFFIX = /(?:l(?:\\\n)?l|L(?:\\\n)?L|[lL])/;
  const PP_INT_SUFFIX = regex.either(
    regex.concat(regex.either(PP_WB_SUFFIX, PP_LL_SUFFIX), regex.optional(regex.concat(PP_SPLICE, /[uU]/))),
    regex.concat(/[uU]/, regex.optional(regex.concat(PP_SPLICE, regex.either(PP_WB_SUFFIX, PP_LL_SUFFIX))))
  );
  const PP_WB_ONLY_SUFFIX = regex.either(
    regex.concat(PP_WB_SUFFIX, regex.optional(regex.concat(PP_SPLICE, /[uU]/))),
    regex.concat(/[uU]/, PP_SPLICE, PP_WB_SUFFIX)
  );
  const PP_DIGIT_SEQUENCE = (digit) => regex.concat(
    digit,
    regex.anyNumberOfTimes(regex.concat(/(?:\\\n)?(?:'(?:\\\n)?)?/, digit))
  );
  const PP_HEX_LOOKAHEAD = /(?![0-9a-fA-F'.pP]|\\\n[0-9a-fA-F'.pP])/;
  const PP_PREFIXED_INT_BODY = regex.either(
    regex.concat(
      PP_RADIX_PREFIX(/[xX]/),
      PP_DIGIT_SEQUENCE(/[0-9a-fA-F]/),
      regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX)),
      PP_HEX_LOOKAHEAD
    ),
    regex.concat(
      PP_RADIX_PREFIX(/[bB]/),
      PP_DIGIT_SEQUENCE(/[01]/),
      regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX))
    ),
    regex.concat(
      PP_RADIX_PREFIX(/[oO]/),
      PP_DIGIT_SEQUENCE(/[0-7]/),
      regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX))
    ),
    // Decimal and octal share the digit matcher: this is not validation.
    regex.concat(
      PP_DIGIT_SEQUENCE(/[0-9]/),
      regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX))
    )
  );

  const NUMBERS = {
    scope: 'number',
    variants: [
      {
        match: regex.concat(
          /-?\b/,
          PP_RADIX_PREFIX(/[bB]/),
          // A line splice on either side of a separator must not start a character literal.
          PP_DIGIT_SEQUENCE(/[01]/),
          regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX))
        )
      },
      {
        match: regex.concat(
          /-?\b/,
          PP_RADIX_PREFIX(/[oO]/),
          PP_DIGIT_SEQUENCE(/[0-7]/),
          regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX))
        )
      },
      {
        match: regex.concat(
          /-?\b/,
          PP_RADIX_PREFIX(/[xX]/),
          PP_DIGIT_SEQUENCE(/[0-9a-fA-F]/),
          regex.optional(regex.concat(PP_SPLICE, PP_INT_SUFFIX)),
          PP_HEX_LOOKAHEAD
        )
      },
      {
        match: regex.concat(
          /-?\b/,
          PP_DIGIT_SEQUENCE(/[0-9]/),
          PP_SPLICE,
          PP_WB_ONLY_SUFFIX
        )
      },
      { match: /(-?)\b([\d']+(\.[\d']*)?|\.[\d']+)((ll|LL|l|L)(u|U)?|(u|U)(ll|LL|l|L)?|f|F|b|B)/ },  
      { match: /(-?)\b(0[xX][a-fA-F0-9]+(?:'[a-fA-F0-9]+)*(?:\.[a-fA-F0-9]*(?:'[a-fA-F0-9]*)*)?(?:[pP][-+]?[0-9]+)?((ll|LL|l|L)(u|U)?|(u|U)(ll|LL|l|L)?|f|F)?)/ },  
      { match: /(-?)\b\d+(?:'\d+)*(?:\.\d*(?:'\d*)*)?(?:[eE][-+]?\d+)?/ }  
  ],
  };  

  const CONTINUED_PREPROCESSOR_NUMBER = {
    scope: 'number',
    begin: regex.concat(
      /[+-]?\b(?=[0-9a-fA-FxXoObB']*\\\n)/,
      PP_PREFIXED_INT_BODY
    )
  };

  // Keep numbers in the surrounding directive scope and consume digit
  // separators before STRINGS can interpret them as character quotes.
  const UNHIGHLIGHTED_PREPROCESSOR_NUMBER = {
    begin: regex.concat(
      /[+-]?\b/,
      PP_PREFIXED_INT_BODY
    )
  };

  const PREPROCESSOR_CONTAINS = [
    {
      begin: /\\\n/,
    },
    hljs.inherit(STRINGS, { className: 'string' }),
    C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE
  ];
  
  // Horizontal whitespace within a directive line — `[ \t]` is the whole set:
  // line endings are normalized before highlighting (#3298) and `\f`/`\v` are
  // not welcome in grammar regexes (#4686; the generic `#\s*` rule still
  // catches directives written with them).
  const PP_WS = /[ \t]*/;

  // Angle-bracket resource (e.g. `#include <header.h>`, `#embed <data.bin>`):
  // at least one char, never contains `>`, never spans a line.
  const PP_ANGLE_RESOURCE = /<[^>\n]+>/;

  // Scoping the angle-bracket header rule to `#include` keeps
  // the greedy `<...>` match from eating a `>` that belongs to the body of
  // another directive (e.g. `#define what do { cout << ">"; } while (0)`),
  // which would otherwise leave an unbalanced `"` and break highlighting for
  // the rest of the file. See issue #3505.
  const PREPROCESSOR_INCLUDE = {
    scope: 'meta.preprocessor',
    begin: /#\s*include\b/,
    end: /$/,
    keywords: { keyword: 'include' },
    contains: [
      {
        // the `\` at the end of a line signaling continuation
        begin: /\\\n/,
      },
      STRINGS,
      {
        scope: 'string',
        begin: PP_ANGLE_RESOURCE
      },
      C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE
    ]
  };

  const PREPROCESSOR = {
    scope: 'meta.preprocessor',
    end: /$/,
    keywords: { keyword:
        'if else elif endif define undef warning error line '
        + 'pragma _Pragma ifdef ifndef elifdef elifndef include' },
    variants: [
      {
        begin: /#\s*define\b/,
        contains: [
          CONTINUED_PREPROCESSOR_NUMBER,
          NUMBERS,
          ...PREPROCESSOR_CONTAINS
        ]
      },
      {
        begin: /#\s*[a-z]+\b/,
        contains: [
          UNHIGHLIGHTED_PREPROCESSOR_NUMBER,
          ...PREPROCESSOR_CONTAINS
        ]
      }
    ]
  };

  // Scope only the directive token and its immediate resource. An
  // `#embed` parameter can contain comparisons such as `limit(1 < 2)`, so
  // the angle-bracket resource is anchored to the keyword in the begin
  // match instead of matched anywhere on the line by PREPROCESSOR_CONTAINS.
  const PREPROCESSOR_EMBED = {
    scope: 'meta',
    end: /$/,
    contains: [
      UNHIGHLIGHTED_PREPROCESSOR_NUMBER,
      ...PREPROCESSOR_CONTAINS
    ],
    variants: [
      {
        begin: [/#[ \t]*/, /embed\b/, PP_WS, PP_ANGLE_RESOURCE],
        beginScope: { 2: 'keyword', 4: 'string' }
      },
      {
        begin: [/#[ \t]*/, /embed\b/],
        beginScope: { 2: 'keyword' }
      }
    ]
  };

  const PREPROCESSORS = [
    PREPROCESSOR_INCLUDE,
    PREPROCESSOR_EMBED,
    PREPROCESSOR
  ];

  const TITLE_MODE = {
    className: 'title',
    begin: regex.optional(NAMESPACE_RE) + hljs.IDENT_RE,
  };

  // Same leading `\b` as cpp.js. IDENT_RE cannot start with `_`, so without
  // it `__attribute__(` is read as a function named `attribute__`.
  const FUNCTION_TITLE = '\\b' + regex.optional(NAMESPACE_RE) + hljs.IDENT_RE + '\\s*\\(';
  // Bounded on purpose: an unbounded quantifier here consumes an arbitrarily
  // long run of words, and when no function title follows it the engine retries
  // the title at every token boundary of that run - quadratic in the size of
  // the document.  See #4362.
  const MAX_FUNCTION_TYPE_TOKENS = 12;

  const C_KEYWORDS = [
    "asm",
    "auto",
    "break",
    "case",
    "continue",
    "default",
    "do",
    "else",
    "enum",
    "extern",
    "for",
    "fortran",
    "goto",
    "if",
    "inline",
    "register",
    "restrict",
    "return",
    "sizeof",
    "typeof",
    "typeof_unqual",
    "struct",
    "switch",
    "typedef",
    "union",
    "volatile",
    "while",
    "_Alignas",
    "_Alignof",
    "_Atomic",
    "_Countof",
    "_Defer",
    "_Generic",
    "_Noreturn",
    "_Static_assert",
    "_Thread_local",
    // aliases
    "alignas",
    "alignof",
    "countof",
    "defer",
    "noreturn",
    "static_assert",
    "thread_local",
    // not a C keyword but is, for all intents and purposes, treated exactly like one.
    "_Pragma"
  ];

  const C_TYPES = [
    "float",
    "double",
    "signed",
    "unsigned",
    "int",
    "short",
    "long",
    "char",
    "void",
    "_Bool",
    "_BitInt",
    "_Complex",
    "_Imaginary",
    "_Decimal32",
    "_Decimal64",
    "_Decimal96",
    "_Decimal128",
    "_Decimal64x",
    "_Decimal128x",
    "_Float16",
    "_Float32",
    "_Float64",
    "_Float128",
    "_Float32x",
    "_Float64x",
    "_Float128x",
    // Target-dependent compiler extensions.
    "__bf16",
    "__float128",
    "__ibm128",
    "__int128",
    // modifiers
    "const",
    "static",
    "constexpr",
    // aliases
    "complex",
    "bool",
    "imaginary"
  ];

  const C_LITERALS = [
    "true",
    "false",
    "NULL",
    "nullptr"
  ];

  // C library names only. C++ std types belong in cpp.js (#4103).
  const C_BUILT_INS = [
    "stdin",
    "stdout",
    "stderr",
    "abort",
    "abs",
    "acos",
    "asin",
    "atan2",
    "atan",
    "calloc",
    "ceil",
    "cosh",
    "cos",
    "exit",
    "exp",
    "fabs",
    "floor",
    "fmod",
    "fprintf",
    "fputs",
    "free",
    "frexp",
    "fscanf",
    "isalnum",
    "isalpha",
    "iscntrl",
    "isdigit",
    "isgraph",
    "islower",
    "isprint",
    "ispunct",
    "isspace",
    "isupper",
    "isxdigit",
    "tolower",
    "toupper",
    "labs",
    "ldexp",
    "log10",
    "log",
    "malloc",
    "realloc",
    "memchr",
    "memcmp",
    "memcpy",
    "memset",
    "modf",
    "pow",
    "printf",
    "putchar",
    "puts",
    "scanf",
    "sinh",
    "sin",
    "snprintf",
    "sprintf",
    "sqrt",
    "sscanf",
    "strcat",
    "strchr",
    "strcmp",
    "strcpy",
    "strcspn",
    "strlen",
    "strncat",
    "strncmp",
    "strncpy",
    "strpbrk",
    "strrchr",
    "strspn",
    "strstr",
    "tanh",
    "tan",
    "vfprintf",
    "vprintf",
    "vsprintf"
  ];

  // Compiler extensions, not standard keywords. An explicit list, not a `__*`
  // wildcard: a name that contains `__` is a reserved identifier, and standard
  // libraries use those as ordinary names (`__first`, `__n`, `__copy`). Matching
  // all of them would highlight implementation code as syntax. See #2173.
  //
  // Drawn from spellings that show up in real user and system-header code, not
  // from a full compiler keyword index:
  // - GCC/Clang forms also highlighted by Vim's opt-in `c_gnu` set
  //   (`__attribute__`, `__typeof__`, `__restrict__`, …)
  // - the common Microsoft C extensions (calling conventions, `__declspec`,
  //   `__intN`), from the MSVC keyword list:
  //   https://learn.microsoft.com/en-us/cpp/c-language/c-keywords
  // Single-underscore aliases (`_stdcall`) and `__declspec` arguments
  // (`dllexport`) are omitted; those collide with ordinary identifiers.
  // `__builtin_*` is omitted on purpose. C++-only names (`__super`,
  // `__thiscall`, `__uuidof`) live in cpp.js.
  const C_COMPILER_EXTENSIONS = [
    "__alignof__",
    "__asm__",
    "__assume",
    "__attribute__",
    "__cdecl",
    "__const__",
    "__declspec",
    "__except",
    "__extension__",
    "__fastcall",
    "__finally",
    "__forceinline",
    "__inline",
    "__inline__",
    "__int16",
    "__int32",
    "__int64",
    "__int8",
    "__leave",
    "__pragma",
    "__restrict",
    "__restrict__",
    "__stdcall",
    "__try",
    "__typeof__",
    "__vectorcall",
    "__volatile__"
  ];

  const KEYWORDS = {
    keyword: C_KEYWORDS,
    type: C_TYPES,
    literal: C_LITERALS,
    // TODO: apply hinting work similar to what was done in cpp.js
    built_in: C_BUILT_INS.concat(C_COMPILER_EXTENSIONS)
  };

  const EXPRESSION_CONTAINS = [
    ...PREPROCESSORS,
    TYPES,
    C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE,
    NUMBERS,
    STRINGS
  ];

  const EXPRESSION_CONTEXT = {
    // This mode covers expression context where we can't expect a function
    // definition and shouldn't highlight anything that looks like one:
    // `return some()`, `else if()`, `(x*sum(1, 2))`
    variants: [
      {
        begin: /=/,
        end: /;/
      },
      {
        begin: /\(/,
        end: /\)/
      },
      {
        beginKeywords: 'new throw return else _Defer defer',
        end: /;/
      }
    ],
    keywords: KEYWORDS,
    contains: EXPRESSION_CONTAINS.concat([
      {
        begin: /\(/,
        end: /\)/,
        keywords: KEYWORDS,
        contains: EXPRESSION_CONTAINS.concat([ 'self' ]),
      }
    ]),
  };

  const FUNCTION_DECLARATION = {
    // The leading `\b` anchors this begin at a word boundary. Without it the
    // engine retries the type/title match at every character of a long bare
    // identifier run (which has no function title after it), re-scanning the
    // remainder each time - quadratic in the size of the document. See #4362.
    begin: '\\b(' + FUNCTION_TYPE_RE + '[\\*&\\s]+){1,' + MAX_FUNCTION_TYPE_TOKENS + '}' + FUNCTION_TITLE,
    returnBegin: true,
    end: /[{;=]/,
    excludeEnd: true,
    keywords: KEYWORDS,
    illegal: /[^\w\s\*&:<>.]/,
    contains: [
      { // to prevent it from being confused as the function title
        begin: DECLTYPE_AUTO_RE,
        keywords: KEYWORDS,
      },
      {
        begin: FUNCTION_TITLE,
        returnBegin: true,
        contains: [ hljs.inherit(TITLE_MODE, { className: "title.function" }) ],
      },
      // allow for multiple declarations, e.g.:
      // extern void f(int), g(char);
      {
        match: /,/
      },
      {
        className: 'params',
        begin: /\(/,
        end: /\)/,
        keywords: KEYWORDS,
        contains: [
          C_LINE_COMMENT_MODE,
          hljs.C_BLOCK_COMMENT_MODE,
          STRINGS,
          NUMBERS,
          TYPES,
          // Count matching parentheses.
          {
            begin: /\(/,
            end: /\)/,
            keywords: KEYWORDS,
            contains: [
              'self',
              C_LINE_COMMENT_MODE,
              hljs.C_BLOCK_COMMENT_MODE,
              STRINGS,
              NUMBERS,
              TYPES
            ]
          }
        ]
      },
      TYPES,
      C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      ...PREPROCESSORS
    ]
  };

  return {
    name: "C",
    aliases: [ 'h' ],
    keywords: KEYWORDS,
    illegal: '</',
    contains: [].concat(
      EXPRESSION_CONTEXT,
      FUNCTION_DECLARATION,
      EXPRESSION_CONTAINS,
      [
        ...PREPROCESSORS,
        {
          begin: '\\b' + hljs.IDENT_RE + '::',
          keywords: KEYWORDS
        },
        {
          beginKeywords: 'enum class struct union',
          end: /[{;:<>=]/,
          contains: [
            { beginKeywords: "final class struct" },
            hljs.inherit(hljs.TITLE_MODE, { scope: "title.class" })
          ]
        }
      ]),
    exports: {
      preprocessor: PREPROCESSOR,
      strings: STRINGS,
      keywords: KEYWORDS
    }
  };
}
