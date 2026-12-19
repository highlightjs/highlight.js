import hljs from "./highlight.js";
// @ts-ignore
import builtIns from "builtInLanguages";

for (const [languageName, grammar] of builtIns) {
  hljs.registerLanguage(languageName, grammar);
}

export default hljs;
