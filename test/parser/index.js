'use strict';

const should = require('should');

describe('hljs', function() {
  require('./look-ahead-end-matchers');
  require('./resume-scan');
  require('./markdown-links');
  require('./stylus-descriptors');
  require('./reuse-endsWithParent');
  require('./should-not-destroyData');
  require('./compiler-extensions');
  require('./beginEndScope');
  require('./named-group-backreference');
  require('./max_keyword_hits');
  require('./function-declaration-backtracking');
  require('./blank-lines-backtracking');
  require('./csharp-type-parameters-backtracking');
  require('./yaml-anchor-lookback');
  require('./oxygene-raw-string-backtracking');
  require('./redos-4529-backtracking');
  require('./yaml-key-backtracking');
});
