/*
Language: Vala
Description: Vala is a new programming language that aims to bring modern programming language features to GNOME developers without imposing any additional runtime requirements and without using a different ABI compared to applications and libraries written in C.
Website: https://wiki.gnome.org/Projects/Vala
Category: system
*/

/** @type LanguageFn */
export default function(hljs) {
  const CLASS_DECLARATION = {
    scope: "class",
    beginKeywords: "class interface namespace",
    end: /(?=\{)/,
    contains: [ hljs.modes.UNDERSCORE_TITLE ]
  };

  const TRIPLE_QUOTE_STRING = {
    scope: "string",
    begin: /"""/,
    end: /"""/
  };

  const PREPROCESSOR = {
    scope: "meta.preprocessor",
    begin: /^#/,
    end: /$/
  };

  return {
    name: "Vala",
    keywords: {
      keyword: [
        // Value types
        "char",
        "uchar",
        "unichar",
        "int",
        "uint",
        "long",
        "ulong",
        "short",
        "ushort",
        "int8",
        "int16",
        "int32",
        "int64",
        "uint8",
        "uint16",
        "uint32",
        "uint64",
        "float",
        "double",
        "bool",
        "struct",
        "enum",
        "string",
        "void",
        // Reference types
        "weak",
        "unowned",
        "owned",
        // Modifiers
        "async",
        "signal",
        "static",
        "abstract",
        "interface",
        "override",
        "virtual",
        "delegate",
        // Control Structures
        "if",
        "while",
        "do",
        "for",
        "foreach",
        "else",
        "switch",
        "case",
        "break",
        "default",
        "return",
        "try",
        "catch",
        // Visibility
        "public",
        "private",
        "protected",
        "internal",
        // Other
        "using",
        "new",
        "this",
        "get",
        "set",
        "const",
        "stdout",
        "stdin",
        "stderr",
        "var"
      ],
      built_in: [
        "DBus",
        "GLib",
        "CCode",
        "Gee",
        "Object",
        "Gtk",
        "Posix"
      ],
      literal: [
        "false",
        "true",
        "null"
      ]
    },
    contains: [
      CLASS_DECLARATION,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      TRIPLE_QUOTE_STRING,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.C_NUMBER,
      PREPROCESSOR
    ]
  };
}
