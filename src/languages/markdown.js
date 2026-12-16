/*
Language: Markdown
Requires: xml.js
Author: John Crepezzi <john.crepezzi@gmail.com>
Website: https://daringfireball.net/projects/markdown/
Category: common, markup
*/

import { parse, preprocess, postprocess } from 'micromark';

const SCOPE_MAP = {
  atxHeading: 'section',
  setextHeading: 'section',
  strong: 'strong',
  emphasis: 'emphasis',
  codeText: 'code',
  codeFenced: 'code',
  codeIndented: 'code',
  blockQuote: 'quote',
  labelText: 'string',
  resourceDestinationString: 'link',
  referenceString: 'symbol',
  definitionLabelString: 'symbol',
  definitionDestinationString: 'link',
  autolinkProtocol: 'link',
  autolinkEmail: 'link',
  characterReference: 'literal'
};

export default function(hljs) {
  return {
    name: 'Markdown',
    aliases: [
      'md',
      'mkdown',
      'mkd'
    ],
    __emitTokens(code, emitter) {
      const chunks = preprocess()(code, undefined, true);
      const events = postprocess(parse().document().write(chunks));

      let pos = 0;
      const flush = (to) => {
        if (to > pos) {
          emitter.addText(code.slice(pos, to));
          pos = to;
        }
      };

      let fencedLang = null;
      let fencedBodyStart = -1;
      const emitFencedBody = (bodyEnd) => {
        if (!fencedLang || fencedBodyStart === -1) return;
        if (bodyEnd > fencedBodyStart) {
          flush(fencedBodyStart);
          const slice = code.slice(fencedBodyStart, bodyEnd);
          const res = hljs.highlight(slice, { language: fencedLang, ignoreIllegals: true });
          emitter.__addSublanguage(res._emitter, fencedLang);
          pos = bodyEnd;
        }
        fencedLang = null;
        fencedBodyStart = -1;
      };

      for (const [kind, token] of events) {
        if (token.start.offset === token.end.offset) continue;

        if (token.type === 'codeFenced') {
          if (kind === 'enter') {
            fencedLang = null;
            fencedBodyStart = -1;
          } else {
            emitFencedBody(token.end.offset);
          }
        } else if (token.type === 'codeFencedFenceInfo' && kind === 'exit') {
          const lang = code.slice(token.start.offset, token.end.offset);
          if (hljs.getLanguage(lang)) fencedLang = lang;
        } else if (token.type === 'codeFencedFence') {
          if (kind === 'exit' && fencedLang && fencedBodyStart === -1) {
            let start = token.end.offset;
            if (code[start] === '\r' && code[start + 1] === '\n') start += 2;
            else if (code[start] === '\n') start += 1;
            fencedBodyStart = start;
          } else if (kind === 'enter' && fencedLang && fencedBodyStart !== -1) {
            emitFencedBody(token.start.offset);
          }
        }

        if ((token.type === 'htmlFlow' || token.type === 'htmlText') && kind === 'enter') {
          if (hljs.getLanguage('xml')) {
            flush(token.start.offset);
            const slice = code.slice(token.start.offset, token.end.offset);
            const res = hljs.highlight(slice, { language: 'xml', ignoreIllegals: true });
            emitter.__addSublanguage(res._emitter, 'xml');
            pos = token.end.offset;
          }
          continue;
        }

        if (token.type === 'listItemPrefix' && kind === 'enter') {
          flush(token.start.offset);
          emitter.startScope('bullet');
          continue;
        }
        if (token.type === 'listItemMarker' && kind === 'exit') {
          flush(token.end.offset);
          emitter.endScope();
          continue;
        }

        const scope = SCOPE_MAP[token.type];
        if (!scope) continue;

        if (kind === 'enter') {
          flush(token.start.offset);
          emitter.startScope(scope);
        } else if (kind === 'exit') {
          flush(token.end.offset);
          emitter.endScope();
        }
      }

      flush(code.length);
    }
  };
}
