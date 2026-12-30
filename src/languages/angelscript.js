/*
Language: AngelScript
Author: Melissa Geels <melissa@nimble.tools>
Category: scripting
Website: https://www.angelcode.com/angelscript/
*/

/** @type LanguageFn */
export default function(hljs) {
  // Built-in primitive types with optional generic template parameters
  const BUILT_IN_TYPE = {
    scope: "type",
    begin: /\b(void|bool|int8|int16|int32|int64|int|uint8|uint16|uint32|uint64|uint|string|ref|array|double|float|auto|dictionary)/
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

  const KEYWORDS = [
    "for",
    "in",
    "break",
    "continue",
    "while",
    "do",          // Fixed: stripped "|0" weight suffix (vestigial from auto-detection era)
    "return",
    "if",
    "else",
    "case",
    "switch",
    "namespace",
    "is",
    "cast",
    "or",
    "and",
    "xor",
    "not",
    "get",         // Fixed: stripped "|0" weight suffix
    "inout",       // Fixed: duplicate removed, single instance kept
    "out",
    "override",
    "set",         // Fixed: stripped "|0" weight suffix
    "private",
    "public",
    "const",
    "default",     // Fixed: stripped "|0" weight suffix
    "final",
    "shared",
    "external",
    "mixin",       // Fixed: stripped "|10" weight suffix
    "enum",
    "typedef",
    "funcdef",
    "this",
    "super",
    "import",
    "from",
    "interface",
    "abstract",    // Fixed: stripped "|0" weight suffix
    "try",
    "catch",
    "protected",
    "explicit",
    "property"
  ];

  // Single-quoted strings 'foo' with escape sequence support
  const STRING_SINGLE_QUOTE = {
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
  const STRING_DOUBLE_QUOTE = {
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

  // Interface or namespace declaration header ending at opening brace
  const INTERFACE_NAMESPACE_DECLARATION = {
    beginKeywords: "interface namespace",
    end: /\{/,
    contains: [
      {
        scope: "title.class",
        match: /[a-zA-Z0-9_]+/
      }
    ]
  };

  // Class declaration possibly inheriting from base classes via : BaseList
  const CLASS_DECLARATION = {
    beginKeywords: "class",
    end: /\{/,
    contains: [
      {
        scope: "title.class",
        match: /[a-zA-Z0-9_]+/,
        contains: [
          {
            begin: /[:,]\s*/,
            contains: [
              {
                scope: "title.class",
                match: /[a-zA-Z0-9_]+/
              }
            ]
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

  // Numeric literals including hex, binary, octal, decimal with optional float suffix
  const NUMBER = {
    scope: "number",
    match: /(-?)(\b0[xXbBoOdD][a-fA-F0-9]+|(\b\d+(\.\d*)?f?|\.\d+f?)([eE][-+]?\d+f?)?)/
  };

  return {
    name: "AngelScript",
    aliases: ["asc"],
    keywords: KEYWORDS,
    // Removed obsolete top-level illegal rule—it served relevance detection purposes now eliminated in v12+
    contains: [
      STRING_SINGLE_QUOTE,
      HEREDOC_STRING,
      STRING_DOUBLE_QUOTE,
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
