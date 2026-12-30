'use strict';

import { hljs } from '../../build/esm/all.js';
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

  it('keeps content aligned with a header on its own line', () => {
    markup('key:\n  |2-\n  next: content\nnext: done\n')
      .should.containEql('<span class="hljs-string">|2-\n  next: content\n</span>'
        + '<span class="hljs-attr">next:</span>');
  });

  it('does not infer parent indentation from a standalone tag and header', () => {
    markup('key:\n    &id !!str |2-\n  next: content\nnext: done\n')
      .should.containEql('<span class="hljs-string">|2-\n  next: content\n</span>');
  });

  it('keeps the next sequence item in an explicit value outside the scalar', () => {
    markup('? key\n: - !!str |-\n  - done\n')
      .should.containEql('<span class="hljs-bullet">-</span> <span class="hljs-string">done</span>');
  });

  it('leaves a sibling outside a nested scalar with its own header line', () => {
    markup('outer:\n  key:\n    |2-\n  next: done\n')
      .should.containEql('<span class="hljs-attr">next:</span>');
  });

  it('looks past a comment above a standalone header in a compact mapping', () => {
    markup('- key:\n    # about the scalar\n    >-\n  next: done\n')
      .should.containEql('<span class="hljs-attr">next:</span>');
  });

  it('leaves the next item outside an empty scalar with a standalone header', () => {
    markup('outer:\n  -\n    |-\n  - done\n')
      .should.containEql('<span class="hljs-bullet">-</span> <span class="hljs-string">done</span>');
  });

  it('keeps scalar content after a long key', () => {
    const key = 'display name ' + ' '.repeat(130) + 'with extra spacing';
    markup(key + ': |-\n  next: content\n')
      .should.containEql('<span class="hljs-string">|-\n  next: content\n</span>');
  });

  it('finds a sibling after a long nested key', () => {
    const key = 'k'.repeat(140);
    markup(`outer:\n  ${key}: |2-\n  next: done\n`)
      .should.containEql('<span class="hljs-attr">next:</span>');
  });
});
