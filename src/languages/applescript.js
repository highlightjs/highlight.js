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

  // Strings cannot span lines in AppleScript; QUOTE_STRING's illegal rule
  // would flag that, so the inherited copy drops it.
  const STRING = hljs.inherit(hljs.modes.QUOTE_STRING, { illegal: null });

  const LINE_COMMENT = hljs.modes.COMMENT(/--/, /$/);
  const BLOCK_COMMENT = hljs.modes.COMMENT(
    /\(\*/,
    /\*\)/,
    { contains: [
      'self', // allow nesting
      LINE_COMMENT
    ] }
  );
  const COMMENTS = [
    LINE_COMMENT,
    BLOCK_COMMENT,
    hljs.modes.HASH_COMMENT
  ];

  // Multi-word operators and parameter labels (AppleScript Language Guide,
  // Table 1-1): "apart from", "aside from", "instead of", "out of".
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

  const BUILT_IN_COMMAND = {
    scope: "built_in",
    match: regex.concat(
      /\b/,
      regex.either(...BUILT_IN_PATTERNS),
      /\b/
    )
  };

  const LITERAL_PHRASE = {
    scope: "literal",
    match: /\b(text item delimiters|current application|missing value)\b/
  };

  const KEYWORD_PHRASE = {
    scope: "keyword",
    match: regex.concat(
      /\b/,
      regex.either(...KEYWORD_PATTERNS),
      /\b/
    )
  };

  // Handler declaration: `on name`. Multi-match scopes the keyword and
  // the handler name separately. The negative lookahead keeps `on error`
  // (error-handling clause, not a handler) keyword-scoped.
  const HANDLER_DECLARATION = {
    match: [
      /\bon\b/,
      /\s+/,
      regex.concat(
        regex.negativeLookahead(/error\b/),
        /[a-zA-Z_][a-zA-Z0-9_]*/
      )
    ],
    scope: {
      1: "keyword",
      3: "title"
    }
  };

  return {
    name: 'AppleScript',
    aliases: [ 'osascript' ],
    case_insensitive: true,
    keywords: {
      keyword: [
        'about',
        'above',
        'after',
        'against',
        'and',
        'around',
        'as',
        'at',
        'back',
        'before',
        'beginning',
        'behind',
        'below',
        'beneath',
        'beside',
        'between',
        'but',
        'by',
        'considering',
        'contain',
        'contains',
        'continue',
        'copy',
        'div',
        'does',
        'eighth',
        'else',
        'end',
        'equal',
        'equals',
        'error',
        'every',
        'exit',
        'fifth',
        'first',
        'for',
        'fourth',
        'from',
        'front',
        'get',
        'given',
        'global',
        'if',
        'ignoring',
        'in',
        'into',
        'is',
        'it',
        'its',
        'last',
        'local',
        'me',
        'middle',
        'mod',
        'my',
        'ninth',
        'not',
        'of',
        'on',
        'onto',
        'or',
        'over',
        'prop',
        'property',
        'put',
        'ref',
        'reference',
        'repeat',
        'return',
        'returning',
        'script',
        'second',
        'set',
        'seventh',
        'since',
        'sixth',
        'some',
        'tell',
        'tenth',
        'that',
        'the',
        'then',
        'third',
        'through',
        'thru',
        'timeout',
        'times',
        'to',
        'transaction',
        'try',
        'until',
        'use',
        'where',
        'while',
        'whose',
        'with',
        'without'
      ],
      literal: [
        'AppleScript',
        'false',
        'linefeed',
        'pi',
        'quote',
        'result',
        'space',
        'tab',
        'true'
      ],
      built_in: [
        'activate',
        'alias',
        'application',
        'beep',
        'boolean',
        'character',
        'characters',
        'class',
        'constant',
        'contents',
        'count',
        'date',
        'day',
        'delay',
        'file',
        'frontmost',
        'id',
        'integer',
        'item',
        'launch',
        'length',
        'list',
        'log',
        'month',
        'name',
        'number',
        'offset',
        'paragraph',
        'paragraphs',
        'read',
        'real',
        'record',
        'rest',
        'reverse',
        'round',
        'run',
        'running',
        'say',
        'string',
        'summarize',
        'text',
        'time',
        'version',
        'weekday',
        'word',
        'words',
        'write',
        'year'
      ]
    },
    contains: [
      STRING,
      hljs.modes.C_NUMBER,
      BUILT_IN_COMMAND,
      LITERAL_PHRASE,
      KEYWORD_PHRASE,
      HANDLER_DECLARATION,
      ...COMMENTS
    ]
  };
}