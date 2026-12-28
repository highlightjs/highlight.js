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

    // Reverse sweep as a MEMBERSHIP rule: an alias may legitimately be
    // claimed by several grammars (upstream ambiguities — TWO are known as
    // of 2026-12-28: 'ls' claimed by lasso+livescript (map: livescript),
    // 'ml' claimed by ocaml+sml (map: sml); the flat map can only point at
    // one, and both coincide with last-registration-wins runtime order).
    // What must never pass silently: a declared alias the map doesn't point
    // to ANY claimant of (the arduino/'ino' bug class), or a growing
    // collision count. The cap freezes today's disclosed state; resolving
    // the underlying ambiguities is a grammar-content decision for main
    // (follow-up PR candidates), not something this guard blesses quietly.
    it('every grammar-declared alias maps to one of its claiming grammars', function () {
      const claims = new Map();
      for (const name of hljs.listLanguages()) {
        const lang = hljs.getLanguage(name);
        for (const alias of (lang && lang.aliases) || []) {
          if (!claims.has(alias)) claims.set(alias, new Set());
          claims.get(alias).add(name);
        }
      }
      const collisions = [];
      for (const [alias, claimants] of claims) {
        const mapped = aliasMap[alias];
        if (mapped === undefined || !claimants.has(mapped)) {
          throw new Error(`declared alias '${alias}' (claimed by ${[...claimants].join(', ')}) `
            + `is missing or misdirected in generated map (maps to '${mapped}')`);
        }
        if (claimants.size > 1) {
          collisions.push(`${alias} -> claimed by ${[...claimants].sort().join(', ')}; map picks '${mapped}'`);
        }
      }
      if (collisions.length > 2) {
        throw new Error(`alias collisions grew beyond the disclosed known state `
          + `(${collisions.length}): ${collisions.join(' | ')}`);
      }
      if (collisions.length) {
        console.log('aliasMapGuard: disclosed collision(s): ' + collisions.join(' | '));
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