'use strict';

const hljs = require('../../build');
const markup = text => hljs.highlight(text, { language: 'yaml' }).value;

describe('YAML empty block scalars', () => {
  for (const [description, source] of [
    ['a sibling mapping key', 'outer:\n  value: |2-\n  next: done\n'],
    ['an ancestor mapping key', 'outer:\n  nested:\n    value: >-\n  next: done\n'],
    ['a sibling in a compact mapping', '- value: >-2\n  next: done\n'],
    ['a top-level key after a spaces-only line', 'value: |2-\n  \nnext: done\n']
  ]) {
    it('leaves ' + description + ' outside the scalar', () => {
      markup(source).should.containEql('<span class="hljs-attr">next:</span>');
    });
  }

  it('leaves the next item of a compact sequence outside the scalar', () => {
    markup('- - |2-\n  - done\n')
      .should.containEql('<span class="hljs-bullet">-</span> <span class="hljs-string">done</span>');
  });

  it('keeps indented content in a compact mapping', () => {
    markup('- value: |2-\n    next: content\n  next: done\n')
      .should.containEql('<span class="hljs-string">|2-\n    next: content\n</span>'
        + '  <span class="hljs-attr">next:</span>');
  });

  it('keeps indented content in a sequence scalar with a tag', () => {
    markup('- !!str |-\n next: content\n- done\n')
      .should.containEql('<span class="hljs-string">|-\n next: content\n</span>'
        + '<span class="hljs-bullet">-</span>');
  });

  it('does not infer indentation from a clipped key prefix', () => {
    const key = 'display name ' + ' '.repeat(130) + 'with extra spacing';
    markup(key + ': |-\n  next: content\n')
      .should.containEql('<span class="hljs-string">|-\n  next: content\n</span>');
  });
});
