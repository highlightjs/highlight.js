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
  end: /"/
};

const NUMBER = {
  scope: "number",
  match: /\b\d+(?:\.\d+)?\b/
};

const BOOLEAN = {
  scope: "literal",
  match: /\b(?:true|false)\b/
};

const PROPERTY_VALUE = {
  end: /;/,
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
