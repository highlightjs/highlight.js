/*
Language: Classic ASP (VBScript)
Aliases: vbscript-html
Requires: xml.js, vbscript.js
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Description: Classic ASP (Active Server Pages) with VBScript inside <% ... %> blocks
Website: https://en.wikipedia.org/wiki/Classic_ASP
Category: scripting
*/

const SCRIPT_BLOCK = {
  begin: /<%/,
  end: /%>/,
  subLanguage: "vbscript"
};

export default function() {
  return {
    name: "Classic ASP (VBScript)",
    aliases: ["vbscript-html"],
    subLanguage: "xml",
    contains: [SCRIPT_BLOCK]
  };
}
