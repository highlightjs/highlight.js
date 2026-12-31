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
  // A node property can start after indentation, a block indicator, a flow
  // indicator, or a tag. Lookbehind keeps the guard in the regex engine.
  const NODE_START_LOOKBEHIND = /(?<=^[ \t]*|[-?:][ \t]+|[[{,][ \t]*|(?:^|[ \t])!\S*[ \t]+)/;

  // A block scalar header `|` or `>` starts a block node: at the start of a
  // line, after `---` at column 0, after `- ` or `? ` indicators there, or
  // after `: ` (itself optionally followed by `- ` or `? `), each optionally
  // followed by tags and anchors. An indented or nested `---` is plain text
  // (`- --- |`). Flow collections can't hold one.
  // Elsewhere it ends a plain scalar: `rating >2`, `why? >2`, `R&D >2`,
  // `rating !flag >2`.
  const BLOCK_HEADER_LOOKBEHIND = /(?<=(?:^(?:---[ \t]+|[ \t]*)(?:[-?][ \t]+)*|:[ \t]+(?:[-?][ \t]+)*)(?:[!&]\S*[ \t]+)*)/;
  const BLOCK_PARENT_LOOKBACK = 128;
  const checkBlockIndent = (match, response) => {
    // The key or list marker may be above a header on its own line.
    // Keep the entire header line, but bound the search on previous lines.
    const lineStart = match.index === 0 ? 0 : match.input.lastIndexOf('\n', match.index - 1) + 1;
    const start = Math.max(0, lineStart - BLOCK_PARENT_LOOKBACK);
    const lines = match.input.slice(start, match.index).split('\n');
    if (start < lineStart && start > 0 && match.input[start - 1] !== '\n') lines.shift();

    while (lines.length) {
      // Append a space so a final list marker is treated like "- |".
      const line = lines.pop().replace(/(?:^|[ \t])#.*/, '') + ' ';
      const prefix = /^[ \t]*(?:[-?:][ \t]+)*/.exec(line)[0];
      // The last marker owns a direct scalar. A compact mapping instead
      // starts at its key, after any preceding list or mapping markers.
      const direct = /^(?:[!&]\S*[ \t]+)*$/.test(line.slice(prefix.length));
      const indent = direct ? prefix.search(/[-?:][ \t]+$/) : prefix.length;
      if (indent < 0) continue;
      if (match[2].length <= indent) response.ignoreMatch();
      return;
    }
  };

  // The bounded KEY run below can also start in the middle of a long plain
  // scalar, so a run of key characters longer than the limit that ends in a
  // colon would otherwise highlight its trailing slice as a key - a misleading
  // suffix scope on invalid YAML. Reject such suffixes: the run of key
  // characters ending at this colon (whatever precedes the match plus the
  // match's own key characters) must fit inside the 1024-character limit.
  // Bounded window probe: T key characters immediately before the match.
  // The window is raw text, so leading indentation counts toward the budget
  // too - a conservative bias of at most an indent's width near the limit.
  const KEY_RUN_CHAR_CLASS = '[\\w*@ :()\\./-]';
  const runProbes = new Map(); // T -> RegExp; <= 1024 immutable entries, safe to share
  const withinImplicitKeyLimit = (match, response) => {
    const keyChars = match[0].length - 1; // the match is the key run plus its colon
    const T = 1025 - keyChars;
    if (match.index < T) return; // not enough room before the match to be too long
    let probe = runProbes.get(T);
    if (!probe) {
      probe = new RegExp('^' + KEY_RUN_CHAR_CLASS + '{' + T + '}$');
      runProbes.set(T, probe);
    }
    if (probe.test(match.input.slice(match.index - T, match.index))) {
      response.ignoreMatch();
    }
  };

  // Define keys as starting with a word character
  // ...containing word chars, spaces, colons, forward-slashes, hyphens and periods
  // ...and ending with a colon followed immediately by a space, tab or newline.
  // The YAML spec allows for much more than this, but this covers most use-cases.
  const KEY = {
    scope: 'attr',
    variants: [
      // added brackets support and special char support
      // Bounded on purpose: YAML caps an implicit key at 1024 characters
      // (spec 1.2.2, sections 7.4.2 and 8.2.2). Unbounded, a long line with no
      // key was rescanned to its end from every word - quadratic in the length
      // of the line. See #4582.
      {
        begin: /[\w*@][\w*@ :()\./-]{0,1023}:(?=[ \t]|$)/,
        'on:begin': withinImplicitKeyLimit
      },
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
    begin: /'/,
    end: /'/,
    contains: [
      {
        match: /''/,
        scope: 'char.escape',
      }
    ]
  };

  const STRING = {
    className: 'string',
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
  };
  const OBJECT = {
    begin: /\{/,
    end: /\}/,
    contains: [ VALUE_CONTAINER ],
    illegal: '\\n',
  };
  const ARRAY = {
    begin: '\\[',
    end: '\\]',
    contains: [ VALUE_CONTAINER ],
    illegal: '\\n',
  };

  const MODES = [
    KEY,
    {
      className: 'meta',
      begin: '^---\\s*$',
    },
    { // multi line string
      // WHY: blank-line pieces stay non-capturing so \2 is the indent
      // group `( +)`. Capturing them would make indent \3 and \2 empty,
      // so the block would swallow following keys.
      scope: 'string',
      'on:begin': checkBlockIndent,
      begin: regex.concat(
        BLOCK_HEADER_LOOKBEHIND,
        /[\|>]/, // | or > indicator
        /([1-9][+-]?|[+-][1-9]?)?/, // optional indent / chomp indicators, either order
        /(?:[ \t]+#[^\n]*|[ \t]*)\n/, // end of the header line, optionally a comment
        /(?:[ ]*\n)*/, // leading blank lines
        /(?=( +)[^ \n])/, // capture the first non-blank line's indent (\2) without backtracking
        /\2[^\n]+\n/,
        /(?:(?: *\n)*(?! *$)\2[^\n]+(?:\n|$))*/ // blank lines followed by an indented content line
      )
    },
    { // Ruby/Rails erb
      begin: '<%[%=-]?',
      end: '[%-]?%>',
      subLanguage: 'ruby',
      excludeBegin: true,
      excludeEnd: true,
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
      match: regex.concat(NODE_START_LOOKBEHIND, '&', ANCHOR_NAME_RE)
    },
    { // alias *ref
      scope: 'meta',
      match: regex.concat(NODE_START_LOOKBEHIND, /\*/, ANCHOR_NAME_RE)
    },
    { // array listing
      className: 'bullet',
      begin: '-(?=[ ]|$)',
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
    },
    OBJECT,
    ARRAY,
    SINGLE_QUOTE_STRING,
    STRING
  ];

  const VALUE_MODES = [ ...MODES ];
  VALUE_MODES.pop(); // STRING
  VALUE_MODES.push(CONTAINER_STRING);
  VALUE_CONTAINER.contains = VALUE_MODES;

  return {
    name: 'YAML',
    case_insensitive: true,
    aliases: [ 'yml' ],
    contains: MODES
  };
}
