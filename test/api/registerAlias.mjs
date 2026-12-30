'use strict';

import { hljs } from "../../build/esm/all.js";

export default function() {
  describe('.registerAliases()', () => {
    it('should get an existing language by alias', () => {
      hljs.registerAliases('jquery', {
        languageName: 'javascript'
      });
      const result = hljs.getLanguage('jquery');

      result.should.be.instanceOf(Object);
    });

    it('should get an existing language by aliases', () => {
      hljs.registerAliases(['jquery', 'jqueryui'], {
        languageName: 'javascript'
      });
      const result = hljs.getLanguage('jquery');

      result.should.be.instanceOf(Object);
    });

    it('should leave the registry untouched when a late alias is rejected', () => {
      const dummy = () => ({ name: '__atomicity_dummy__', contains: [] });
      hljs.registerLanguage('__atomicity_lang__', dummy);
      (() => hljs.registerAliases(['__atomicity_good_alias__', 'BadAlias'], { languageName: '__atomicity_lang__' }))
        .should.throw(TypeError, /lowercase/);
      // the whole promise of all-or-nothing: none of the rejected call's
      // aliases may resolve afterwards (pre-fix, the interleaved validate+
      // write loop left this first alias registered despite the throw)
      (!!hljs.getLanguage('__atomicity_good_alias__')).should.equal(false);
      try { hljs.unregisterLanguage('__atomicity_lang__'); } catch (e) { /* best-effort cleanup */ }
    });

    it('should reject a non-string alias before mutating the registry', () => {
      // assertCanonicalName stringifies its input, so a number used to sail
      // through validation and then die in the write pass at
      // alias.toLowerCase() - leaving earlier aliases registered (partial
      // state). Validation now rejects non-strings up front.
      (() => hljs.registerAliases(['__nonstring_good_alias__', 42], { languageName: 'javascript' }))
        .should.throw(TypeError, /must be a string/);
      (!!hljs.getLanguage('__nonstring_good_alias__')).should.equal(false);
    });
  });
}