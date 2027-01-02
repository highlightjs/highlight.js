/*
Language: Ceylon
Author: Lucas Werkmeister <mail@lucaswerkmeister.de>
Website: https://ceylon-lang.org
Category: system
*/

/** @type LanguageFn */
export default function(hljs) {
  // 2.3. Identifiers and keywords
  const KEYWORDS = [
    "abstracts",
    "alias",
    "assembly",
    "assert",
    "assign",
    "break",
    "case",
    "catch",
    "class",
    "continue",
    "dynamic",
    "else",
    "exists",
    "extends",
    "finally",
    "for",
    "function",
    "given",
    "if",
    "import",
    "in",
    "interface",
    "is",
    "let",
    "module",
    "new",
    "nonempty",
    "object",
    "of",
    "out",
    "outer",
    "package",
    "return",
    "satisfies",
    "super",
    "switch",
    "then",
    "this",
    "throw",
    "try",
    "value",
    "void",
    "while"
  ];
  // 7.4.1 Declaration Modifiers
  const DECLARATION_MODIFIERS = [
    "abstract",
    "actual",
    "annotation",
    "default",
    "deprecated",
    "final",
    "formal",
    "late",
    "native",
    "sealed",
    "shared",
    "small",
    "suppressWarnings",
    "variable"
  ];
  // 7.4.2 Documentation
  const DOCUMENTATION = [
    "by",
    "doc",
    "license",
    "see",
    "tagged",
    "throws"
  ];

  const SUBST = {
    scope: "subst",
    excludeBegin: true,
    excludeEnd: true,
    begin: /``/,
    end: /``/,
    keywords: KEYWORDS
  };
  const VERBATIM_STRING = {
    scope: "string",
    begin: "\"\"\"",
    end: "\"\"\""
  };
  const STRING = {
    scope: "string",
    begin: "\"",
    end: "\"",
    contains: [ SUBST ]
  };
  const CHAR = {
    scope: "string",
    begin: "'",
    end: "'"
  };
  const NUMBER = {
    scope: "number",
    variants: [
      { match: /#[0-9a-fA-F_]+/ },
      { match: /\$[01_]+/ },
      { match: /[0-9_]+(?:\.[0-9_](?:[eE][+-]?\d+)?)?[kMGTPmunpf]?/ }
    ]
  };
  const EXPRESSIONS = [
    VERBATIM_STRING,
    STRING,
    CHAR,
    NUMBER
  ];
  SUBST.contains = EXPRESSIONS;

  const BLOCK_COMMENT = hljs.COMMENT("/\\*", "\\*/", { contains: [ "self" ] });
  const ANNOTATION = {
    scope: "meta.annotation",
    begin: /@[a-z]\w*(?::"[^"]*")?/
  };

  return {
    name: "Ceylon",
    keywords: {
      keyword: KEYWORDS.concat(DECLARATION_MODIFIERS),
      meta: DOCUMENTATION
    },
    illegal: [
      /\$[^01]/,
      /#[^0-9a-fA-F]/
    ],
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      BLOCK_COMMENT,
      ANNOTATION,
      ...EXPRESSIONS
    ]
  };
}
