/*
Language: Roboconf
Author: Vincent Zurczak <vzurczak@linagora.com>
Description: Syntax highlighting for Roboconf's DSL
Website: http://roboconf.net
Category: config
*/

const SECTION_HEADER_RE = /[a-zA-Z-_][^\n{]+\{/;

const VARIABLE = {
  scope: "variable",
  match: /\.[a-zA-Z-_]+/
};

const OPTIONAL = {
  scope: "keyword",
  match: /\(optional\)/
};

const STRING = {
  scope: "string",
  begin: /"/,
  // End at the closing quote or at end of line, so an unfinished quote
  // does not swallow the following properties.
  end: /"|$/
};

const NUMBER = {
  scope: "number",
  // A complete scalar token in value position: not part of an identifier
  // (Child-2, portAJP) and followed only by a list/property terminator,
  // so an export name such as `true = 8080` is not treated as a scalar.
  match: /(?<![A-Za-z0-9_.-])\d+(?:\.\d+)*(?=[ \t]*(?:;|,|$))/
};

const BOOLEAN = {
  scope: "literal",
  // Accepted trade-off: `true` and `false` are also legal Roboconf names
  // (`exports: true, false;`, `children: false;`), but the shared property
  // mode cannot reliably tell a name from a value. Assume a whole-word
  // `true`/`false` is a boolean value and accept the mis-highlighting
  // when it is a name.
  match: /(?<![A-Za-z0-9_.-])(?:true|false)(?![A-Za-z0-9_-])/
};

const PROPERTY_VALUE = {
  // Properties are one per line; ending at end of line also recovers
  // after an unfinished quote.
  end: /;|$/,
  contains: [
    STRING,
    NUMBER,
    BOOLEAN,
    VARIABLE,
    OPTIONAL
  ]
};

const PROPERTY = {
  scope: "attribute",
  begin: /[a-zA-Z-_]+/,
  end: /(?=\s*:)/,
  starts: PROPERTY_VALUE
};

export default function(hljs) {
  const { regex } = hljs;
  const modes = hljs.modes;

  const FACET = {
    begin: regex.concat(/^facet /, SECTION_HEADER_RE),
    end: /\}/,
    keywords: [
      "facet"
    ],
    contains: [
      PROPERTY,
      modes.HASH_COMMENT
    ]
  };

  const INSTANCE = {
    begin: regex.concat(/^\s*instance of /, SECTION_HEADER_RE),
    end: /\}/,
    keywords: [
      "channels",
      "count",
      "instance",
      "instance-data",
      "instance-state",
      "name",
      "of"
    ],
    contains: [
      "self",
      PROPERTY,
      modes.HASH_COMMENT
    ]
  };

  const COMPONENT = {
    begin: regex.concat(/^/, SECTION_HEADER_RE),
    end: /\}/,
    contains: [
      PROPERTY,
      modes.HASH_COMMENT
    ]
  };

  return {
    name: "Roboconf",
    aliases: [
      "graph",
      "instances"
    ],
    case_insensitive: true,
    keywords: [
      "import"
    ],
    contains: [
      FACET,
      INSTANCE,
      COMPONENT,
      modes.HASH_COMMENT
    ]
  };
}
