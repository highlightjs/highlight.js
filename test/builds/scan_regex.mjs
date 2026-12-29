'use strict';

// Fixture-coverage test for tools/scan_regex.mjs. The scanner is a CLI, so
// this drives it the way a contributor does (node tools/scan_regex.mjs
// <asset>) and asserts the shared detectors fire on the deliberately
// vulnerable fixtures and stay quiet on the clean one. This keeps
// test/fixtures/scan_regex/* wired into `npm test` instead of manual-only.

import { execFileSync } from 'node:child_process';

function scan(fixture) {
  try {
    const out = execFileSync(process.execPath, ['tools/scan_regex.mjs', 'test/fixtures/scan_regex/' + fixture], { encoding: 'utf8' });
    return { code: 0, out };
  } catch (err) {
    return { code: err.status == null ? -1 : err.status, out: err.stdout || '' };
  }
}

export default function () {
  describe('scan_regex fixtures', function () {
    it('vulnerable-cjs.cjs flags exponential backtracking and the octal escape', function () {
      const { code, out } = scan('vulnerable-cjs.cjs');
      code.should.equal(1);
      out.should.match(/exp/);
      out.should.match(/octal/);
    });

    it('selfreg-cjs.cjs self-registers and flags its octal escape', function () {
      const { code, out } = scan('selfreg-cjs.cjs');
      code.should.equal(1);
      out.should.match(/octal/);
      out.should.match(/selfreg-cjs/);
    });

    it('selfreg-iife.js flags exponential backtracking', function () {
      const { code, out } = scan('selfreg-iife.js');
      code.should.equal(1);
      out.should.match(/exp/);
    });

    it('vulnerable-esm.mjs flags octal and polynomial backtracking', function () {
      const { code, out } = scan('vulnerable-esm.mjs');
      code.should.equal(1);
      out.should.match(/octal/);
      out.should.match(/poly/);
    });

    it('clean-esm.mjs reports zero findings', function () {
      const { code, out } = scan('clean-esm.mjs');
      code.should.equal(0);
      out.should.match(/0 finding/);
    });
  });
}