'use strict';

import { hljs } from "../../build/esm/all.js";

let grammar = function() {
  return {
    contains: [
      { beginKeywords: "class" }
    ]
  }
}

let grammarWithFollowupRule = function() {
  return {
    contains: [
      { beginKeywords: "class" },
      { begin: "class", className: "found" }
    ]
  }
}

let grammarWithArray = function() {
  return {
    contains: [
      { beginKeywords: ["class", "interface"] }
    ]
  }
}

export default function() {
  describe('beginKeywords', () => {
    before( () => {
      hljs.registerLanguage("test", grammar);
      hljs.registerLanguage("has-followup", grammarWithFollowupRule);
      hljs.registerLanguage("array-test", grammarWithArray);
    });
    after( () => {
      hljs.unregisterLanguage("test");
      hljs.unregisterLanguage("has-followup");
      hljs.unregisterLanguage("array-test");
    })

    it("should allow subsequence matches to still succeed", () => {
      let content = "A.class = self";
      let res = hljs.highlight(content, {language: "has-followup"});
      res.value.should.equal('A.<span class="hljs-found">class</span> = self');
    });

    it("should ignore a preceeding .", () => {
      let content = "A.class = self";
      let res = hljs.highlight(content, { language: "test" });
      res.value.should.equal('A.class = self');
    });

    it("should ignore a trailing .", () => {
      let content = "class.config = true";
      let res = hljs.highlight(content, { language: "test" });
      res.value.should.equal('class.config = true');
    });

    it('should detect keywords', () => {
      let content = "I have a class yes I do.";
      let res = hljs.highlight(content, { language: "test" });
      res.value.should.equal('I have a <span class="hljs-keyword">class</span> yes I do.');
    });

    it('should accept an array of keywords', () => {
      let res = hljs.highlight("class A { } interface B { }", { language: "array-test" });
      res.value.should.equal('<span class="hljs-keyword">class</span> A { } <span class="hljs-keyword">interface</span> B { }');
    });

    it('should ignore a preceeding . with an array', () => {
      let res = hljs.highlight("A.class = self", { language: "array-test" });
      res.value.should.equal('A.class = self');
    });

    it('should ignore a trailing . with an array', () => {
      let res = hljs.highlight("class.config = true", { language: "array-test" });
      res.value.should.equal('class.config = true');
    });
  });
}