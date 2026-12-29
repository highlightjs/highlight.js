// Self-test fixture for tools/scan_regex — CJS grammar module shape
// (module.exports = function). DELIBERATELY vulnerable: exponential
// (ambiguous quantifier) + octal escape (raw \1 in a character class;
// outside a class \1 would parse as a backreference and not be flagged).
module.exports = function (hljs) {
  return {
    name: 'Vuln CJS',
    contains: [
      { match: /(a+)+b/, scope: 'bad' },
      { match: /a[\1]b/, scope: 'bad' }
    ]
  };
};