'use strict';

const fs = require('fs').promises;
const glob = require('glob');
const hljs = require('../../build');
const path = require('path');
const utility = require('../utility');

require('./yaml-empty-block-scalars');

hljs.debugMode();

const { getThirdPartyPackages } = require("../../tools/lib/external_language")

function testLanguage(language, {testDir}) {
  describe(language, function() {
    const where = testDir ?
      path.join(testDir, '*.expect.txt') :
      utility.buildPath('markup', language, '*.expect.txt');
    const filePath = where;
    const filenames = glob.sync(filePath, {windowsPathsNoEscape: true});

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

    if (!process.env.ONLY_EXTRA) {
      let languages = null;
      if (process.env.ONLY_LANGUAGES) {
        languages = process.env.ONLY_LANGUAGES.split(" ");
      } else {
        languages = await fs.readdir(markupPath);
      }
      languages.forEach(testLanguage);
    }

    if (!process.env.ONLY_LANGUAGES) {
      const thirdPartyPackages = await getThirdPartyPackages();
      thirdPartyPackages.forEach(
        (pkg) => pkg.names.forEach(
          (name, idx) => testLanguage(name, { testDir: pkg.markupTestPaths[idx] })
        )
      );
    }
  });

  it("adding dynamic tests...", async function() {}); // this is required to work
});
