// Self-test fixture for tools/scan_regex — CJS grammar module shape
// (module.exports = function), matching the template's dist/example.cjs contract.
// DELIBERATELY vulnerable: exponential (ambiguous quantifier) + octal escape.
module.exports = function (hljs) {
  return {
    name: 'Vuln CJS',
    contains: [
      { match: /(a+)+b/, className: 'bad' },
      { match: /(x)\1y/, className: 'bad' }
    ]
  };
};