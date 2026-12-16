const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Language } = require("../../tools/lib/language");

describe("browser demo sample lookup", () => {
  let dir;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "hljs-demo-"));
    fs.writeFileSync(path.join(dir, "test-language.js"), "");
  });

  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  function sample(file, text) {
    const target = path.join(dir, "test/detect", file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }

  function loadSample(singleGrammarPackage) {
    const language = Language.fromFile(path.join(dir, "test-language.js"));
    language.moduleDir = dir;
    language.singleGrammarPackage = singleGrammarPackage;
    return language.sample;
  }

  it("uses the flat sample for a single-grammar package", () => {
    sample("default.txt", "flat");
    assert.equal(loadSample(true), "flat");
  });

  it("prefers the nested sample when both exist", () => {
    sample("default.txt", "flat");
    sample("test-language/default.txt", "nested");
    assert.equal(loadSample(true), "nested");
  });

  it("does not reuse a flat sample for a grammar bundle", () => {
    sample("default.txt", "flat");
    assert.equal(loadSample(false), "");
    sample("test-language/default.txt", "nested");
    assert.equal(loadSample(false), "nested");
  });
});
