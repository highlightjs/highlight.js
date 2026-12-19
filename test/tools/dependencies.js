const assert = require("node:assert/strict");
const { filter } = require("../../tools/lib/dependencies.js");
const { selectLanguages } = require("../../tools/build_node.js");

describe("build language selection", () => {
  const bash = { name: "bash", categories: ["common"], requires: [] };
  const shell = { name: "shell", categories: ["common"], requires: ["bash"] };
  const replacement = { name: "bash", categories: [], requires: [] };

  const ebnf = { name: "ebnf", categories: [], requires: [] };

  it("keeps overrides in the Node common entry without adding unselected languages", () => {
    const all = [bash, shell, replacement, ebnf];
    assert.deepEqual(selectLanguages(all, []).common, [replacement, shell]);
    assert.deepEqual(selectLanguages(all, [":common"]).common, [replacement, shell]);
    assert.deepEqual(selectLanguages(all, ["bash", "ebnf"]).common, [replacement]);
    assert.deepEqual(selectLanguages(all, ["ebnf"]).common, []);
  });

  it("includes prerequisites of an overridden common grammar in dependency order", () => {
    const override = { ...replacement, requires: ["ebnf"] };
    const all = [bash, shell, override, ebnf];
    assert.deepEqual(selectLanguages(all, ["shell"]).common, [ebnf, override, shell]);
  });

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
