/*
Language: Diff
Description: Unified and context diff
Author: Vasily Polovnyov <vast@whiteants.net>
Website: https://www.gnu.org/software/diffutils/
Category: common
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;

  const HUNK_HEADER = {
    scope: "meta",
    match: regex.either(
      /^@@ +-\d+,\d+ +\+\d+,\d+ +@@/, // @@ -1,2 +1,2 @@
      /^@@ +-\d+ +\+\d+,\d+ +@@/,     // @@ -1 +1,2 @@
      /^@@ +-\d+,\d+ +\+\d+ +@@/,     // @@ -1,2 +1 @@
      /^@@ +-\d+ +\+\d+ +@@/,         // @@ -1 +1 @@
      /^\*\*\* +\d+,\d+ +\*\*\*\*$/,
      /^--- +\d+,\d+ +----$/
    )
  };

  const COMMENT = {
    scope: "comment",
    variants: [
      {
        begin: regex.either(
          /Index: /,
          /^index/,
          /={3,}/,
          /^-{3}/,
          /^\*{3} /,
          /^\+{3}/,
          /^diff --git/
        ),
        end: /$/
      },
      { match: /^\*{15}$/ }
    ]
  };

  const ADDITION = {
    scope: "addition",
    match: /^\+.*$/
  };

  const DELETION = {
    scope: "deletion",
    match: /^-.*$/
  };

  const CHANGED_LINE = {
    scope: "addition",
    match: /^!.*$/
  };

  return {
    name: "Diff",
    aliases: ["patch"],
    contains: [
      HUNK_HEADER,
      COMMENT,
      ADDITION,
      DELETION,
      CHANGED_LINE
    ]
  };
}
