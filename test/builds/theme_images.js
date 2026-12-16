'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

function readThemeImage(file) {
  const stylesheet = path.join(__dirname, '../../build', file);
  const content = fs.readFileSync(stylesheet, 'utf8');
  const image = content.match(/\burl\(\s*(['"]?)([^'")\s]+)\1\s*\)/);
  assert.ok(image, 'Expected an image URL in ' + file);
  return fs.readFileSync(new URL(image[2], pathToFileURL(stylesheet)));
}

describe('Node build theme images', function() {
  for (const theme of ['brown-paper', 'pojoaque']) {
    it('resolves ' + theme + ' images from CSS and SCSS', function() {
      const expected = readThemeImage('styles/' + theme + '.css');
      assert.deepEqual(readThemeImage('styles/' + theme + '.min.css'), expected);
      assert.deepEqual(readThemeImage('scss/' + theme + '.scss'), expected);
    });
  }
});
