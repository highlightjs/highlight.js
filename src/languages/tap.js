/*
Language: Test Anything Protocol
Description: TAP, the Test Anything Protocol, is a simple text-based interface between testing modules in a test harness.
Requires: yaml.js
Website: https://testanything.org
*/

/** @type LanguageFn */
export default function(hljs) {
  // The version header, e.g. `TAP version 13`.
  const VERSION = {
    scope: "meta.processing",
    begin: /^TAP version (\d+)$/
  };

  // The test plan, e.g. `1..9`: the total number of tests to follow.
  const PLAN = {
    scope: "meta.processing",
    begin: /^1\.\.(\d+)$/
  };

  // YAML block (indented diagnostic data between `---` and `...`).
  const YAML_BLOCK = {
    begin: /---$/,
    end: /\.\.\.$/,
    subLanguage: "yaml"
  };

  // The test number, surrounded by whitespace. Lookarounds assert the
  // surrounding whitespace without consuming it, so only the digits scope.
  const TEST_NUMBER = {
    scope: "number",
    match: /(?<!\S)\d+(?=\s)/
  };

  // Testcase status at the start of a line.
  const TEST_STATUS = {
    scope: "symbol",
    variants: [
      { begin: /^ok/ },
      { begin: /^not ok/ }
    ]
  };

  return {
    name: "Test Anything Protocol",
    case_insensitive: true,
    contains: [
      hljs.modes.HASH_COMMENT,
      VERSION,
      PLAN,
      YAML_BLOCK,
      TEST_NUMBER,
      TEST_STATUS
    ]
  };
}
