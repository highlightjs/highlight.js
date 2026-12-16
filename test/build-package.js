'use strict';

const assert = require('node:assert/strict');
const { buildPackageJSON } = require('../tools/build_node.js');

describe('build package metadata', () => {
  it('isolates changes made by one target from later builds', () => {
    const original = { ...require('../package.json') };
    const cdn = buildPackageJSON({ esm: true });
    cdn.name = '@highlightjs/cdn-assets';
    delete cdn.main;
    delete cdn.types;

    const node = buildPackageJSON({ esm: true });
    assert.equal(node.name, original.name);
    assert.equal(node.main, original.main);
    assert.equal(node.types, original.types);
    assert.equal(node.exports['.'].import, './es/index.js');
    assert.deepEqual(buildPackageJSON({ esm: false }), original);
    assert.deepEqual(require('../package.json'), original);
  });
});
