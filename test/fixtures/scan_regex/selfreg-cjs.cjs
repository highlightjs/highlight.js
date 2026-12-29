// Self-test fixture for tools/scan_regex — self-registering CJS asset shape
// (the dist/example.cjs contract): references the global `hljs` and registers
// on evaluation, exports nothing. DELIBERATELY vulnerable: octal escape.
hljs.registerLanguage('selfreg-cjs', function () {
  return {
    name: 'Selfreg CJS',
    contains: [
      { match: /a[\1]b/, scope: 'bad' }
    ]
  };
});