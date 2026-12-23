const assert = require("node:assert/strict");
const { selectLanguages } = require("../../tools/build_cdn.js");

describe("CDN language selection", () => {
  const bash = { name: "bash", categories: ["common"], requires: [] };
  const ebnf = { name: "ebnf", categories: [], requires: [] };
  const replacement = { name: "bash", categories: [], requires: [], third_party: true };
  const all = [bash, ebnf, replacement];

  it("builds one standalone file per name and keeps the default bundle core-only", () => {
    const { languages, embedLanguages } = selectLanguages(all, []);
    assert.deepEqual(languages, [replacement, ebnf]);
    assert.deepEqual(embedLanguages, []);
    assert.deepEqual(selectLanguages(all, ["bash", "ebnf"]).embedLanguages, []);
  });

  it("keeps the override for category builds without embedding it in unrelated subsets", () => {
    assert.deepEqual(selectLanguages(all, [":common"]).embedLanguages, [replacement]);
    const { languages, embedLanguages } = selectLanguages(all, ["ebnf"]);
    assert.deepEqual(languages, [replacement, ebnf]);
    assert.deepEqual(embedLanguages, [ebnf]);
  });
});
