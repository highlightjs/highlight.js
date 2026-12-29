import { hljs } from "../../build/esm/all.js";

export default function() {
  const tail = '\n$accent = red\n.card\n  color $accent\n  width 10px';
  // v12 no longer surfaces illegal matches through the result's .illegal
  // flag (22c76f70 made it always false), so these inputs carry no .illegal
  // signal — the old semicolon-rule assertions became trivially true. What
  // these verify now is
  // that the grammar still parses descriptor/at-rule blocks followed by
  // Stylus code without throwing or producing empty output.
  const strict = code => hljs.highlight(code, { language: 'stylus' });
  for (const block of [
    '@view-transition { navigation: auto; }',
    '@view-transition// note\n{navigation:auto;types:slide;}',
    '@font-palette-values --brand { base-palette: 1; override-colors: 0 #f00; }'
  ]) {
    it('parses Stylus after ' + block, () => {
      const result = strict(block + tail);
      result.language.should.equal('stylus');
      result.value.length.should.be.above(0);
    });
  }
}