module.exports = {
  env: {
    browser: true,
    es6: true,
    node: true
  },
  parserOptions: {
    ecmaVersion: 2018,
    sourceType: "module"
  },
  // no rules, this file exists only to lint the grammars and check
  // that no ES2019 or newer syntax has crept in by accident. (ES2018 is
  // the deliberate floor — grammars use \p{...} unicode property escapes
  // in regex, e.g. IDENT_RE. Revisit the baseline for v12.)
  rules: {}
};
