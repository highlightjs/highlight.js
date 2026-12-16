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

      for (const [kind, token] of events) {
        if (token.start.offset === token.end.offset) continue;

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
