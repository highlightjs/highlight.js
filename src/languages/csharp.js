/*
Language: C#
Author: Jason Diamond <jason@diamond.name>
Contributor: Nicolas LLOBERA <nllobera@gmail.com>, Pieter Vantorre <pietervantorre@gmail.com>, David Pine <david.pine@microsoft.com>
Website: https://docs.microsoft.com/dotnet/csharp/
Category: common
*/

/** @type LanguageFn */
export default function(hljs) {
  const BUILT_IN_KEYWORDS = [
    'bool',
    'byte',
    'char',
    'decimal',
    'delegate',
    'double',
    'dynamic',
    'enum',
    'float',
    'int',
    'long',
    'nint',
    'nuint',
    'object',
    'sbyte',
    'short',
    'string',
    'ulong',
    'uint',
    'ushort'
  ];
  const FUNCTION_MODIFIERS = [
    'public',
    'private',
    'protected',
    'static',
    'internal',
    'protected',
    'abstract',
    'async',
    'extern',
    'override',
    'unsafe',
    'virtual',
    'new',
    'sealed',
    'partial',
    'ref',
    'readonly'
  ];
  const LITERAL_KEYWORDS = [
    'default',
    'false',
    'null',
    'true'
  ];
  const NORMAL_KEYWORDS = [
    'abstract',
    'as',
    'base',
    'break',
    'case',
    'catch',
    'class',
    'const',
    'continue',
    'do',
    'else',
    'event',
    'explicit',
    'extern',
    'finally',
    'fixed',
    'for',
    'foreach',
    'goto',
    'if',
    'implicit',
    'in',
    'interface',
    'internal',
    'is',
    'lock',
    'namespace',
    'new',
    'operator',
    'out',
    'override',
    'params',
    'private',
    'protected',
    'public',
    'readonly',
    'record',
    'ref',
    'return',
    'scoped',
    'sealed',
    'sizeof',
    'stackalloc',
    'static',
    'struct',
    'switch',
    'this',
    'throw',
    'try',
    'typeof',
    'unchecked',
    'unsafe',
    'using',
    'virtual',
    'void',
    'volatile',
    'while'
  ];
  const CONTEXTUAL_KEYWORDS = [
    'add',
    'alias',
    'and',
    'ascending',
    'args',
    'async',
    'await',
    'by',
    'descending',
    'dynamic',
    'equals',
    'file',
    'from',
    'get',
    'global',
    'group',
    'init',
    'into',
    'join',
    'let',
    'nameof',
    'not',
    'notnull',
    'on',
    'or',
    'orderby',
    'partial',
    'record',
    'remove',
    'required',
    'scoped',
    'select',
    'set',
    'unmanaged',
    'value|0',
    'var',
    'when',
    'where',
    'with',
    'yield'
  ];

  const KEYWORDS = {
    keyword: NORMAL_KEYWORDS.concat(CONTEXTUAL_KEYWORDS),
    built_in: BUILT_IN_KEYWORDS,
    literal: LITERAL_KEYWORDS
  };
  const TITLE_MODE = hljs.inherit(hljs.TITLE_MODE, { begin: '[a-zA-Z](\\.?\\w)*' });
  // https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/integral-numeric-types
  // https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/floating-point-numeric-types
  // `_` separators sit between digits, and may also follow the `0x`/`0b` prefix
  const DIGITS = '\\d(_*\\d)*';
  const INTEGER_SUFFIX = '([uU][lL]?|[lL][uU]?)?';
  const REAL_SUFFIX = '([fFdDmM]|[uU][lL]?|[lL][uU]?)?';
  const NUMBERS = {
    className: 'number',
    variants: [
      { begin: '\\b0[bB]_*[01](_*[01])*' + INTEGER_SUFFIX },
      { begin: '(-?)\\b0[xX]_*[a-fA-F0-9](_*[a-fA-F0-9])*' + INTEGER_SUFFIX },
      { begin: '(-?)(\\b' + DIGITS + '(\\.(' + DIGITS + ')?)?|\\.' + DIGITS + ')([eE][-+]?' + DIGITS + ')?' + REAL_SUFFIX }
    ],
  };
  const RAW_STRING = {
    scope: 'string',
    begin: /"""("*)(?!")(?:(?!"""\1(?!"))[^])*?"""\1(?!")/
  };
  const VERBATIM_STRING = {
    className: 'string',
    begin: '@"',
    end: '"',
    contains: [ { begin: '""' } ]
  };
  const VERBATIM_STRING_NO_LF = hljs.inherit(VERBATIM_STRING, { illegal: /\n/ });
  const SUBST = {
    className: 'subst',
    begin: /\{/,
    end: /\}/,
    keywords: KEYWORDS
  };
  const SUBST_NO_LF = hljs.inherit(SUBST, { illegal: /\n/ });
  const INTERPOLATED_STRING = {
    className: 'string',
    begin: /\$"/,
    end: '"',
    illegal: /\n/,
    contains: [
      { begin: /\{\{/ },
      { begin: /\}\}/ },
      hljs.BACKSLASH_ESCAPE,
      SUBST_NO_LF
    ]
  };
  const INTERPOLATED_VERBATIM_STRING = {
    className: 'string',
    begin: /\$@"/,
    end: '"',
    contains: [
      { begin: /\{\{/ },
      { begin: /\}\}/ },
      { begin: '""' },
      SUBST
    ]
  };
  const INTERPOLATED_VERBATIM_STRING_NO_LF = hljs.inherit(INTERPOLATED_VERBATIM_STRING, {
    illegal: /\n/,
    contains: [
      { begin: /\{\{/ },
      { begin: /\}\}/ },
      { begin: '""' },
      SUBST_NO_LF
    ]
  });
  SUBST.contains = [
    INTERPOLATED_VERBATIM_STRING,
    INTERPOLATED_STRING,
    VERBATIM_STRING,
    hljs.APOS_STRING_MODE,
    hljs.QUOTE_STRING_MODE,
    NUMBERS,
    hljs.C_BLOCK_COMMENT_MODE
  ];
  SUBST_NO_LF.contains = [
    INTERPOLATED_VERBATIM_STRING_NO_LF,
    INTERPOLATED_STRING,
    VERBATIM_STRING_NO_LF,
    hljs.APOS_STRING_MODE,
    hljs.QUOTE_STRING_MODE,
    NUMBERS,
    hljs.inherit(hljs.C_BLOCK_COMMENT_MODE, { illegal: /\n/ })
  ];
  const STRING = { variants: [
    RAW_STRING,
    INTERPOLATED_VERBATIM_STRING,
    INTERPOLATED_STRING,
    VERBATIM_STRING,
    hljs.APOS_STRING_MODE,
    hljs.QUOTE_STRING_MODE
  ] };

  const PARAMETER_CONTENTS = [
    STRING,
    NUMBERS,
    hljs.C_LINE_COMMENT_MODE,
    hljs.C_BLOCK_COMMENT_MODE
  ];
  const GENERIC_MODIFIER = {
    begin: "<",
    end: ">",
    contains: [
      { beginKeywords: "in out" },
      TITLE_MODE
    ]
  };
  // A type as it can appear before a method name: `T`, `T[]`, `List<T>`,
  // `Task<IEnumerable<T>>`, `(int, string)`, `ValueTask<(int Id, string Name)>`.
  // Type arguments and tuples nest at most `depth` levels. The bound is a
  // fixed number of levels written out in the pattern, not a loop, so every
  // `<` or `(` is followed by a pattern of known size and an unclosed or deeply
  // nested run (`a<a<a<a<a<`) fails after a constant number of steps.
  // The alternatives never overlap (a name starts with a letter or `_`, a
  // tuple with `(`) and a `,` and the closing `>` or `)` are required around
  // each item, so there is no nested quantifier over text that can be split
  // two ways. The pattern grows about 4x per level, so keep `depth` small.
  function typeRe(depth) {
    const ARRAY = '(?:\\[\\])?';
    if (depth === 0) return hljs.IDENT_RE + ARRAY;
    return '(?:' + hljs.IDENT_RE + '(?:' + typeArgsRe(depth) + ')?|' + tupleRe(depth) + ')' + ARRAY;
  }
  function typeArgsRe(depth) {
    const item = typeRe(depth - 1);
    return '<\\s*' + item + '(?:\\s*,\\s*' + item + ')*\\s*>';
  }
  // `(int, string)` or `(int Id, string Name)`: two or more items, each with
  // an optional name
  function tupleRe(depth) {
    const item = typeRe(depth - 1) + '(?:\\s+' + hljs.IDENT_RE + ')?';
    return '\\(\\s*' + item + '(?:\\s*,\\s*' + item + ')+\\s*\\)';
  }
  // `Task<ActionResult<IEnumerable<Product>>>` is three levels
  const TYPE_DEPTH = 3;
  const TYPE_RE = typeRe(TYPE_DEPTH);
  // Explicit interface names can include both namespace and generic qualifiers.
  const INTERFACE_QUALIFIER = '(?:' + hljs.IDENT_RE
    + '(?:\\s*' + typeArgsRe(TYPE_DEPTH) + ')?\\s*\\.\\s*)';
  const METHOD_NAME = hljs.IDENT_RE + '\\s*(<[^<>=]+>\\s*)?\\(';
  const EXPLICIT_METHOD = hljs.regex.concat(
    /(?=[a-zA-Z_(])/,
    /(?<=^[ \t]*|[{};][ \t]*)/,
    '(?:' + hljs.regex.either(...new Set(FUNCTION_MODIFIERS)) + '\\s+){0,9}',
    // At the start of a continued query or statement these words are not types.
    /(?!\b(?:in|from|where|select|join|let|orderby|group|into|on|equals|by|return|yield|throw|await|new|else|case|ref)\b)/,
    TYPE_RE,
    /\s+/,
    INTERFACE_QUALIFIER + '+',
    METHOD_NAME
  );
  // The parentheses of a tuple in the return type, so that they are not taken
  // for the parameter list. A tuple type is followed by `>`, `,`, `)` or `[`
  // (nested in a type) or by the method name, which the parameter list never is.
  // Once the lookahead has confirmed the outer tuple, the tuples nested in it
  // only need balanced parentheses. A nested tuple with a field name is not
  // followed by `,`, `)` or a method name: `((int, string) First, (int, int) Second)`.
  const TUPLE_PARENS = {
    begin: /\(/,
    end: /\)/,
    keywords: KEYWORDS,
    contains: [ 'self' ]
  };
  const TUPLE_TYPE = {
    begin: '(?=' + tupleRe(TYPE_DEPTH) + '\\s*(?:[>,)\\[]|' + INTERFACE_QUALIFIER + '*' + hljs.IDENT_RE + '\\s*[<(]))\\(',
    end: /\)/,
    keywords: KEYWORDS,
    contains: [ TUPLE_PARENS ]
  };
  const AT_IDENTIFIER = {
    // prevents expressions like `@class` from incorrect flagging
    // `class` as a keyword
    begin: "@" + hljs.IDENT_RE,
  };

  return {
    name: 'C#',
    aliases: [
      'cs',
      'c#'
    ],
    keywords: KEYWORDS,
    illegal: /::/,
    contains: [
      hljs.COMMENT(
        '///',
        '$',
        {
          returnBegin: true,
          contains: [
            {
              className: 'doctag',
              variants: [
                {
                  begin: '///',
                },
                { begin: '<!--|-->' },
                {
                  begin: '</?',
                  end: '>'
                }
              ]
            }
          ]
        }
      ),
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      {
        scope: 'meta.preprocessor',
        begin: '#',
        end: '$',
        keywords: { keyword: 'if else elif endif define undef warning error line region endregion pragma checksum' }
      },
      STRING,
      NUMBERS,
      {
        beginKeywords: 'class interface',
        end: /[{;=]/,
        illegal: /[^\s:,]/,
        contains: [
          { beginKeywords: "where class" },
          TITLE_MODE,
          GENERIC_MODIFIER,
          hljs.C_LINE_COMMENT_MODE,
          hljs.C_BLOCK_COMMENT_MODE
        ]
      },
      {
        beginKeywords: 'namespace',
        end: /[{;=]/,
        illegal: /[^\s:]/,
        contains: [
          TITLE_MODE,
          hljs.C_LINE_COMMENT_MODE,
          hljs.C_BLOCK_COMMENT_MODE
        ]
      },
      {
        beginKeywords: 'record',
        end: /[{;=]/,
        illegal: /[^\s:]/,
        contains: [
          TITLE_MODE,
          GENERIC_MODIFIER,
          hljs.C_LINE_COMMENT_MODE,
          hljs.C_BLOCK_COMMENT_MODE
        ]
      },
      {
        // [Attributes("")]
        scope: 'meta.annotation',
        begin: /^[^\S\r\n\u2028\u2029]*\[(?=\w)/,
        excludeBegin: true,
        end: /\]/,
        excludeEnd: true,
        contains: [
          {
            className: 'string',
            begin: /"/,
            end: /"/
          }
        ]
      },
      {
        // Expression keywords prevent 'keyword Name(...)' from being
        // recognized as a function definition
        beginKeywords: 'new return throw await else var case',
      },
      {
        scope: 'function',
        // a method's own type parameters never nest, so `<[^<>=]+>` stops at the
        // first '>': in `Task<int> Run<T>(` the name is `Run`, not `Task`.
        // Up to 10 words (modifiers and the return type) in front of the name,
        // so a long run of words is not rescanned from every position of it.
        // The match starts at a word or at the `(` of a tuple return type.
        begin: hljs.regex.either(
          '(?:\\b(?:' + hljs.IDENT_RE + '\\s+){0,9}|(?=\\())' + TYPE_RE + '\\s+' + METHOD_NAME,
          EXPLICIT_METHOD
        ),
        returnBegin: true,
        end: /\s*[{;=]/,
        excludeEnd: true,
        keywords: KEYWORDS,
        contains: [
          // prevents these from being highlighted `title`
          {
            beginKeywords: FUNCTION_MODIFIERS.join(" "),
          },
          {
            begin: METHOD_NAME,
            returnBegin: true,
            contains: [
              hljs.TITLE_MODE,
              GENERIC_MODIFIER
            ],
          },
          { match: /\(\)/ },
          TUPLE_TYPE,
          {
            scope: 'params',
            begin: /\(/,
            end: /\)/,
            excludeBegin: true,
            excludeEnd: true,
            keywords: KEYWORDS,
            contains: [
              {
                begin: /\(/,
                end: /\)/,
                keywords: KEYWORDS,
                contains: [ 'self', ...PARAMETER_CONTENTS ]
              },
              ...PARAMETER_CONTENTS
            ]
          },
          hljs.C_LINE_COMMENT_MODE,
          hljs.C_BLOCK_COMMENT_MODE
        ]
      },
      AT_IDENTIFIER
    ]
  };
}
