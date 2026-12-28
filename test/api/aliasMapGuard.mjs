'use strict';

// Internal-hygiene guard recorded with decision 2 (2026-12-28): the catalog
// stays name-shaped (NO aliases field), aliases stay core/runtime-resolved.
// This reconciles the GENERATED alias map (src/lib/grammar_aliases.js, built
// by tools/esm/build_alias_map.js) against RUNTIME truth (the eager-all
// registry) in both directions, so phantom entries from the generator's
// raw-source regex scan—or missing declarations—cannot drift silently.

import aliasMap from '../../src/lib/grammar_aliases.js';
import { hljs } from '../../build/esm/all.js';

export default function () {
  describe('alias map integrity', function () {
    const trueAliases = Object.entries(aliasMap)
      .filter(([alias, canonical]) => alias !== canonical);

    it('covers a meaningful alias population', function () {
      // Sanity floor: proves the generator produced a real map, not a stub.
      trueAliases.length.should.be.above(50);
    });

    it('every generated true alias resolves to the same registry object as its canonical', function () {
      for (const [alias, canonical] of trueAliases) {
        const byAlias = hljs.getLanguage(alias);
        const byCanonical = hljs.getLanguage(canonical);
        should.exist(byAlias, `generated alias '${alias}' -> '${canonical}' does not resolve`);
        should.exist(byCanonical, `generated alias target '${canonical}' is not registered`);
        byAlias.should.equal(byCanonical,
          `alias '${alias}' resolves elsewhere than canonical '${canonical}'`);
      }
    });

    it('every grammar-declared alias appears in the generated map pointing at its grammar', function () {
      for (const name of hljs.listLanguages()) {
        const lang = hljs.getLanguage(name);
        const declared = (lang && lang.aliases) || [];
        for (const alias of declared) {
          should.equal(aliasMap[alias], name,
            `declared alias '${alias}' on '${name}' missing or misdirected in generated map`);
        }
      }
    });

    it('spot behavioral equivalence: highlighting through an alias matches canonical', function () {
      const snippet = 'alpha beta gamma;';
      for (const [alias, canonical] of trueAliases.slice(0, 5)) {
        const viaAlias = hljs.highlight(snippet, { language: alias }).value;
        const viaCanonical = hljs.highlight(snippet, { language: canonical }).value;
        viaAlias.should.equal(viaCanonical,
          `alias '${alias}' and canonical '${canonical}' diverge`);
      }
    });
  });
}