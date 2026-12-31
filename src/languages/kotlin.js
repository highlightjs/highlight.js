/*
 Language: Kotlin
 Description: Kotlin is an OSS statically typed programming language that targets the JVM, Android, JavaScript and Native.
 Author: Sergey Mashkov <cy6erGn0m@gmail.com>
 Website: https://kotlinlang.org
 Category: common
 */

export default function(hljs) {
  const KEYWORDS = {
    keyword:
      'abstract as val var vararg get set class object open private protected public noinline '
      + 'crossinline dynamic final enum if else do while for when throw try catch finally '
      + 'import package is in fun override companion reified inline lateinit init '
      + 'interface annotation data sealed internal infix operator out by constructor super '
      + 'tailrec where const inner suspend typealias external expect actual',
    built_in:
      'Byte Short Char Int Long Boolean Float Double Void Unit Nothing',
    literal:
      'true false null'
  };
  // `any text` can be used as a name, and is not searched for keywords
  const QUOTED_IDENT_MODE = {
    match: /`[^`\n]+`/
  };
  const KEYWORDS_WITH_LABEL = {
    className: 'keyword',
    begin: /\b(break|continue|return|this)\b/,
    starts: { contains: [
      {
        className: 'symbol',
        begin: /@\w+/
      }
    ] }
  };
  const LABEL = {
    className: 'symbol',
    begin: hljs.UNDERSCORE_IDENT_RE + '@'
  };

  // for string templates
  const SUBST = {
    className: 'subst',
    begin: /\$\{/,
    end: /\}/,
    contains: [ hljs.C_NUMBER_MODE ]
  };
  const VARIABLE = {
    className: 'variable',
    begin: '\\$' + hljs.UNDERSCORE_IDENT_RE
  };
  const STRING = {
    className: 'string',
    variants: [
      {
        begin: '"""',
        end: '"""(?=[^"])',
        contains: [
          VARIABLE,
          SUBST
        ]
      },
      // Can't use built-in modes easily, as we want to use STRING in the meta
      // context as 'meta-string' and there's no syntax to remove explicitly set
      // classNames in built-in modes.
      {
        begin: '\'',
        end: '\'',
        illegal: /\n/,
        contains: [ hljs.BACKSLASH_ESCAPE ]
      },
      {
        begin: '"',
        end: '"',
        illegal: /\n/,
        contains: [
          hljs.BACKSLASH_ESCAPE,
          VARIABLE,
          SUBST
        ]
      }
    ]
  };
  SUBST.contains.push(STRING);

  const ANNOTATION_USE_SITE = {
    scope: 'meta.annotation',
    begin: '@(?:file|property|field|get|set|receiver|param|setparam|delegate)\\s*:(?:\\s*' + hljs.UNDERSCORE_IDENT_RE + ')?'
  };
  const ANNOTATION = {
    scope: 'meta.annotation',
    begin: '@' + hljs.UNDERSCORE_IDENT_RE,
    contains: [
      {
        begin: /\(/,
        end: /\)/,
        contains: [
          hljs.inherit(STRING, { className: 'string' }),
          "self"
        ]
      }
    ]
  };

  const decimalDigits = '[0-9](_*[0-9])*';
  const fractional = `\\.(${decimalDigits})`;
  const KOTLIN_NUMBER_MODE = {
    scope: 'number',
    variants: [
      // DecimalFloatingPointLiteral
      // including ExponentPart
      { match: `(\\b(${decimalDigits})((${fractional})|\\.)?|(${fractional}))` +
        `[eE][+-]?(${decimalDigits})[fF]?\\b` },
      // excluding ExponentPart
      { match: `\\b(${decimalDigits})((${fractional})[fF]?\\b|\\.([fF]\\b)?)` },
      { match: `(${fractional})[fF]?\\b` },
      { match: `\\b(${decimalDigits})[fF]\\b` },

      // DecimalIntegerLiteral
      { match: /\b(0|[1-9](_*[0-9])*)[uU]?L?\b/ },

      // HexIntegerLiteral
      { match: /\b0[xX]([0-9a-fA-F](_*[0-9a-fA-F])*)[uU]?L?\b/ },

      // BinaryIntegerLiteral
      { match: /\b0[bB][01](_*[01])*[uU]?L?\b/ },
    ],
  };
  const KOTLIN_NESTED_COMMENT = hljs.COMMENT(
    '/\\*', '\\*/',
    { contains: [ 'self' ] }
  );
  // the `>` of a function type, `<(A) -> B>`, does not close the list
  const TYPE_END = /(?<!-)>/;
  const KOTLIN_PAREN_TYPE = { variants: [
    {
      className: 'type',
      // a name before a colon is a parameter, `(id: Int) -> Unit`
      begin: '\\b(?!suspend\\b)' + hljs.UNDERSCORE_IDENT_RE + '\\b(?!\\s*:)'
    },
    {
      begin: /\(/,
      end: /\)/,
      contains: [] // defined later
    },
    {
      begin: /</,
      end: TYPE_END,
      contains: [] // defined later
    }
  ] };
  KOTLIN_PAREN_TYPE.variants[1].contains = [ KOTLIN_PAREN_TYPE ];
  KOTLIN_PAREN_TYPE.variants[2].contains = [ KOTLIN_PAREN_TYPE ];
  // the `<T>` inside `<T : Comparable<T>>`
  const NESTED_TYPE_ARGUMENTS = {
    begin: /</,
    end: TYPE_END,
    contains: [ 'self' ]
  };
  // the arguments of a call in a default value, `(x: Int = max(1, 2))`
  const NESTED_PARENS = {
    begin: /\(/,
    end: /\)/,
    keywords: KEYWORDS,
    contains: [
      'self',
      hljs.C_LINE_COMMENT_MODE,
      KOTLIN_NESTED_COMMENT,
      QUOTED_IDENT_MODE,
      STRING,
      KOTLIN_NUMBER_MODE
    ]
  };

  return {
    name: 'Kotlin',
    aliases: [
      'kt',
      'kts',
      'ktm',
      'ktx'
    ],
    keywords: KEYWORDS,
    contains: [
      hljs.COMMENT(
        '/\\*\\*',
        '\\*/',
        {
          contains: [
            KOTLIN_NESTED_COMMENT,
            {
              scope: 'doctag',
              begin: '@[A-Za-z]+'
            }
          ]
        }
      ),
      hljs.C_LINE_COMMENT_MODE,
      KOTLIN_NESTED_COMMENT,
      QUOTED_IDENT_MODE,
      KEYWORDS_WITH_LABEL,
      LABEL,
      ANNOTATION_USE_SITE,
      ANNOTATION,
      {
        // `value` is a keyword only in `value class`, and the title of
        // `fun interface Name` is that of an interface, not a function
        scope: 'keyword',
        match: /\b(value(?=\s+class\b)|fun(?=\s+interface\b))/
      },
      {
        beginKeywords: 'fun',
        end: '[(]|$',
        returnBegin: true,
        excludeEnd: true,
        keywords: KEYWORDS,
        contains: [
          {
            begin: hljs.UNDERSCORE_IDENT_RE + '\\s*\\(',
            returnBegin: true,
            contains: [ hljs.inherit(hljs.UNDERSCORE_TITLE_MODE, { scope: "title.function" }) ]
          },
          hljs.inherit(QUOTED_IDENT_MODE, { scope: 'title.function' }),
          {
            className: 'type',
            begin: /</,
            end: TYPE_END,
            keywords: 'reified',
            contains: [ NESTED_TYPE_ARGUMENTS ]
          },
          {
            className: 'params',
            begin: /\(/,
            end: /\)/,
            endsParent: true,
            keywords: KEYWORDS,
            contains: [
              {
                // not the colon of `?:` or `::`
                begin: /(?<![?:]):(?!:)/,
                end: /[=,\/]/,
                endsWithParent: true,
                keywords: 'suspend',
                contains: [
                  ANNOTATION,
                  KOTLIN_PAREN_TYPE,
                  hljs.C_LINE_COMMENT_MODE,
                  KOTLIN_NESTED_COMMENT
                ],
              },
              hljs.C_LINE_COMMENT_MODE,
              KOTLIN_NESTED_COMMENT,
              ANNOTATION_USE_SITE,
              ANNOTATION,
              QUOTED_IDENT_MODE,
              STRING,
              KOTLIN_NUMBER_MODE,
              NESTED_PARENS
            ]
          },
          KOTLIN_NESTED_COMMENT
        ]
      },
      {
        begin: [
          /class|interface|trait|object/,
          /\s+/,
          hljs.UNDERSCORE_IDENT_RE
        ],
        beginScope: {
          3: "title.class"
        },
        keywords: 'class interface trait object',
        end: /[:\{(]|$/,
        excludeEnd: true,
        illegal: 'extends implements',
        contains: [
          { beginKeywords: 'public protected internal private expect actual constructor' },
          hljs.UNDERSCORE_TITLE_MODE,
          {
            className: 'type',
            begin: /</,
            end: TYPE_END,
            excludeBegin: true,
            excludeEnd: true,
            keywords: 'suspend',
            contains: [ NESTED_TYPE_ARGUMENTS ]
          },
          {
            className: 'type',
            begin: /[,:]\s*/,
            end: /[<\(,){\s]|$/,
            excludeBegin: true,
            returnEnd: true
          },
          ANNOTATION_USE_SITE,
          ANNOTATION
        ]
      },
      STRING,
      hljs.SHEBANG(),
      KOTLIN_NUMBER_MODE
    ]
  };
}
