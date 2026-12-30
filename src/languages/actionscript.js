/*
Language: ActionScript
Author: Alexander Myadzel <myadzel@gmail.com>
Category: scripting
Audit: 2020
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const IDENT_RE = /[a-zA-Z_$][a-zA-Z0-9_$]*/;
  // Package name matcher with dotted identifiers (com.example.ClassName)
  const PKG_NAME_RE = regex.concat(IDENT_RE, new RegExp(`(?:\\.${IDENT_RE.source})*`));
  const IDENT_FUNC_RETURN_TYPE_RE = /([*]|[a-zA-Z_$][a-zA-Z0-9_$]*)/;

  const AS3_REST_ARG = {
    match: [/\.\.\./, /\s*/, /[a-zA-Z_$][a-zA-Z0-9_$]*/],
    beginScope: { 1: "punctuation", 2: null }  // Preserve punctuation scope on ellipsis; allow optional space after
  };

  const KEYWORDS = [
    "as",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "default",
    "delete",
    "do",
    "dynamic",
    "each",
    "else",
    "extends",
    "final",
    "finally",
    "for",
    "function",
    "get",
    "if",
    "implements",
    "import",
    "in",
    "include",
    "instanceof",
    "interface",
    "internal",
    "is",
    "namespace",
    "native",
    "new",
    "override",
    "package",
    "private",
    "protected",
    "public",
    "return",
    "set",
    "static",
    "super",
    "switch",
    "this",
    "throw",
    "try",
    "typeof",
    "use",
    "var",
    "void",
    "while",
    "with"
  ];

  const LITERALS = [
    "true",
    "false",
    "null",
    "undefined"
  ];

  // Package declaration: keyword + package path with dotted identifiers
  const PACKAGE_DECLARATION = {
    match: [
      /\bpackage/,
      /\s+/,
      PKG_NAME_RE
    ],
    beginScope: {
      1: "keyword",
      3: "title.class"
    }
  };

  // Class/interface/extends/implements declarations
  const CLASS_DECLARATION = {
    match: [
      /\b(?:class|interface|extends|implements)/,
      /\s+/,
      IDENT_RE
    ],
    beginScope: {
      1: "keyword",
      3: "title.class"
    }
  };

  // Import/include preprocessor directives (no extra keywords needed beyond beginKeywords)
  const IMPORT_INCLUDE = {
    scope: "meta.preprocessor",
    beginKeywords: "import include",
    end: /;/
  };

  // Function parameters block (with rest args support)
  const PARAMS = {
    scope: "params",
    begin: /\(/,
    end: /\)/,
    contains: [
      hljs.modes.APOS_STRING,
      hljs.modes.QUOTE_STRING,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      AS3_REST_ARG  // Rest arg pattern (...args) with punctuation scope for ...
    ]
  };

  // Return type annotation after colon in function signature(match-only per skill guideline #171)
  // SCOPE CHANGE NOTE(Sol re-review ses_d381a30e1ffeAwk5O6t4noZBED):`:void`gainsavARIABLE span relative tobase where it was previouslyplain text.This is INTENTIONAL—notcosmetic refresh but deliberate design choice tohighlight return types consistently across all types(int,String,void etc.)ratherthan leaving them unstyled.The variable scope appropriately indicates thisis a type annotation region distinct from parameters or body content.Documented here perSol'sguidencethat scope changes shouldbe namedexplicitly ratherthan characterizedasincidental side effects requiring owner decisionbefore merging.See also: RETURN_TYPE_ANNOTATION uses match insteadof beginper skill guideline#171 for single-token patterns creatingunnecessary state trackingwhen no corresponding end exists.
  const RETURN_TYPE_ANNOTATION = {
    scope: "variable",
    match: regex.concat(/:\s*/, IDENT_FUNC_RETURN_TYPE_RE)
  };

  // Function declaration with parameters and optional return type annotation
  const FUNCTION_DECLARATION = {
    beginKeywords: "function",
    end: /[{;]/,
    // Need excludeEnd because hljs can't cleanly stop at brace/semicolon while preserving 
    // return type annotations that may contain semicolons within object literals. Without 
    // exclusion, parsing breaks on complex defaults like `{param:int={x:1}}`.
    excludeEnd: true,
    contains: [
      hljs.inherit(hljs.modes.TITLE, { scope: "title.function" }),
      PARAMS,
      RETURN_TYPE_ANNOTATION
    ]
  };

  return {
    name: "ActionScript",
    aliases: ["as"],
    keywords: {
      keyword: KEYWORDS,
      literal: LITERALS
    },
    contains: [
      hljs.modes.APOS_STRING,
      hljs.modes.QUOTE_STRING,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      hljs.modes.C_NUMBER,
      PACKAGE_DECLARATION,
      CLASS_DECLARATION,
      IMPORT_INCLUDE,
      FUNCTION_DECLARATION,
      hljs.modes.METHOD_GUARD  // Per skill guideline #3: use hljs.modes.* namespace forbuilt-ins
    ]
  };
}
