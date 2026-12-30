'use strict';

import _fs from "fs"
const fs = _fs.promises

import { globSync } from 'glob';
import path from 'path';
import * as utility from '../utility.js';
import { hljs } from "../../build/esm/all.js";

import './yaml-empty-block-scalars.mjs';

hljs.debugMode();

function testLanguage(language) {
  describe(language, function() {
    const filePath = utility.buildPath('markup', language, '*.expect.txt');
    const filenames = globSync(filePath, {windowsPathsNoEscape: true});

    filenames.forEach(function(filename) {
      const testName = path.basename(filename, '.expect.txt');
      const sourceName = filename.replace(/\.expect/, '');
      // `name.skip.txt` + `name.skip.expect.txt` marks an unsupported edge case
      // (see docs/building-testing.rst). Kept for a roadmap without failing CI.
      const skipped = testName.endsWith('.skip');
      const run = skipped ? it.skip : it;

      run(`should markup ${testName}`, function(done) {
        const sourceFile = fs.readFile(sourceName, 'utf-8');
        const expectedFile = fs.readFile(filename, 'utf-8');

        Promise.all([sourceFile, expectedFile]).then(function([source, expected]) {
          const actual = hljs.highlight(source, { language }).value;

          // Uncomment this for major changes that rewrite the test expectations
          // which will then need to be manually compared by hand of course
          // require('fs').writeFileSync(filename, actual);

          actual.trim().should.equal(expected.trim());
          done();
        }).catch(function(err) { return done(err) });
      });
    });
  });
}

describe('highlight() markup', async() => {
  before(async function() {
    const markupPath = utility.buildPath('markup');

    let languages = null;
    if (process.env.ONLY_LANGUAGES) {
      languages = process.env.ONLY_LANGUAGES.split(" ");
    } else {
      languages = await fs.readdir(markupPath);
    }
    languages.forEach(testLanguage);
  });

  it("adding dynamic tests...", async function() {}); // this is required to work
});
