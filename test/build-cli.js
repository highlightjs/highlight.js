'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

describe('build CLI', () => {
  it('fails for an unsupported target without reporting a completed build', () => {
    const script = path.resolve(__dirname, '../tools/build.js');
    const result = spawnSync(process.execPath, [script, '--target', 'not-a-target'], { encoding: 'utf8' });

    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /I do not know how to build 'not-a-target'/);
    assert.doesNotMatch(result.stdout, /Finished build/);
  });
});
