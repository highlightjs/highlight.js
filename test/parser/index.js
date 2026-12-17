'use strict';

const should = require('should');

describe('hljs', function() {
  it('shares callback context across modes only within a single parse', () => {
    const parser = require('../../build').newInstance();
    const contexts = [];
    const record = (match, response) => contexts.push(response.context);
    parser.registerLanguage('example', () => ({
      contains: [
        { begin: /a/, end: /b/, 'on:begin': record, 'on:end': record },
        { match: /c/, 'on:begin': record }
      ]
    }));
    for (let i = 0; i < 2; i++) parser.highlight('abc', { language: 'example' });
    contexts.length.should.equal(6);
    should(contexts[0]).be.exactly(contexts[1]);
    should(contexts[0]).be.exactly(contexts[2]);
    should(contexts[0]).not.be.exactly(contexts[3]);
  });

  require('./look-ahead-end-matchers');
  require('./resume-scan');
  require('./markdown-links');
  require('./stylus-descriptors');
  require('./reuse-endsWithParent');
  require('./should-not-destroyData');
  require('./compiler-extensions');
  require('./max_keyword_hits');
  require('./function-declaration-backtracking');
  require('./blank-lines-backtracking');
  require('./csharp-type-parameters-backtracking');
  require('./yaml-anchor-lookback');
  require('./oxygene-raw-string-backtracking');
  require('./redos-4529-backtracking');
  require('./yaml-key-backtracking');
});
