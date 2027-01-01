/*
Language: Cap’n Proto
Author: Oleg Efimov <efimovov@gmail.com>
Description: Cap’n Proto message definition format
Website: https://capnproto.org/capnp-tool.html
Category: protocols
*/

const FILE_ID = {
  scope: "meta",
  match: /@0x[\w\d]{16};/
};
const ORDINAL = {
  scope: "symbol",
  match: /@\d+\b/
};

/** @type LanguageFn */
export default function(hljs) {
  const KEYWORDS = [
    "annotation",
    "as",
    "const",
    "enum",
    "extends",
    "fixed",
    "from",
    "group",
    "import",
    "in",
    "interface",
    "of",
    "on",
    "struct",
    "union",
    "using",
    "with"
  ];
  const TYPES = [
    "AnyPointer",
    "AnyStruct",
    "Bool",
    "Capability",
    "Data",
    "Float32",
    "Float64",
    "Int16",
    "Int32",
    "Int64",
    "Int8",
    "List",
    "Text",
    "UInt16",
    "UInt32",
    "UInt64",
    "UInt8",
    "Void"
  ];
  const LITERALS = [
    "false",
    "true"
  ];
  const TYPE_DECLARATION = {
    match: [
      /(struct|enum|interface)/,
      /\s+/,
      hljs.IDENT_RE
    ]
  };
  const INHERITANCE = {
    match: [
      /extends/,
      /\s*\(/,
      hljs.IDENT_RE,
      /\s*\)/
    ]
  };
  const CLASS_DEFINITION = {
    variants: [TYPE_DECLARATION, INHERITANCE],
    scope: {
      1: "keyword",
      3: "title.class"
    }
  };
  return {
    name: "Cap’n Proto",
    aliases: ["capnp"],
    keywords: {
      keyword: KEYWORDS,
      type: TYPES,
      literal: LITERALS
    },
    contains: [
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.NUMBER,
      hljs.modes.HASH_COMMENT,
      FILE_ID,
      ORDINAL,
      CLASS_DEFINITION
    ]
  };
}
