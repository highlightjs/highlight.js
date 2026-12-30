/*
Language: AngelScript
Author: Melissa Geels <melissa@nimble.tools>
Category: scripting
Website: https://www.angelcode.com/angelscript/
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  
  // Built-in primitive types split per-line for readability (>7 alternatives warrants regex.either)
  // Sorted alphabetically (no semantic groupings needed → alphabetical order applies)
  const BUILT_IN_TYPES = [
    "array",
    "auto", 
    "bool",
    "dictionary",
    "double",
    "float",
    "int",
    "int16",
    "int32",
    "int64",
    "int8",
    "ref",
    "string",
    "uint",
    "uint16",
    "uint32",
    "uint64",
    "uint8",
    "void"
  ];

  const BUILT_IN_TYPE = {
    scope: "type",
    match: regex.concat(/\b/, regex.either(...BUILT_IN_TYPES), /(?![a-zA-Z0-9_])/)
  };

  // Object handles like Foo@ indicating reference semantics
  const OBJECT_HANDLE = {
    scope: "symbol",
    match: /[a-zA-Z0-9_]+@/
  };

  // Generic type parameters in angle brackets <T>
  const GENERIC_MODE = {
    begin: /</,
    end: />/,
    contains: [BUILT_IN_TYPE, OBJECT_HANDLE]
  };

  // Link built-in types and object handles to generic mode support
  BUILT_IN_TYPE.contains = [GENERIC_MODE];
  OBJECT_HANDLE.contains = [GENERIC_MODE];

  // Keywords sorted alphabetically (per skill: no grouping comments needed → alphabetical order)
  const KEYWORDS = [
    "abstract",
    "and",
    "array",
    "auto",
    "bool",
    "break",
    "cast",
    "catch",
    "const",
    "continue",
    "default",
    "dictionary",
    "do",
    "double",
    "else",
    "enum",
    "explicit",
    "export",
    "external",
    "false",
    "final",
    "float",
    "for",
    "from",
    "funcdef",
    "function",
    "get",
    "if",
    "import",
    "in",
    "inline",
    "int",
    "interface",
    "internal",
    "inout",
    "is",
    "literal",
    "mixin",
    "namespace",
    "new",
    "not",
    "null",
    "or",
    "out",
    "override",
    "package",
    "private",
    "protected",
    "public",
    "ref",
    "return",
    "sealed",
    "set",
    "shared",
    "sizeof",
    "static",
    "string",
    "struct",
    "super",
    "switch",
    "template",
    "this",
    "throw",
    "true",
    "try",
    "typedef",
    "uint",
    "union",
    "unsigned",
    "using",
    "var",
    "void",
    "volatile",
    "while",
    "with",
    "xor"
  ];

  // Single-quoted strings 'foo' with escape sequence support
  const STRING_QUOTED_SINGLE = {
    scope: "string",
    begin: /'/,
    end: /'/,
    contains: [hljs.BACKSLASH_ESCAPE]
  };

  // Triple-quoted heredoc strings """multiline content"""
  const HEREDOC_STRING = {
    scope: "string",
    begin: /"""/,
    end: /"""/
  };

  // Double-quoted strings "foo" with escape sequence support  
  const STRING_QUOTED_DOUBLE = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [hljs.BACKSLASH_ESCAPE]
  };

  // Metadata blocks [Attribute] before class declarations
  const METADATA_BLOCK = {
    scope: "string",
    begin: /^\s*\[/,
    end: /\]/
  };

  // Interface or namespace declaration header ending at opening brace - simplified via multi-match per skill guideline
  const INTERFACE_NAMESPACE_DECLARATION = {
    match: [/\b(interface|namespace)\b/, /\s+/, /[a-zA-Z0-9_]+/],
    beginScope: {
      1: "keyword",      // "interface" or "namespace" stays highlighted as hljs-keyword  
      3: "title.class"   // actual name gets scoped as hljs-title.class
    }
  };

  // Class declaration possibly inheriting from base classes via : BaseList - simplified via multi-match per skill guideline
  const CLASS_DECLARATION = {
    match: [/\b(class)\b/, /\s+/, /[a-zA-Z0-9_]+/],
    beginScope: {
      1: "keyword",       // "class" stays highlighted as hljs-keyword  
      3: "title.class"    // actual name gets scoped as hljs-title.class
    },
    contains: [
      {
        // Inheritance list after colon(s): ": BaseClass, Interface1, Interface2..."
        begin: /[:,]\s*/,
        contains: [
          {
            scope: "title.class",
            match: /[a-zA-Z0-9_]+/
          }
        ]
      }
    ]
  };

  // Literals null/true/false
  const LITERAL = {
    scope: "literal",
    match: /\b(null|true|false)/
  };

  // Numeric literal variants (split per-type for readability) - FIXED: corrected escaping issues
  const HEX_NUMERIC = /\b0[xX][a-fA-F0-9]+/;
  const BINARY_NUMERIC = /\b0[bB][01]+/;
  const OCTAL_NUMERIC = /\b0[oO][0-7]+/;
  const DECIMAL_INTEGER = /\b\d+/;
  const FLOAT_WITH_FRACTION = /\d+(\.\d*)?f?/;
  const EXPONENT_FORM = /[eE][-+]?\d+f?/;
  
  // Decimal with optional exponent or fraction + integer parts - composed via template literals per skill guideline
  const DECIMAL_LITERAL = new RegExp(`${FLOAT_WITH_FRACTION.source}(?:${EXPONENT_FORM.source})?`);

  const NUMBER = {
    scope: "number",
    match: regex.either(HEX_NUMERIC, BINARY_NUMERIC, OCTAL_NUMERIC, DECIMAL_LITERAL, DECIMAL_INTEGER)
  };

  return {
    name: "AngelScript",
    aliases: ["asc"],
    keywords: KEYWORDS,
    // Removed obsolete top-level illegal rule—it served relevance detection purposes now eliminated in v12+
    contains: [
      STRING_QUOTED_SINGLE,
      HEREDOC_STRING,
      STRING_QUOTED_DOUBLE,
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      METADATA_BLOCK,
      INTERFACE_NAMESPACE_DECLARATION,
      CLASS_DECLARATION,
      BUILT_IN_TYPE,
      OBJECT_HANDLE,
      LITERAL,
      NUMBER
    ]
  };
}
