import assert from 'node:assert/strict';
import { hljs } from '../../build/esm/all.js';

export default function() {
  it('shares context within one parse tree and isolates top-level parses', () => {
    const instance = hljs.newInstance();
    const beginMatches = [];
    const endMatches = [];
    const childMatches = [];

    instance.registerLanguage('context-parent', () => ({
      contains: [{
        begin: /\[/,
        end: /\]/,
        excludeBegin: true,
        excludeEnd: true,
        subLanguage: 'context-child',
        'on:begin': match => beginMatches.push(match),
        'on:end': match => endMatches.push(match)
      }]
    }));
    instance.registerLanguage('context-child', () => ({
      contains: [{
        match: /word/,
        'on:begin': match => childMatches.push(match)
      }]
    }));

    for (let parse = 0; parse < 2; parse++) {
      instance.highlight('[word]', { language: 'context-parent' });
    }

    assert.equal(beginMatches.length, 2);
    assert.equal(endMatches.length, 2);
    assert.equal(childMatches.length, 2);
    for (let parse = 0; parse < 2; parse++) {
      const begin = beginMatches[parse];
      const end = endMatches[parse];
      const context = begin._priv_context;

      assert.notStrictEqual(begin, end);
      assert.ok(context && typeof context === 'object');
      assert.strictEqual(end._priv_context, context);
      assert.strictEqual(childMatches[parse]._priv_context, context);
    }
    assert.notStrictEqual(beginMatches[0]._priv_context, beginMatches[1]._priv_context);
    assert.equal('_priv_context' in instance, false);
  });

  it('keeps context on on:end reached through endsWithParent', () => {
    const instance = hljs.newInstance();
    const beginMatches = [];
    const endMatches = [];

    instance.registerLanguage('context-inherit', () => ({
      contains: [{
        begin: /\[/,
        end: /\]/,
        contains: [{
          begin: /\{/,
          end: /\}/,
          endsWithParent: true
        }],
        'on:begin': match => beginMatches.push(match),
        'on:end': match => endMatches.push(match)
      }]
    }));

    instance.highlight('[{x]', { language: 'context-inherit' });

    assert.equal(beginMatches.length, 1);
    assert.equal(endMatches.length, 1);
    assert.ok(beginMatches[0]._priv_context && typeof beginMatches[0]._priv_context === 'object');
    assert.strictEqual(endMatches[0]._priv_context, beginMatches[0]._priv_context);
  });
}
