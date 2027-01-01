import { hljs } from "../../build/esm/all.js";

export default function() {
  it("keeps the input before a lookbehind in an end pattern", () => {
    hljs.registerLanguage("lookbehind-end", () => ({
      contains: [{ scope: "string", begin: /\[/, end: /(?<=x)\]/ }]
    }));

    hljs.highlight("[x]tail[x]!", { language: "lookbehind-end" }).value
      .should.equal('<span class="hljs-string">[x]</span>tail<span class="hljs-string">[x]</span>!');
  });

  it("lets the parent end when the child rejects the same match", () => {
    hljs.registerLanguage("parent-end", () => ({
      contains: [{
        scope: "string",
        begin: /\[/,
        end: /\]/,
        contains: [{
          scope: "meta",
          begin: /\{/,
          end: /(?<!x)\]/,
          endsWithParent: true
        }]
      }]
    }));

    hljs.highlight("[{x]tail", { language: "parent-end" }).value
      .should.equal('<span class="hljs-string">[<span class="hljs-meta">{x]</span></span>tail');
  });

  it("passes the parent's own captures to its end callback", () => {
    const seen = [];
    hljs.registerLanguage("inherited-end", () => ({
      contains: [{
        scope: "string",
        begin: /\[/,
        end: /(?<=x)(\])/,
        "on:end": (m) => seen.push([m[1], m.index]),
        contains: [{
          scope: "meta",
          begin: /\{/,
          end: /(A)/,
          endsWithParent: true
        }]
      }]
    }));

    hljs.highlight("[{x]tail", { language: "inherited-end" }).value
      .should.equal('<span class="hljs-string">[<span class="hljs-meta">{x]</span></span>tail');
    seen.should.eql([["]", 3]]);
  });

  it("only styles the child's end pieces when its own end matches", () => {
    hljs.registerLanguage("end-pieces", () => ({
      contains: [{
        scope: "string",
        begin: /\[/,
        end: /(?<=x)\]/,
        contains: [{
          begin: /\{/,
          end: [/A/, /B/],
          endScope: { 1: "keyword", 2: "title" },
          endsWithParent: true,
          endsParent: true
        }]
      }]
    }));

    hljs.highlight("[{x]tail", { language: "end-pieces" }).value
      .should.equal('<span class="hljs-string">[{x]</span>tail');
    hljs.highlight("[{xABtail", { language: "end-pieces" }).value
      .should.equal('<span class="hljs-string">[{x<span class="hljs-keyword">A</span><span class="hljs-title">B</span></span>tail');
  });
}
