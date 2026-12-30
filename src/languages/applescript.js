/*
Language: AppleScript
Authors: Nathan Grigg <nathan@nathanamy.org>, Dr. Drang <drdrang@gmail.com>
Category: scripting
Website: https://developer.apple.com/library/archive/documentation/AppleScript/Conceptual/AppleScriptLangGuide/introduction/ASLR_intro.html
Audit: 2020
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const STRING = hljs.inherit(hljs.modes.QUOTE_STRING, { illegal: null });
  const PARAMS = {
    scope: "params",
    begin: /\(/,
    end: /\)/,
    contains: [
      'self',
      hljs.modes.C_NUMBER,
      STRING
    ]
  };
  const COMMENT_MODE_1 = hljs.modes.COMMENT(/--/, /$/);
  const COMMENT_MODE_2 = hljs.modes.COMMENT(
    /\(\*/,
    /\*\)/,
    { contains: [
      'self', // allow nesting
      COMMENT_MODE_1
    ] }
  );
  const COMMENTS = [
    COMMENT_MODE_1,
    COMMENT_MODE_2,
    hljs.modes.HASH_COMMENT
  ];

  const KEYWORD_PATTERNS = [
    /apart from/,
    /aside from/,
    /instead of/,
    /out of/,
    /greater than/,
    /isn't|(doesn't|does not) (equal|come before|come after|contain)/,
    /(greater|less) than( or equal)?/,
    /(starts?|ends|begins?) with/,
    /contained by/,
    /comes (before|after)/,
    /a (ref|reference)/,
    /POSIX (file|path)/,
    /(date|time) string/,
    /quoted form/
  ];

  const BUILT_IN_PATTERNS = [
    /clipboard info/,
    /the clipboard/,
    /info for/,
    /list (disks|folder)/,
    /mount volume/,
    /path to/,
    /(close|open for) access/,
    /(get|set) eof/,
    /current date/,
    /do shell script/,
    /get volume settings/,
    /random number/,
    /set volume/,
    /system attribute/,
    /system info/,
    /time to GMT/,
    /(load|run|store) script/,
    /scripting components/,
    /ASCII (character|number)/,
    /localized string/,
    /choose (application|color|file|file name|folder|from list|remote application|URL)/,
    /display (alert|dialog)/
  ];

  return {
    name: 'AppleScript',
    aliases: [ 'osascript' ],
    case_insensitive: true,
    keywords: {
      keyword: [
        'about', 'above', 'after', 'against', 'and', 'around', 'as', 'at',
        'back', 'before', 'beginning', 'behind', 'below', 'beneath',
        'beside', 'between', 'but', 'by', 'considering', 'contain',
        'contains', 'continue', 'copy', 'div', 'does', 'eighth', 'else',
        'end', 'equal', 'equals', 'error', 'every', 'exit', 'fifth',
        'first', 'for', 'fourth', 'from', 'front', 'get', 'given',
        'global', 'if', 'ignoring', 'in', 'into', 'is', 'it', 'its',
        'last', 'local', 'me', 'middle', 'mod', 'my', 'ninth', 'not',
        'of', 'on', 'onto', 'or', 'over', 'prop', 'property', 'put',
        'ref', 'reference', 'repeat', 'return', 'returning', 'script',
        'second', 'set', 'seventh', 'since', 'sixth', 'some', 'tell',
        'tenth', 'that', 'the', 'then', 'third', 'through', 'thru',
        'timeout', 'times', 'to', 'transaction', 'try', 'until', 'use',
        'where', 'while', 'whose', 'with', 'without'
      ],
      literal: [
        'AppleScript', 'false', 'linefeed', 'pi', 'quote', 'result',
        'space', 'tab', 'true'
      ],
      built_in: [
        'activate', 'alias', 'application', 'beep', 'boolean', 'character',
        'characters', 'class', 'constant', 'contents', 'count', 'date',
        'day', 'delay', 'file', 'frontmost', 'id', 'integer', 'item',
        'launch', 'length', 'list', 'log', 'month', 'name', 'number',
        'offset', 'paragraph', 'paragraphs', 'read', 'real', 'record',
        'rest', 'reverse', 'round', 'run', 'running', 'say', 'string',
        'summarize', 'text', 'time', 'version', 'weekday', 'word',
        'words', 'write', 'year'
      ]
    },
    contains: [
      STRING,
      hljs.modes.C_NUMBER,
      {
        scope: "built_in",
        match: regex.concat(
          /\b/,
          regex.either(...BUILT_IN_PATTERNS),
          /\b/
        )
      },
      {
        scope: "literal",
        match: /\b(text item delimiters|current application|missing value)\b/
      },
      {
        scope: "keyword",
        match: regex.concat(
          /\b/,
          regex.either(...KEYWORD_PATTERNS),
          /\b/
        )
      },
      {
        beginKeywords: 'on',
        illegal: /[${=;\n]/,
        contains: [
          hljs.modes.UNDERSCORE_TITLE,
          PARAMS
        ]
      },
      ...COMMENTS
    ]
  };
}
