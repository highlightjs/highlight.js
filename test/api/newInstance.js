'use strict';

const hljs   = require('../../build');
const should = require('should');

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
