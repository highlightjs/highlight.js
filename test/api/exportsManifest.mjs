'use strict';

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Packaging invariant: the generated npm export map is a small deliberate
// contract. Every advertised subpath must have matching type declarations or
// Node and TypeScript drift apart (the undeclared core twin produced TS2306
// while runtime accepted the specifier, #4750). The key set is snapshotted
// here so new entries force a conscious decision, and every fixed target is
// checked to exist in the built tree. Requires `npm run build` first, like
// the parser specs under test/parser/.
const EXPECTED_KEYS = [
  ".",
  "./package.json",
  "./all",
  "./all.js",
  "./languages/*",
  "./languages/*.js",
  "./languages.json",
  "./themes/*",
  "./types/*"
].sort();

export default function() {
  describe('package exports manifest', () => {
    const esmRoot = fileURLToPath(new URL("../../build/esm/", import.meta.url));
    const pkg = JSON.parse(readFileSync(esmRoot + "package.json", "utf8"));

    it('should expose exactly the intended entry points', () => {
      Object.keys(pkg.exports).sort().should.eql(EXPECTED_KEYS);
    });

    it('should not re-expose the dropped core filename-twin', () => {
      should.not.exist(pkg.exports["./highlight.js"]);
    });

    it('should map every fixed subpath to an existing artifact', () => {
      for (const [key, value] of Object.entries(pkg.exports)) {
        if (key.includes("*")) continue;
        const target = typeof value === "string" ? value : (value.import || value.default);
        existsSync(esmRoot + target.replace(/^\.\//, "")).should.equal(true);
      }
    });
  });
}
