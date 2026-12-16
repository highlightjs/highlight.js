/*
Language: Markdown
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
  listItemMarker: 'bullet',
  labelText: 'string',
  resourceDestinationString: 'link',
  referenceString: 'symbol',
  definitionLabelString: 'symbol',
  definitionDestinationString: 'link',
  autolinkProtocol: 'link',
  autolinkEmail: 'link',
  characterReference: 'literal'
};

export default function() {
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
      for (const [kind, token] of events) {
        const scope = SCOPE_MAP[token.type];
        if (!scope) continue;

        if (kind === 'enter') {
          if (token.start.offset > pos) {
            emitter.addText(code.slice(pos, token.start.offset));
            pos = token.start.offset;
          }
          emitter.startScope(scope);
        } else if (kind === 'exit') {
          if (token.end.offset > pos) {
            emitter.addText(code.slice(pos, token.end.offset));
            pos = token.end.offset;
          }
          emitter.endScope();
        }
      }

      if (pos < code.length) {
        emitter.addText(code.slice(pos));
      }
    }
  };
}
