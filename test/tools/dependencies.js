const assert = require("node:assert/strict");
const { filter } = require("../../tools/lib/dependencies");

describe("build language selection", () => {
  const bash = { name: "bash", categories: ["common"], requires: [] };
  const shell = { name: "shell", categories: ["common"], requires: ["bash"] };
  const replacement = { name: "bash", categories: [], requires: [] };

  for (const [label, includes, expected] of [
    ["the default build", [], [replacement, shell]],
    ["a category build", [":common"], [replacement, shell]],
    ["a dependency", ["shell"], [replacement, shell]],
    ["an explicit language", ["bash"], [replacement]],
    ["overlapping selections", [":common", "bash", "shell"], [replacement, shell]]
  ]) {
    it(`picks the third-party override for ${label}`, () => {
      const languages = [bash, shell, replacement];
      const result = filter(languages, includes);
      assert.equal(result.length, expected.length);
      result.forEach((language, index) => assert.equal(language, expected[index]));
    });
  }
});
