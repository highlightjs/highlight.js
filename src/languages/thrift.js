/*
Language: Thrift
Description: Thrift message definition format
Website: https://thrift.apache.org
Category: protocols
*/

/** @type LanguageFn */
export default function(hljs) {
  const TYPES = [
    "binary",
    "bool",
    "byte",
    "double",
    "i16",
    "i32",
    "i64",
    "string"
  ];
  const KEYWORDS = [
    "const",
    "enum",
    "exception",
    "list",
    "map",
    "namespace",
    "oneway",
    "optional",
    "required",
    "service",
    "set",
    "struct",
    "typedef",
    "void"
  ];

  // A definition header, e.g. `struct Foo {`.
  const DEFINITION = {
    scope: "class",
    beginKeywords: "struct enum service exception",
    end: /\{/,
    contains: [
      hljs.inherit(hljs.modes.TITLE, {
        // hack: eating everything after the first title
        starts: {
          endsWithParent: true,
          excludeEnd: true
        }
      })
    ]
  };

  // A generic type, e.g. `list<string>`.
  const GENERIC_TYPE = {
    begin: /\b(set|list|map)\s*</,
    keywords: {
      type: [
        ...TYPES,
        "set",
        "list",
        "map"
      ]
    },
    end: />/,
    contains: [ "self" ]
  };

  return {
    name: "Thrift",
    keywords: {
      keyword: KEYWORDS,
      type: TYPES,
      literal: [
        "false",
        "true"
      ]
    },
    contains: [
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.NUMBER,
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      DEFINITION,
      GENERIC_TYPE
    ]
  };
}
