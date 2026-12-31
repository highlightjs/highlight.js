/*
Language: VBScript in HTML
Requires: xml.js, vbscript.js
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Description: Classic ASP with VBScript inside <% ... %> blocks
Website: https://en.wikipedia.org/wiki/VBScript
Category: scripting
*/

const SCRIPT_BLOCK = {
  begin: /<%/,
  end: /%>/,
  subLanguage: "vbscript"
};

export default function() {
  return {
    name: "VBScript in HTML",
    subLanguage: "xml",
    contains: [SCRIPT_BLOCK]
  };
}
