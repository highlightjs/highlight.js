/*
Language: Brainfuck
Website: https://esolangs.org/wiki/Brainfuck
Category: toy
*/

/** @type LanguageFn */
export default function(hljs) {
  // Brainfuck is almost entirely punctuation, so anything that is not one of
  // its eight commands counts as prose and is scoped as a comment. Core has
  // already normalized line endings to \n (#3298), so these classes match \n
  // only and never \r.
  //
  // The pointer moves `>` and `<` are deliberately left unscoped: no
  // documented highlight.js scope fits them convincingly (see
  // docs/scope-reference.rst — operator/symbol/meta were each considered).
  const COMMENT = hljs.COMMENT(
    /[^\[\]\.,\+\-<> \n]/,
    /[\[\]\.,\+\-<> \n]/,
    {
      contains: [
        {
          match: /[ ]+[^\[\]\.,\+\-<> \n]/
        }
      ],
      returnEnd: true
    }
  );

  // "[" and "]" wrap a conditional loop.
  const LOOP_BRACKETS = {
    scope: 'title',
    match: /[\[\]]/
  };

  // "." writes the current cell, "," reads one.
  const INPUT_OUTPUT = {
    scope: 'string',
    match: /[.,]/
  };

  // Runs of "+" and "-" adjust the current cell. (">" and "<" are not matched
  // by any mode and stay unscoped, exactly as in the base grammar.)
  const LITERAL = {
    scope: 'literal',
    match: /[+-]+/
  };

  return {
    name: 'Brainfuck',
    aliases: [ 'bf' ],
    contains: [
      COMMENT,
      LOOP_BRACKETS,
      INPUT_OUTPUT,
      LITERAL
    ]
  };
}
