// Self-test fixture for tools/scan_regex — browser-style SELF-REGISTERING asset
// (the robots-txt dist shape): references the global `hljs` and registers on
// evaluation. DELIBERATELY vulnerable: exponential (ambiguous quantifier).
(function (hljs) {
  hljs.registerLanguage('selfreg-iife', function () {
    return {
      name: 'Selfreg IIFE',
      contains: [
        { match: /(a+)+b/, className: 'bad' }
      ]
    };
  });
})(hljs);