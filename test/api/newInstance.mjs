'use strict';

import { hljs } from "../../build/esm/all.js";
import should from 'should';

export default function() {
  describe('.newInstance()', () => {
    it('should also be available on isolated instances', () => {
      const first = hljs.newInstance();
      should(first.newInstance).be.a.Function();

      const second = first.newInstance();
      should(second.newInstance).be.a.Function();
      second.should.not.equal(first);
      second.listLanguages().should.eql([]);
    });
  });
}