/*
Language: Inform 7
Description: Language definition for Inform 7, a DSL for writing parser interactive fiction.
Website: http://inform7.com
Category: gaming
*/

/** @type LanguageFn */
export default function(hljs) {
  // A quoted string, with [substitutions] highlighted as subst.
  const STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [
      {
        scope: "subst",
        begin: /\[/,
        end: /\]/
      }
    ]
  };

  // A structural header, e.g. `Chapter One`.
  const SECTION = {
    scope: "section",
    begin: /^(Volume|Book|Part|Chapter|Section|Table)\b/,
    end: /$/
  };

  // A comment in square brackets, e.g. `[a note]`.
  const COMMENT = {
    scope: "comment",
    begin: /\[/,
    end: /\]/,
    contains: [ "self" ]
  };

  return {
    name: "Inform 7",
    aliases: [ "i7" ],
    case_insensitive: true,
    keywords: {
      keyword: [
        "animal",
        "are",
        "backdrop",
        "closed",
        "container",
        "door",
        "gender",
        "inside",
        "is",
        "kind",
        "locked",
        "man",
        "of",
        "open",
        "person",
        "room",
        "rule",
        "say",
        "scenery",
        "supporter",
        "thing",
        "understand",
        "woman"
      ]
    },
    contains: [
      STRING,
      SECTION,
      COMMENT
    ]
  };
}
