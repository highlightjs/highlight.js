/*
Language: Scala
Category: functional
Author: Jan Berkel <jan.berkel@gmail.com>
Contributors: Erik Osheim <d_m@plastic-idolatry.com>
Website: https://www.scala-lang.org
*/

export default function(hljs) {
  const regex = hljs.regex;
  const ANNOTATION = {
    scope: 'meta.annotation',
    begin: '@[A-Za-z]+'
  };

  // used in strings for escaping/interpolation/substitution
  const SUBST = {
    className: 'subst',
    variants: [
      { begin: '\\$[A-Za-z0-9_]+' },
      {
        begin: /\$\{/,
        end: /\}/
      }
    ]
  };
  const ESCAPED_DOLLAR = { match: /\$\$/ };

  const STRING = {
    scope: 'string',
    variants: [
      {
        begin: '"""',
        end: /"""(?!")/
      },
      {
        begin: '"',
        end: '"',
        illegal: '\\n',
        contains: [ hljs.BACKSLASH_ESCAPE ]
      },
      {
        begin: '[a-z]+"""',
        end: /"""(?!")/,
        contains: [ ESCAPED_DOLLAR, SUBST ]
      },
      {
        begin: '[a-z]+"',
        end: '"',
        illegal: '\\n',
        contains: [
          hljs.BACKSLASH_ESCAPE,
          ESCAPED_DOLLAR,
          SUBST
        ]
      }
    ]
  };

  // unlike quoted code (`'{ ... }`, `'x`), a character has a closing quote
  const CHARACTER = {
    scope: 'string',
    match: /'(?:\\u+[0-9a-fA-F]{4}|\\.|[^\\'\n])'/
  };

  const TYPE = {
    className: 'type',
    begin: '\\b[A-Z][A-Za-z0-9_]*',
  };

  const NAME = {
    className: 'title',
    begin: /[^0-9\n\t "'(),.`{}\[\]:;][^\n\t "'(),.`{}\[\]:;]+|[^0-9\n\t "'(),.`{}\[\]:;=]/,
  };

  const CLASS = {
    className: 'class',
    beginKeywords: 'class object trait type',
    end: /[:={\[\n;]/,
    excludeEnd: true,
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      {
        beginKeywords: 'extends with',
      },
      {
        begin: /\[/,
        end: /\]/,
        excludeBegin: true,
        excludeEnd: true,
        contains: [ 
          TYPE, 
          hljs.C_LINE_COMMENT_MODE, 
          hljs.C_BLOCK_COMMENT_MODE, 
        ]
      },
      {
        className: 'params',
        begin: /\(/,
        end: /\)/,
        excludeBegin: true,
        excludeEnd: true,
        contains: [ 
          TYPE, 
          hljs.C_LINE_COMMENT_MODE, 
          hljs.C_BLOCK_COMMENT_MODE, 
        ]
      },
      NAME
    ]
  };

  const METHOD = {
    className: 'function',
    beginKeywords: 'def',
    end: regex.lookahead(/[:={\[(\n;]/),
    contains: [ NAME ]
  };

  const EXTENSION = {
    begin: [
      /^\s*/, // Is first token on the line
      'extension',
      /\s+(?=[[(])/, // followed by at least one space and `[` or `(`
    ],
    beginScope: { 2: "keyword", }
  };

  const END = {
    begin: [
      /^\s*/, // Is first token on the line
      /end/,
      /\s+/,
      /(extension\b)?/, // `extension` is the only marker that follows an `end` that cannot be captured by another rule.
    ],
    beginScope: {
      2: "keyword",
      4: "keyword",
    }
  };

  const INLINE_MODES = [
    {
      begin: /(?<!\.)\binline(?=\s)/,
      keywords: 'inline'
    }
  ];

  const USING_PARAM_CLAUSE = {
    begin: [
      /\(\s*/, // Opening `(` of a parameter or argument list
      /using/,
      /\s+(?!\))/, // Spaces not followed by `)`
    ],
    beginScope: { 2: "keyword", }
  };

  // glob all non-whitespace characters as a "string"
  // sourced from https://github.com/scala/docs.scala-lang/pull/2845
  const DIRECTIVE_VALUE = {
    className: 'string',
    begin: /\S+/,
  }

  // directives
  // sourced from https://github.com/scala/docs.scala-lang/pull/2845
  const USING_DIRECTIVE = {
    begin: [
      '//>',
      /\s+/,
      /using/,
      /\s+/,
      /\S+/
    ],
    beginScope: {
      1: "comment",
      3: "keyword",
      5: "type"
    },
    end: /$/,
    contains: [
      DIRECTIVE_VALUE,
    ]
  }

  // integerLiteral and floatingPointLiteral in
  // https://docs.scala-lang.org/scala3/reference/syntax.html
  const DECIMAL_DIGITS = '[0-9](_*[0-9])*';
  const HEX_DIGITS = '[0-9a-fA-F](_*[0-9a-fA-F])*';
  const EXPONENT = `[eE][+-]?${DECIMAL_DIGITS}`;
  const NUMBER = {
    scope: 'number',
    variants: [
      // floatingPointLiteral
      { begin: `-?(\\b${DECIMAL_DIGITS})?\\.${DECIMAL_DIGITS}(${EXPONENT})?[fFdD]?\\b` },
      { begin: `-?\\b${DECIMAL_DIGITS}(${EXPONENT}[fFdD]?|[fFdD])\\b` },
      // integerLiteral: hexNumeral, binaryNumeral, decimalNumeral
      // (the compiler also accepts `_` right after the 0x or 0b prefix)
      // keep these LAST: the decimal integer form is a prefix of the float
      // forms above, so reordering would collapse `1.5` to `1`
      { begin: `-?\\b0[xX]_*${HEX_DIGITS}[lL]?\\b` },
      { begin: '-?\\b0[bB]_*[01](_*[01])*[lL]?\\b' },
      { begin: `-?\\b${DECIMAL_DIGITS}[lL]?\\b` }
    ]
  };

  return {
    name: 'Scala',
    keywords: {
      literal: 'true false null',
      keyword: 'type yield lazy override def with val var sealed abstract private trait object if then forSome for while do throw finally protected extends import final return else break new catch super class case package default try this match continue throws implicit export enum given transparent'
    },
    contains: [
      USING_DIRECTIVE,
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      CHARACTER,
      STRING,
      TYPE,
      METHOD,
      CLASS,
      NUMBER,
      EXTENSION,
      END,
      ...INLINE_MODES,
      USING_PARAM_CLAUSE,
      ANNOTATION
    ]
  };
}
