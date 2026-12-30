/*
Language: Test Anything Protocol
Description: TAP, the Test Anything Protocol, is a simple text-based interface between testing modules in a test harness.
Requires: yaml.js
Website: https://testanything.org
*/

/** @type LanguageFn */
export default function(hljs) {
  // Version of the format and total amount of test cases.
  const PLAN = {
    scope: "meta.processing",
    variants: [
      { begin: /^TAP version (\d+)$/ },
      { begin: /^1\.\.(\d+)$/ }
    ]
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
      PLAN,
      YAML_BLOCK,
      TEST_NUMBER,
      TEST_STATUS
    ]
  };
}
