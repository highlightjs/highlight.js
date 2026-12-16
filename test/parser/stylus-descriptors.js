const hljs = require('../../build');

describe('Stylus braced descriptors', () => {
  const tail = '\n$accent = red\n.card\n  color $accent\n  width 10px';
  const strict = code => hljs.highlight(code, { language: 'stylus', ignoreIllegals: false });
  for (const block of [
    '@view-transition { navigation: auto; }',
    '@view-transition// note\n{navigation:auto;types:slide;}',
    '@font-palette-values --brand { base-palette: 1; override-colors: 0 #f00; }'
  ]) {
    it('keeps Stylus eligible after ' + block, () => {
      strict(block + tail).illegal.should.equal(false);
      hljs.highlightAuto(block + tail, [ 'css', 'scss', 'less', 'stylus' ]).language.should.equal('stylus');
    });
  }

  it('does not relax the semicolon rule outside the descriptor block', () => {
    strict('@view-transition { navigation: auto; } unrelated;').illegal.should.equal(true);
    strict('@view-transition// {\nunrelated;').illegal.should.equal(true);
  });
});
