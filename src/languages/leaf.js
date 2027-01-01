/*
Language: Leaf
Description: A Swift-based templating language created for the Vapor project.
Website: https://docs.vapor.codes/leaf/overview
Category: template
*/

const IDENTIFIER_RE = /[A-Za-z_][A-Za-z_0-9]*/;
const LITERALS = [
  "false",
  "in",
  "true"
];

export default function(hljs) {
  const regex = hljs.regex;
  const OPTIONAL_IDENTIFIER_RE = regex.optional(IDENTIFIER_RE);

  const STRING = {
    scope: "string",
    begin: /"/,
    end: /"/
  };
  const LITERAL = {
    scope: "keyword",
    match: `\\b${regex.either(...LITERALS)}\\b`
  };
  const VARIABLE = {
    scope: "variable",
    match: IDENTIFIER_RE
  };
  const OPERATORS = [
    /\+/,
    /-/,
    /\*/,
    /\//,
    /%/,
    /==/,
    /=/,
    /!/,
    />/,
    /</,
    /&&/,
    /\|\|/
  ];
  const OPERATOR = {
    scope: "operator",
    match: regex.either(...OPERATORS)
  };

  const PARAMETERS = {
    scope: "params",
    begin: /\(/,
    end: /\)/,
    endsParent: true,
    contains: [LITERAL, VARIABLE, OPERATOR, STRING]
  };
  const NESTED_DISPATCH = {
    match: [OPTIONAL_IDENTIFIER_RE, /(?=\()/],
    scope: { 1: "keyword" },
    contains: [PARAMETERS]
  };
  PARAMETERS.contains.unshift(NESTED_DISPATCH);

  const BLOCK_DELIMITER = {
    match: /:/,
    scope: "punctuation"
  };
  const AFTER_PARAMETERS = {
    contains: [BLOCK_DELIMITER]
  };
  const TAG_WITH_PARAMETERS = {
    match: [/#+/, OPTIONAL_IDENTIFIER_RE, /(?=\()/],
    scope: {
      1: "punctuation",
      2: "keyword"
    },
    // Only a colon immediately after the outer parameter list belongs to the tag.
    starts: AFTER_PARAMETERS,
    contains: [PARAMETERS]
  };
  const TAG_WITHOUT_PARAMETERS = {
    match: [/#+/, OPTIONAL_IDENTIFIER_RE, /:?/],
    scope: {
      1: "punctuation",
      2: "keyword",
      3: "punctuation"
    }
  };

  return {
    name: "Leaf",
    contains: [TAG_WITH_PARAMETERS, TAG_WITHOUT_PARAMETERS]
  };
}
