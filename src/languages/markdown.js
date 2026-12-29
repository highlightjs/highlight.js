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
      // Micromark's preprocess() drops a single leading BOM internally but
      // reports token offsets against the original string, so keeping the BOM
      // in `code` shifted every slice boundary by one character (#4691
      // review, pv2cpa). Strip it before parsing and emit it once as plain
      // text so no byte is lost. Cores that normalize input already leave no
      // BOM here, making this a harmless no-op there.
      if (code.charCodeAt(0) === 0xFEFF) {
        emitter.addText('\uFEFF');
        code = code.slice(1);
      }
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
      // source ranges of the codeFlowValue chunks inside the current fence body
      let bodySegs = [];

      // Highlight the fence body from micromark's PARSED content, not a raw
      // source slice: inside lists/quotes the raw slice still carries the
      // container's structural whitespace (list indent, "> " prefix), whose
      // leading spaces defeat line-anchored rules in the sub-language (e.g.
      // diff's ^[-+] never matches "  -old"). Instead we rebuild the logical
      // (dedented) body from the codeFlowValue chunks, highlight that as one
      // block, then map each scoped range back onto its original source
      // position. Structural whitespace between chunks is flushed as plain
      // text, so every source byte is still emitted exactly once.
      // Review finding: pv2cpa on #4691, 2026-12-16.
      const emitMappedBody = (logical, segs) => {
        const res = hljs.highlight(logical, { language: fencedLang, ignoreIllegals: true });

        // flatten the result tree into ordered text leaves with their scope paths
        const leaves = [];
        let total = 0;
        const walk = (node, path) => {
          if (typeof node === 'string') {
            leaves.push({ start: total, end: total + node.length, path });
            total += node.length;
            return;
          }
          const next = node.scope ? [...path, node.scope] : path;
          for (const child of node.children || []) walk(child, next);
        };
        walk(res._emitter.root, [`language:${fencedLang}`]);
        if (total !== logical.length) return false;

        // split each leaf's logical range at chunk boundaries; separators
        // (the "\n" we joined with, plus any structural runs) map to nothing
        // and are skipped here - flush() covers them as plain text
        const portions = [];
        for (const leaf of leaves) {
          for (let i = 0; i < segs.length; i++) {
            const lo = Math.max(leaf.start, segs[i].logicalStart);
            const hi = Math.min(leaf.end, segs[i].logicalEnd);
            if (hi > lo) {
              portions.push({
                srcStart: segs[i].start + (lo - segs[i].logicalStart),
                srcEnd: segs[i].start + (hi - segs[i].logicalStart),
                path: leaf.path
              });
            }
          }
        }

        // replay left-to-right; close every scope we opened before flushing a
        // structural gap, so container whitespace never lands inside a styled
        // range, then reopen the target path for the portion's text
        let cur = [];
        for (const p of portions) {
          if (p.srcEnd <= p.srcStart) continue;
          while (cur.length) { emitter.endScope(); cur.pop(); }
          if (p.srcStart > pos) flush(p.srcStart);
          for (const s of p.path) { emitter.startScope(s); cur.push(s); }
          emitter.addText(code.slice(p.srcStart, p.srcEnd));
          pos = p.srcEnd;
        }
        while (cur.length) { emitter.endScope(); cur.pop(); }
        return true;
      };

      const emitFencedBody = (bodyEnd) => {
        if (!fencedLang || fencedBodyStart === -1) return;
        if (bodyEnd > fencedBodyStart) {
          const segs = [];
          let logical = '';
          for (const s of bodySegs) {
            if (logical) logical += '\n';
            logical += code.slice(s.start, s.end);
            segs.push({ start: s.start, end: s.end, logicalStart: logical.length - (s.end - s.start), logicalEnd: logical.length });
          }
          // A plain top-level fence needs no remapping: every gap between
          // parsed content chunks is then just the line ending itself. Only
          // container-nested fences (list indent, quote prefix) carry extra
          // structural whitespace into those gaps, and only those take the
          // value-mapping path below.
          let structural = false;
          let cursor = fencedBodyStart;
          for (const s of bodySegs) {
            const gap = code.slice(cursor, s.start);
            if (gap !== '' && gap !== '\n' && gap !== '\r\n') { structural = true; break; }
            cursor = s.end;
          }
          if (!structural) {
            const tail = code.slice(cursor, bodyEnd);
            structural = !(tail === '' || tail === '\n' || tail === '\r\n');
          }
          const mapped = segs.length > 0 && structural && emitMappedBody(logical, segs);
          if (mapped) {
            // cover whatever structural text remains before the closing fence
            flush(bodyEnd);
          } else {
            // fallback: previous raw-slice behavior if mapping did not tile
            flush(fencedBodyStart);
            const slice = code.slice(fencedBodyStart, bodyEnd);
            const res = hljs.highlight(slice, { language: fencedLang, ignoreIllegals: true });
            emitter.__addSublanguage(res._emitter, fencedLang);
            pos = bodyEnd;
          }
        }
        fencedLang = null;
        fencedBodyStart = -1;
        bodySegs = [];
      };

      for (const [kind, token] of events) {
        if (token.start.offset === token.end.offset) continue;

        if (token.type === 'codeFenced') {
          if (kind === 'enter') {
            fencedLang = null;
            fencedBodyStart = -1;
            bodySegs = [];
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
        } else if (token.type === 'codeFlowValue' && kind === 'enter' && fencedBodyStart !== -1) {
          // one dedented content line of the current fence body
          bodySegs.push({ start: token.start.offset, end: token.end.offset });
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
