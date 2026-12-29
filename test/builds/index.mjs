'use strict';

import minified from './minified.mjs';
import scanRegex from './scan_regex.mjs';

describe('builds', function () {
  minified.apply(this);
  scanRegex.apply(this);
});