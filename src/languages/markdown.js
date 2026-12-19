/*
Language: Markdown
Requires: xml.js
Author: John Crepezzi <john.crepezzi@gmail.com>
Website: https://daringfireball.net/projects/markdown/
Category: common, markup
*/

export default function(hljs) {
  const INLINE_HTML = {
    begin: /<\/?[A-Za-z_]/,
    end: '>',
    subLanguage: 'xml',
    relevance: 0
  };
  const LINE_END = /[\n\r\u2028\u2029]/;

  function findLineEnd(text, start) {
    let end = start;
    while (end < text.length && !LINE_END.test(text[end])) end++;
    return end;
  }

  // Advance across contiguous non-blank blockquote lines (`> ...`).
  function findQuoteEnd(text, start) {
    let end = findLineEnd(text, start);
    while (end < text.length) {
      const next = end + (text[end] === '\r' && text[end + 1] === '\n' ? 2 : 1);
      const nextEnd = findLineEnd(text, next);
      if (!/^ {0,3}>[ \t]*\S/.test(text.slice(next, nextEnd))) break;
      end = nextEnd;
    }
    return end;
  }

  // Bound HTML comments inside headers/blockquotes without O(N^2) rescanning.
  function boundedComment(findEnd) {
    return hljs.COMMENT('<!--', '-->', {
      relevance: 0,
      data: {},
      'on:begin': (match, response) => {
        const { index, input } = match;
        const { data } = response;
        if (
          data.input !== input ||
          index < data.start ||
          index >= data.end ||
          (data.closeIndex !== -1 && index > data.closeIndex)
        ) {
          const end = findEnd(input, index);
          const closeIndex = input.indexOf('-->', index + 4);
          data.input = input;
          data.start = index;
          data.end = end;
          data.closeIndex = closeIndex !== -1 && closeIndex + 3 <= end ? closeIndex : -1;
        }
        if (data.closeIndex === -1) response.ignoreMatch();
      }
    });
  }

  const ESCAPED_BACKSLASH = { match: /\\\\/, relevance: 0 };
  const ESCAPED_COMMENT = { match: /\\<!--/, relevance: 0 };
  const PLAIN_COMMENT_OPENER = { match: /<!--/, relevance: 0 };
  const HTML_COMMENT = hljs.COMMENT('<!--', '-->', { relevance: 0 });
  const HEADER_COMMENT = boundedComment(findLineEnd);
  const BLOCKQUOTE_COMMENT = boundedComment(findQuoteEnd);
  // https://spec.commonmark.org/0.31.2/#thematic-breaks
  // three or more `-`, `*` or `_`, all the same character, optionally
  // separated and followed by spaces or tabs, and nothing else on the line
  const HORIZONTAL_RULE = { match: /^ {0,3}([-*_])[ \t]*(?:\1[ \t]*){2,}$/ };
  const CODE = {
    className: 'code',
    variants: [
      // TODO: fix to allow these to work with sublanguage also
      // Per CommonMark §4.5, a closing fence must be at least as long (>=) as
      // the opening fence; shorter fences inside are content, longer ones close it.
      {
        begin: /(`{3,})(?=[^`])/,
        end: /(`{3,})[ ]*/,
        'on:begin': (m, resp) => { resp.data._beginLen = m[1].length; },
        'on:end': (m, resp) => { if (m[1].length < resp.data._beginLen) resp.ignoreMatch(); }
      },
      {
        begin: /(~{3,})(?=[^~])/,
        end: /(~{3,})[ ]*/,
        'on:begin': (m, resp) => { resp.data._beginLen = m[1].length; },
        'on:end': (m, resp) => { if (m[1].length < resp.data._beginLen) resp.ignoreMatch(); }
      },
      // needed to allow markdown as a sublanguage to work
      {
        begin: '```',
        end: '```+[ ]*$'
      },
      {
        begin: '~~~',
        end: '~~~+[ ]*$'
      },
      { begin: '`.+?`' },
      {
        begin: '(?=^( {4}|\\t))',
        // use contains to gobble up multiple lines to allow the block to be whatever size
        // but only have a single open/close tag vs one per line
        contains: [
          {
            begin: '^( {4}|\\t)',
            end: '(\\n)$'
          }
        ],
        relevance: 0
      }
    ]
  };
  const LIST = {
    className: 'bullet',
    begin: '^[ \t]*([*+-]|(\\d+\\.))(?=\\s+)',
    end: '\\s+',
    excludeEnd: true
  };
  const LINK_REFERENCE = {
    begin: /^\[[^\n]+\]:/,
    returnBegin: true,
    contains: [
      {
        className: 'symbol',
        begin: /\[/,
        end: /\]/,
        excludeBegin: true,
        excludeEnd: true
      },
      {
        className: 'link',
        begin: /:\s*/,
        end: /$/,
        excludeBegin: true
      }
    ]
  };
  // The modes below consume the actual link. To decide whether to enter
  // them, scan once per line for the last complete separator of each kind.
  // Every earlier opening bracket can reuse those positions (#4631).
  const scheme = /(?:(?:data|javascript|mailto):|[A-Za-z][A-Za-z0-9+.-]*:\/\/)/y;
  function scanLinks(text, start) {
    const last = {
      reference: -1,
      absolute: -1,
      relative: -1,
      any: -1
    };
    const pending = Object.assign({}, last);
    let end = start;
    for (; end < text.length && !/[\n\r\u2028\u2029]/.test(text[end]); end++) {
      if (text[end] === ']') {
        last.reference = pending.reference;
        if (text[end + 1] === '[') pending.reference = end;
        if (text[end + 1] !== '(') continue;
        pending.any = end;
        scheme.lastIndex = end + 2;
        if (scheme.test(text)) pending.absolute = end;
        if (/[./?&#]/.test(text[end + 2])) pending.relative = end;
      } else if (text[end] === ')') {
        last.any = pending.any;
        last.absolute = pending.absolute;
        last.relative = pending.relative;
      }
    }
    return {
      start,
      end,
      last
    };
  }

  // Variants share mode data. Compiled modes outlive a highlight call, so
  // positions are valid only for the same input and scanned line.
  const linkData = {};
  function linkVariant(kind, relevance) {
    return {
      data: linkData,
      begin: /\[/,
      relevance,
      'on:begin': (match, response) => {
        const { index } = match;
        const { data } = response;
        if (data.input !== match.input || index < data.line.start || index >= data.line.end) {
          data.line = scanLinks(match.input, index);
          data.input = match.input;
        }
        const { last } = data.line;
        // Only the catch-all variant accepts empty text.
        if (last[kind] < index + (kind === 'any' ? 1 : 2)) response.ignoreMatch();
      }
    };
  }

  // Keep the resumed matcher at this position when all variants decline.
  const PLAIN_BRACKET = {
    match: /\[/,
    relevance: 0
  };
  const LINK = {
    variants: [
      linkVariant('reference', 0),
      linkVariant('absolute', 2),
      linkVariant('relative', 1),
      linkVariant('any', 0)
    ],
    returnBegin: true,
    contains: [
      // empty strings for alt or link text
      { match: /\[(?=\])/ },
      {
        className: 'string',
        relevance: 0,
        begin: '\\[',
        end: '\\]',
        excludeBegin: true,
        returnEnd: true
      },
      {
        className: 'link',
        relevance: 0,
        begin: '\\]\\(',
        end: '\\)',
        excludeBegin: true,
        excludeEnd: true
      },
      {
        className: 'symbol',
        relevance: 0,
        begin: '\\]\\[',
        end: '\\]',
        excludeBegin: true,
        excludeEnd: true
      }
    ]
  };
  const BOLD = {
    className: 'strong',
    contains: [], // defined later
    variants: [
      {
        begin: /_{2}(?!\s)/,
        end: /_{2}/
      },
      {
        begin: /\*{2}(?!\s)/,
        end: /\*{2}/
      }
    ]
  };
  const ITALIC = {
    className: 'emphasis',
    contains: [], // defined later
    variants: [
      {
        begin: /\*(?![*\s])/,
        end: /\*/
      },
      {
        begin: /_(?![_\s])/,
        end: /_/,
        relevance: 0
      }
    ]
  };

  const INLINE_CODE = {
    scope: 'code',
    match: /`.+?`/
  };

  // 3 level deep nesting is not allowed because it would create confusion
  // in cases like `***testing***` because where we don't know if the last
  // `***` is starting a new bold/italic or finishing the last one
  const BOLD_WITHOUT_ITALIC = hljs.inherit(BOLD, { contains: [] });
  const ITALIC_WITHOUT_BOLD = hljs.inherit(ITALIC, { contains: [] });
  BOLD.contains.push(ITALIC_WITHOUT_BOLD);
  ITALIC.contains.push(BOLD_WITHOUT_ITALIC);

  let CONTAINABLE = [
    INLINE_CODE,
    INLINE_HTML,
    ESCAPED_BACKSLASH,
    ESCAPED_COMMENT,
    HTML_COMMENT,
    LINK,
    PLAIN_BRACKET
  ];

  [
    BOLD,
    ITALIC,
    BOLD_WITHOUT_ITALIC,
    ITALIC_WITHOUT_BOLD
  ].forEach(m => {
    m.contains = m.contains.concat(CONTAINABLE);
  });

  CONTAINABLE = CONTAINABLE.concat(BOLD, ITALIC);

  function containableWithComment(commentMode) {
    const idx = CONTAINABLE.indexOf(HTML_COMMENT);
    return [
      ...CONTAINABLE.slice(0, idx),
      commentMode,
      PLAIN_COMMENT_OPENER,
      ...CONTAINABLE.slice(idx + 1)
    ];
  }

  const HEADER_CONTAINABLE = containableWithComment(HEADER_COMMENT);
  const BLOCKQUOTE_CONTAINABLE = containableWithComment(BLOCKQUOTE_COMMENT);

  const HEADER = {
    className: 'section',
    variants: [
      {
        begin: '^#{1,6}',
        end: '$',
        contains: HEADER_CONTAINABLE
      },
      {
        begin: '(?=^.+?\\n[=-]{2,}$)',
        contains: [
          { begin: '^[=-]*$' },
          {
            begin: '^',
            end: "\\n",
            contains: HEADER_CONTAINABLE
          }
        ]
      }
    ]
  };

  const BLOCKQUOTE = {
    className: 'quote',
    begin: '^>\\s+',
    contains: BLOCKQUOTE_CONTAINABLE,
    end: '$'
  };

  const ENTITY = {
    // https://spec.commonmark.org/0.31.2/#entity-references
    scope: 'literal',
    match: /&([a-zA-Z0-9]+|#[0-9]{1,7}|#[Xx][0-9a-fA-F]{1,6});/
  };

  return {
    name: 'Markdown',
    aliases: [
      'md',
      'mkdown',
      'mkd'
    ],
    contains: [
      HEADER,
      INLINE_HTML,
      ESCAPED_BACKSLASH,
      ESCAPED_COMMENT,
      HTML_COMMENT,
      LIST,
      // must come before BOLD/ITALIC so that a `***` or `___` thematic break
      // isn't mistaken for the start of bold text
      HORIZONTAL_RULE,
      BOLD,
      ITALIC,
      BLOCKQUOTE,
      CODE,
      LINK,
      LINK_REFERENCE,
      PLAIN_BRACKET,
      ENTITY
    ]
  };
}
