/*
Language: NestedText
Description: NestedText is a file format for holding data that is to be entered, edited, or viewed by people.
Website: https://nestedtext.org/
Category: config
*/

const NESTED = {
  match: [
    /^\s*(?=\S)/, // have to look forward here to avoid polynomial backtracking
    /[^:]+/,
    /:\s*/,
    /$/
  ],
  scope: {
    2: "attribute",
    3: "punctuation"
  }
};
const DICTIONARY_ITEM = {
  match: [
    /^\s*(?=\S)/, // have to look forward here to avoid polynomial backtracking
    /[^:]*[^: ]/,
    /[ ]*:/,
    /[ ]/,
    /.*$/
  ],
  scope: {
    2: "attribute",
    3: "punctuation",
    5: "string"
  }
};
const STRING = {
  match: [
    /^\s*/,
    />/,
    /[ ]/,
    /.*$/
  ],
  scope: {
    2: "punctuation",
    4: "string"
  }
};
const LIST_ITEM = {
  variants: [
    { match: [
      /^\s*/,
      /-/,
      /[ ]/,
      /.*$/
    ] },
    { match: [
      /^\s*/,
      /-$/
    ] }
  ],
  scope: {
    2: "bullet",
    4: "string"
  }
};

/** @type LanguageFn */
export default function(hljs) {
  return {
    name: "Nested Text",
    aliases: ["nt"],
    contains: [
      hljs.inherit(hljs.modes.HASH_COMMENT, {
        begin: /^\s*(?=#)/,
        excludeBegin: true
      }),
      LIST_ITEM,
      STRING,
      NESTED,
      DICTIONARY_ITEM
    ]
  };
}
