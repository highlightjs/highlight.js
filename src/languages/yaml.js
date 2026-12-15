/*
Language: YAML
Description: Yet Another Markdown Language
Author: Stefan Wienert <stwienert@gmail.com>
Contributors: Carl Baxter <carl@cbax.tech>
Requires: ruby.js
Website: https://yaml.org
Category: common, config
*/
export default function(hljs) {
  const regex = hljs.regex;
  const LITERALS = 'true false yes no null';

  // YAML spec allows non-reserved URI characters in tags.
  const URI_CHARACTERS = '[\\w#;/?:@&=+$,.~*\'()[\\]]+';

  // https://yaml.org/spec/1.2.2/#692-node-anchors and #71-alias-nodes
  // An anchor name may hold any non-space character except the flow
  // indicators `,[]{}`. Requiring a word character first keeps value-start
  // globs (`files: *.log`) as strings.
  const ANCHOR_NAME_RE = /\w[^\s,[\]{}]*/;

  // `&` and `*` are only node properties where a node can start: at the
  // start of a line, after `- `, `? ` or `: `, after a flow indicator, or
  // after a tag. Elsewhere they are part of a plain scalar (`see *notes`).
  // (A callback because grammars may not use look-behind; Safari.)
  const NODE_START_BEFORE_RE = /(?:^[ \t]*|[-?:][ \t]+|[[{,][ \t]*|(?:^|\s)!\S*[ \t]+)$/;
  // The text before a match on its own line.
  const lineBefore = (match) => {
    // Slice first so finding the line break itself is also bounded.
    const lookback = match.input.slice(Math.max(0, match.index - 128), match.index);
    return lookback.slice(lookback.lastIndexOf('\n') + 1);
  };
  const onlyAtNodeStart = (match, response) => {
    if (!NODE_START_BEFORE_RE.test(lineBefore(match))) response.ignoreMatch();
  };

  // A block scalar header `|` or `>` starts a block node: at the start of a
  // line, after `---`, `- ` or `? ` indicators there, after `: `, or after a
  // tag or anchor that follows whitespace. Flow collections can't hold one.
  // Elsewhere it ends a plain scalar: `rating >2`, `why? >2`, `R&D >2`.
  const BLOCK_HEADER_BEFORE_RE = /(?:^[ \t]*(?:(?:---|[-?])[ \t]+)*|:[ \t]+|(?:^|[ \t])[!&]\S*[ \t]+)$/;
  const onlyAtBlockNodeStart = (match, response) => {
    if (!BLOCK_HEADER_BEFORE_RE.test(lineBefore(match))) response.ignoreMatch();
  };

  // Define keys as starting with a word character
  // ...containing word chars, spaces, colons, forward-slashes, hyphens and periods
  // ...and ending with a colon followed immediately by a space, tab or newline.
  // The YAML spec allows for much more than this, but this covers most use-cases.
  const KEY = {
    className: 'attr',
    variants: [
      // added brackets support and special char support
      { begin: /[\w*@][\w*@ :()\./-]*:(?=[ \t]|$)/ },
      { // double quoted keys - with brackets and special char support
        begin: /"[\w*@][\w*@ :()\./-]*":(?=[ \t]|$)/ },
      { // single quoted keys - with brackets and special char support
        begin: /'[\w*@][\w*@ :()\./-]*':(?=[ \t]|$)/ },
    ]
  };
  
  const TEMPLATE_VARIABLES = {
    className: 'template-variable',
    variants: [
      { // jinja templates Ansible
        begin: /\{\{/,
        end: /\}\}/
      },
      { // Ruby i18n
        begin: /%\{/,
        end: /\}/
      }
    ]
  };

  const SINGLE_QUOTE_STRING = {
    className: 'string',
    relevance: 0,
    begin: /'/,
    end: /'/,
    contains: [
      {
        match: /''/,
        scope: 'char.escape',
        relevance: 0
      }
    ]
  };

  const STRING = {
    className: 'string',
    relevance: 0,
    variants: [
      {
        begin: /"/,
        end: /"/
      },
      { begin: /\S+/ }
    ],
    contains: [
      hljs.BACKSLASH_ESCAPE,
      TEMPLATE_VARIABLES
    ]
  };

  // Strings inside of value containers (objects) can't contain braces,
  // brackets, or commas
  const CONTAINER_STRING = hljs.inherit(STRING, { variants: [
    {
      begin: /'/,
      end: /'/,
      contains: [
        {
          begin: /''/,
          relevance: 0
        }
      ]
    },
    {
      begin: /"/,
      end: /"/
    },
    { begin: /[^\s,{}[\]]+/ }
  ] });

  const DATE_RE = '[0-9]{4}(-[0-9][0-9]){0,2}';
  const TIME_RE = '([Tt \\t][0-9][0-9]?(:[0-9][0-9]){2})?';
  const FRACTION_RE = '(\\.[0-9]*)?';
  const ZONE_RE = '([ \\t])*(Z|[-+][0-9][0-9]?(:[0-9][0-9])?)?';
  const TIMESTAMP = {
    className: 'number',
    begin: '\\b' + DATE_RE + TIME_RE + FRACTION_RE + ZONE_RE + '\\b'
  };

  const VALUE_CONTAINER = {
    end: ',',
    endsWithParent: true,
    excludeEnd: true,
    keywords: LITERALS,
    relevance: 0
  };
  const OBJECT = {
    begin: /\{/,
    end: /\}/,
    contains: [ VALUE_CONTAINER ],
    illegal: '\\n',
    relevance: 0
  };
  const ARRAY = {
    begin: '\\[',
    end: '\\]',
    contains: [ VALUE_CONTAINER ],
    illegal: '\\n',
    relevance: 0
  };

  const MODES = [
    KEY,
    {
      className: 'meta',
      begin: '^---\\s*$',
      relevance: 10
    },
    { // multi line string
      // WHY: blank-line pieces stay non-capturing so \2 is the indent
      // group `( +)`. Capturing them would make indent \3 and \2 empty,
      // so the block would swallow following keys.
      scope: 'string',
      'on:begin': onlyAtBlockNodeStart,
      begin: regex.concat(
        /[\|>]/, // | or > indicator
        /([1-9][+-]?|[+-][1-9]?)?/, // optional indent / chomp indicators, either order
        /(?:[ \t]+#[^\n]*|[ \t]*)\n/, // end of the header line, optionally a comment
        /(?:[ ]*\n)*/, // leading blank lines
        /( +)/, // indent of the first content line (\2)
        /[^ ][^\n]*\n/, // first non-blank content line
        regex.anyNumberOfTimes(regex.concat(
          regex.anyNumberOfTimes(/[ ]*\n/), // blank lines between content
          /\2[^\n]+\n?/ // same indent; final newline optional
        ))
      )
    },
    { // Ruby/Rails erb
      begin: '<%[%=-]?',
      end: '[%-]?%>',
      subLanguage: 'ruby',
      excludeBegin: true,
      excludeEnd: true,
      relevance: 0
    },
    { // named tags
      className: 'type',
      begin: '!\\w+!' + URI_CHARACTERS
    },
    // https://yaml.org/spec/1.2/spec.html#id2784064
    { // verbatim tags
      className: 'type',
      begin: '!<' + URI_CHARACTERS + ">"
    },
    { // primary tags
      className: 'type',
      begin: '!' + URI_CHARACTERS
    },
    { // secondary tags
      className: 'type',
      begin: '!!' + URI_CHARACTERS
    },
    { // anchor &ref
      scope: 'meta',
      match: regex.concat('&', ANCHOR_NAME_RE),
      'on:begin': onlyAtNodeStart
    },
    { // alias *ref
      scope: 'meta',
      match: regex.concat(/\*/, ANCHOR_NAME_RE),
      'on:begin': onlyAtNodeStart
    },
    { // array listing
      className: 'bullet',
      // TODO: remove |$ hack when we have proper look-ahead support
      begin: '-(?=[ ]|$)',
      relevance: 0
    },
    hljs.HASH_COMMENT_MODE,
    {
      beginKeywords: LITERALS,
      keywords: { literal: LITERALS }
    },
    TIMESTAMP,
    // numbers are any valid C-style number that
    // sit isolated from other words
    {
      className: 'number',
      begin: hljs.C_NUMBER_RE + '\\b',
      relevance: 0
    },
    OBJECT,
    ARRAY,
    SINGLE_QUOTE_STRING,
    STRING
  ];

  const VALUE_MODES = [ ...MODES ];
  VALUE_MODES.pop();
  VALUE_MODES.push(CONTAINER_STRING);
  VALUE_CONTAINER.contains = VALUE_MODES;

  return {
    name: 'YAML',
    case_insensitive: true,
    aliases: [ 'yml' ],
    contains: MODES
  };
}
