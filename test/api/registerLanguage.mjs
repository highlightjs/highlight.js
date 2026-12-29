'use strict';

import { hljs } from "../../build/esm/all.js";

// Registry invariant: identifiers are strictly lowercase on the write side.
// Mixed-case registrations store a grammar under a spelling no lookup can
// reach (#4827), so the write side throws instead. Reads stay case-
// insensitive; see getLanguage.mjs for that contract.
export default function() {
  describe('.registerLanguage() name invariants', () => {
    const dummy = () => ({ name: '__guard_dummy__', contains: [] });

    it('should reject a mixed-case name', () => {
      (() => hljs.registerLanguage('MyLang', dummy)).should.throw(TypeError, /lowercase/);
    });

    it('should accept the lowercase form and resolve it back case-insensitively', () => {
      hljs.registerLanguage('__guard_dummy__', dummy);
      try {
        (!!hljs.getLanguage('__guard_dummy__')).should.equal(true);
        (!!hljs.getLanguage('__GUARD_DUMMY__')).should.equal(true);
      } finally {
        hljs.unregisterLanguage('__guard_dummy__');
      }
    });

    it('should reject mixed-case alias and languageName inputs', () => {
      (() => hljs.registerAliases(['okAlias'], { languageName: 'MyLang' })).should.throw(TypeError, /lowercase/);
      (() => hljs.registerAliases(['BadAlias'], { languageName: '__guard_dummy2__' })).should.throw(TypeError, /lowercase/);
      try { hljs.unregisterLanguage('__guard_dummy2__'); } catch (e) { /* best-effort cleanup */ }
    });

    it('should reject mixed-case unregister targets', () => {
      (() => hljs.unregisterLanguage('MyLang')).should.throw(TypeError, /lowercase/);
    });
  });
}
