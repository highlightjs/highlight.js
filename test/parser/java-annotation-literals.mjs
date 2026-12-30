import assert from 'node:assert/strict';
import { hljs } from '../../build/esm/all.js';

export default function() {
  const cases = [
    ['a closing parenthesis in a string', '@Name("one ) two")'],
    ['an opening parenthesis in a string', '@Name("one ( two")'],
    ['an escaped quote before a parenthesis', String.raw`@Name("one \" ) two")`],
    ['an apostrophe in a block comment', '@Name(/* don\'t translate */ "ID")'],
    ['a quote in a line comment', '@Name(// " is reserved\n    "ID")'],
    ['a parenthesis in a comment', '@Name("ID" /* closing ) */)'],
    ['a character literal', "@Delimiter(')')"],
    ['a text block', '@Name("""\n    one " ) two (\n    """)'],
    ['an escaped text block delimiter', '@Name("""\n    \\""" ) still inside\n    """)'],
    ['nested annotation arguments', '@Names({@Name("one ("), @Name("two )")})']
  ];

  const escape = x => x.replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;'
  })[c]);

  function containsAnnotation(html, annotation) {
    const escaped = escape(annotation);
    return [...html.matchAll(/<span class="hljs-meta(?: annotation_)?">([^]*?)<\/span>/g)]
      .some(match => match[1] === escaped);
  }

  for (const [name, annotation] of cases) {
    it('keeps ' + name + ' inside the annotation', () => {
      const code = 'class Repro {\n  ' + annotation + '\n  void first() {}\n  void second() {}\n}';
      const html = hljs.highlight(code, { language: 'java' }).value;
      assert.ok(containsAnnotation(html, annotation));
      assert.ok(html.includes('<span class="hljs-title function_">first</span>'));
      assert.ok(html.includes('<span class="hljs-title function_">second</span>'));
    });
  }

  it('does not close the enclosing parameter list', () => {
    const html = hljs.highlight(
      'class Repro { void test(@Name(")") int value) {} }',
      { language: 'java' }
    ).value;
    assert.ok(containsAnnotation(html, '@Name(")")'));
    assert.match(html, /<\/span> <span class="hljs-type">int<\/span> value\)<\/span>/);
  });
}
