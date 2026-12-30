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
  // Scopes use brainfuck-meaningful names (pointer, cell, loop, input,
  // output) and are aliased back to the approved highlight.js scope list
  // via scopeAliases below, so the emitted classes stay standard.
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

  // `>` and `<` move the tape pointer one cell right or left.
  const POINTER = {
    scope: 'pointer',
    match: /[<>]/
  };

  // Runs of `+` and `-` increment or decrement the current cell.
  const CELL = {
    scope: 'cell',
    match: /[+-]+/
  };

  // `[` and `]` wrap a loop over the current cell.
  const LOOP = {
    scope: 'loop',
    match: /[\[\]]/
  };

  // `,` reads one byte of input into the current cell.
  const INPUT = {
    scope: 'input',
    match: /,/
  };

  // `.` writes the current cell as one byte of output.
  const OUTPUT = {
    scope: 'output',
    match: /\./
  };

  return {
    name: 'Brainfuck',
    aliases: [ 'bf' ],
    scopeAliases: {
      pointer: 'operator',
      cell: 'operator',
      loop: 'title',
      input: 'string',
      output: 'string'
    },
    contains: [
      COMMENT,
      POINTER,
      CELL,
      LOOP,
      INPUT,
      OUTPUT
    ]
  };
}
