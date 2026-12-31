/*
Language: crmsh
Website: http://crmsh.github.io
Description: Syntax Highlighting for the crmsh DSL
Category: config
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const RESOURCES = [
    "primitive",
    "rsc_template"
  ];

  const COMMANDS = [
    "acl_group",
    "acl_target",
    "clone",
    "colocation",
    "fencing_topology",
    "group",
    "location",
    "master",
    "ms",
    "order",
    "role",
    "rsc_ticket",
    "tag",
    "user",
    "xml"
  ];

  const PROPERTY_SETS = [
    "op_defaults",
    "property",
    "rsc_defaults"
  ];

  const KEYWORDS = [
    "attributes",
    "meta",
    "op",
    "operations",
    "params",
    "rule",
    "utilization"
  ];

  const OPERATORS = [
    "and",
    "attribute",
    "date",
    "defined",
    "deny",
    "eq",
    "gt",
    "gte",
    "in",
    "in_range",
    "lt",
    "lte",
    "ne",
    "not_defined",
    "or",
    "read",
    "ref",
    "reference",
    "spec",
    "tag",
    "type",
    "version",
    "write",
    "xpath"
  ];

  const TYPES = [
    "number",
    "string"
  ];

  const LITERALS = [
    "Master",
    "Slave",
    "Started",
    "Stopped",
    "demote",
    "false",
    "monitor",
    "promote",
    "start",
    "stop",
    "true"
  ];

  // A `node` definition, e.g. `node test1`.
  const NODE = {
    beginKeywords: "node",
    starts: {
      end: /\s*([\w_-]+:)?/,
      starts: {
        scope: "title",
        end: /\s*[\$\w_][\w_-]*/
      }
    }
  };

  // A resource definition, e.g. `primitive web apache`.
  const RESOURCE = {
    beginKeywords: RESOURCES.join(" "),
    starts: {
      scope: "title",
      end: /\s*[\$\w_][\w_-]*/,
      starts: { end: /\s*@?[\w_][\w_\.:-]*/ }
    }
  };

  // A command, e.g. `group master`.
  const COMMAND = {
    begin: regex.concat(/\b/, regex.either(...COMMANDS), /\s+/),
    keywords: COMMANDS,
    starts: {
      scope: "title",
      end: /[\$\w_][\w_-]*/
    }
  };

  // A property set definition, e.g. `property ...`.
  const PROPERTY_SET = {
    beginKeywords: PROPERTY_SETS.join(" "),
    starts: {
      scope: "title",
      end: /\s*([\w_-]+:)?/
    }
  };

  // An `ocf:`/`systemd:` agent reference.
  const AGENT = {
    scope: "meta",
    match: /(ocf|systemd|service|lsb):[\w_:-]+/
  };

  // A number, e.g. `42` or `10s`.
  const NUMBER = {
    scope: "number",
    match: /\b\d+(\.\d+)?(ms|s|h|m)?/
  };

  // An infinity literal.
  const INFINITY_LITERAL = {
    scope: "literal",
    match: /[-]?(infinity|inf)/
  };

  // An attribute assignment, e.g. `name=value`.
  const ATTRIBUTE = {
    scope: "attr",
    match: /([A-Za-z$_#][\w_-]+)=/
  };

  // An XML tag.
  const TAG = {
    scope: "tag",
    begin: /<\/?/,
    end: /\/?>/
  };

  return {
    name: "crmsh",
    aliases: [
      "crm",
      "pcmk"
    ],
    case_insensitive: true,
    keywords: {
      keyword: [...KEYWORDS, ...OPERATORS],
      type: TYPES,
      literal: LITERALS
    },
    contains: [
      hljs.modes.HASH_COMMENT,
      NODE,
      RESOURCE,
      COMMAND,
      PROPERTY_SET,
      hljs.modes.DOUBLE_QUOTED_STRING,
      AGENT,
      NUMBER,
      INFINITY_LITERAL,
      ATTRIBUTE,
      TAG
    ]
  };
}
