/*
 Language: Zephir
 Description: Zephir, an open source, high-level language designed to ease the creation and maintainability of extensions for PHP with a focus on type and memory safety.
 Author: Oleg Efimov <efimovov@gmail.com>
 Website: https://zephir-lang.com/en
 Category: web
 Audit: 2020
 */

/** @type LanguageFn */
export default function(hljs) {
  const SINGLE_QUOTED_STRING = { begin: /'/, end: /'/ };
  const DOUBLE_QUOTED_STRING = { begin: /"/, end: /"/ };
  const STRING = {
    scope: "string",
    contains: [ hljs.modes.BACKSLASH_ESCAPE ],
    variants: [ SINGLE_QUOTED_STRING, DOUBLE_QUOTED_STRING ]
  };
  const BINARY_NUMBER = {
    match: hljs.BINARY_NUMBER_RE,
    scope: "number"
  };
  const NUMBER = {
    variants: [ BINARY_NUMBER, hljs.modes.C_NUMBER ]
  };

  const KEYWORDS = [
    "__CLASS__",
    "__DIR__",
    "__FILE__",
    "__FUNCTION__",
    "__LINE__",
    "__METHOD__",
    "__NAMESPACE__",
    "__TRAIT__",
    "abstract",
    "array",
    "bool",
    "boolean",
    "break",
    "case",
    "catch",
    "char",
    "class",
    "const",
    "continue",
    "default",
    "deprecated",
    "do",
    "double",
    "echo",
    "else",
    "elseif",
    "empty",
    "Exception",
    "extends",
    "false",
    "final",
    "float",
    "for",
    "function",
    "if",
    "instanceof",
    "int",
    "integer",
    "interface",
    "isset",
    "let",
    "likely",
    "long",
    "loop",
    "namespace",
    "new",
    "null",
    "object",
    "private",
    "protected",
    "public",
    "require",
    "resource",
    "return",
    "self",
    "static",
    "string",
    "switch",
    "throw",
    "true",
    "try",
    "uchar",
    "uint",
    "ulong",
    "undefined",
    "unlikely",
    "unset",
    "unsigned",
    "use",
    "var",
    "while"
  ];

  const DOC_TAG = {
    match: /@[A-Za-z]+/,
    scope: "doctag"
  };
  const BLOCK_COMMENT = hljs.modes.COMMENT(
    /\/\*/,
    /\*\//,
    { contains: [ DOC_TAG ] }
  );
  const HEREDOC = {
    scope: "string",
    begin: /<<<['"]?\w+['"]?$/,
    end: /^\w+;/,
    contains: [ hljs.modes.BACKSLASH_ESCAPE ]
  };
  const MEMBER_ACCESS = {
    // Consume the member name with its operator so it isn't parsed as a keyword.
    match: /(::|->)[a-zA-Z_\x7f-\xff][a-zA-Z0-9_\x7f-\xff]*/
  };

  const FUNCTION_TITLE = hljs.inherit(hljs.modes.UNDERSCORE_TITLE, { scope: "title.function" });
  const PARAMETERS = {
    scope: "params",
    begin: /\(/,
    end: /\)/,
    keywords: KEYWORDS,
    contains: [ "self", hljs.modes.C_BLOCK_COMMENT, STRING, NUMBER ]
  };
  const FUNCTION_DECLARATION = {
    beginKeywords: "function fn",
    end: /(?=[;{])/,
    contains: [ FUNCTION_TITLE, PARAMETERS ]
  };

  const CLASS_TITLE = hljs.inherit(hljs.modes.UNDERSCORE_TITLE, { scope: "title.class" });
  const INHERITANCE = { beginKeywords: "extends implements" };
  const CLASS_DECLARATION = {
    beginKeywords: "class interface",
    end: /(?=\{)/,
    contains: [ INHERITANCE, CLASS_TITLE ]
  };
  const NAMESPACE_DECLARATION = {
    beginKeywords: "namespace",
    end: /;/,
    contains: [ CLASS_TITLE ]
  };
  const IMPORT_DECLARATION = {
    beginKeywords: "use",
    end: /;/,
    contains: [ CLASS_TITLE ]
  };

  return {
    name: "Zephir",
    aliases: [ "zep" ],
    keywords: KEYWORDS,
    contains: [
      hljs.modes.C_LINE_COMMENT,
      BLOCK_COMMENT,
      HEREDOC,
      MEMBER_ACCESS,
      FUNCTION_DECLARATION,
      CLASS_DECLARATION,
      NAMESPACE_DECLARATION,
      IMPORT_DECLARATION,
      STRING,
      NUMBER
    ]
  };
}
