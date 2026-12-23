const hljs = require("../../build/highlight");

const API = [
  "getLanguage",
  "registerLanguage",
  "highlight",
  "highlightAuto",
  "highlightAll",
  "highlightElement"
];

const assert = (f,msg) => {
  if (!f()) {
    console.error(msg);
    process.exit(1);
  }
};
const keys = Object.keys(hljs);

API.forEach(n => {
  assert(_ => keys.includes(n), `API should include ${n}`);
});

// See e.g. highlightjs/highlight.js#3263
const langs = ["python", "python-repl"]
langs.forEach(n => {
  assert(_ => {
    res = hljs.getLanguage(n);
    return typeof res === 'object' && res !== null
  })
})

// The two grammars tie on plain HTML; dependencies register first.
const htmlGrammars = hljs.listLanguages().filter(name => name === "xml" || name === "php-template");
const html = hljs.highlightAuto('<iframe x="y"></iframe>', htmlGrammars);
assert(() => html.language === "xml" && html.secondBest.language === "php-template"
  && html.relevance === html.secondBest.relevance, "XML should win the tie with PHP templates");

console.log("Pass: browser build works with Node.js just fine.")
