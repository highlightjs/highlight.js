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

  const STRING = hljs.modes.DOUBLE_QUOTED_STRING;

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
    /choose (application|color|file name|file|folder|from list|remote application|URL)/,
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
  // Handler declarations always begin a line (optionally indented);
  // anchoring keeps `on` used as a prepositional label or argument
  // (`myHandler on theItem`) from being scoped as a title. The
  // negative lookahead keeps `on error` keyword-scoped.
  const HANDLER_DECLARATION = {
    match: [
      /^[ \t]*/,
      /on/,
      /[ \t]+/,
      regex.concat(
        regex.negativeLookahead(/error\b/),
        /[a-zA-Z_][a-zA-Z0-9_]*/
      )
    ],
    scope: {
      2: "keyword",
      4: "title.function"
    }
  };

  // A line continued with ¬ is part of the previous logical line, so
  // an `on` or `return` at its start is not a declaration/statement.
  // These guards consume the continuation and scope the keyword as
  // it appears in the continued expression.
  const CONTINUED_ON = {
    match: [/(?:¬[ \t]*\n[ \t]*)+/, /on\b/],
    scope: { 2: "keyword" }
  };
  const CONTINUED_RETURN = {
    match: [/(?:¬[ \t]*\n[ \t]*)+/, /return\b/],
    scope: { 2: "literal" }
  };

  // A `then` continued with ¬ introduces a statement on the next
  // physical line, so its `return` is a statement, not the constant.
  const CONTINUED_THEN_RETURN = {
    match: [/\bthen[ \t]*(?:¬[ \t]*\n[ \t]*)+/, /return\b/],
    scope: { 2: "keyword" }
  };

  // `return` at the start of a statement (line start or after `then`);
  // other occurrences are the predefined text constant, handled by
  // the literal keyword list.
  const RETURN_STATEMENT = {
    scope: "keyword",
    match: /(?<=^[ \t]*|\bthen\s+)return\b/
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
        'return',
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
      CONTINUED_ON,
      CONTINUED_THEN_RETURN,
      CONTINUED_RETURN,
      RETURN_STATEMENT,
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
