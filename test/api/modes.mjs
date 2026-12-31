'use strict';

import should from 'should';
import { hljs } from "../../build/esm/all.js";

const PAIRS = [
  ["COMMENT", "COMMENT"],
  ["NUMBER", "NUMBER_MODE"],
  ["APOS_STRING", "APOS_STRING_MODE"],
  ["QUOTE_STRING", "QUOTE_STRING_MODE"],
  ["SINGLE_QUOTED_STRING", "APOS_STRING_MODE"],
  ["DOUBLE_QUOTED_STRING", "QUOTE_STRING_MODE"],
  ["BACKSLASH_ESCAPE", "BACKSLASH_ESCAPE"],
  ["C_LINE_COMMENT", "C_LINE_COMMENT_MODE"],
  ["C_BLOCK_COMMENT", "C_BLOCK_COMMENT_MODE"],
  ["HASH_COMMENT", "HASH_COMMENT_MODE"],
  ["TITLE", "TITLE_MODE"],
  ["UNDERSCORE_TITLE", "UNDERSCORE_TITLE_MODE"],
  ["METHOD_GUARD", "METHOD_GUARD"],
  ["REGEXP", "REGEXP_MODE"],
  ["C_NUMBER", "C_NUMBER_MODE"]
];

export default function () {
  describe('.modes namespace', function () {
    it('exposes every getter on the default instance, identical to the flat API', function () {
      for (const [mode, flat] of PAIRS) {
        should(hljs.modes[mode]).equal(hljs[flat], `hljs.modes.${mode} should equal hljs.${flat}`);
      }
    });

    it('exposes every getter on a new instance, identical to its flat API', function () {
      const fresh = hljs.newInstance();
      for (const [mode, flat] of PAIRS) {
        should(fresh.modes[mode]).equal(fresh[flat], `fresh.modes.${mode} should equal fresh.${flat}`);
      }
    });

    it('lets modes.COMMENT build a working comment mode', function () {
      const fresh = hljs.newInstance();
      fresh.registerLanguage("modes-probe", () => ({
        name: "modes-probe",
        contains: [fresh.modes.COMMENT("--", "$")]
      }));
      should(fresh.highlight("-- hi\ncode", { language: "modes-probe" }).value).equal('<span class="hljs-comment">-- hi</span>\ncode');
    });
  });
}
