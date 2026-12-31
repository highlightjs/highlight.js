/*
Language: Makefile
Author: Ivan Sagalaev <maniac@softwaremaniacs.org>
Contributors: Joël Porquet <joel@porquet.org>
Website: https://www.gnu.org/software/make/manual/html_node/Introduction.html
Category: common, build-system
*/

/** @type LanguageFn */
export default function(hljs) {
  // Variables: simple (eg $(var)) and special (eg $@)
  const VARIABLE = {
    scope: "variable",
    variants: [
      {
        match: hljs.regex.concat(/\$\(/, hljs.UNDERSCORE_IDENT_RE, /\)/)
      },
      {
        match: /\$[@%<?\^\+\*]/
      }
    ]
  };

  // Quoted string with variables inside. Local mode (not an inherit of
  // DOUBLE_QUOTED_STRING) so the built-in `illegal: "\n"` rule does
  // not get copied in; v12 ignores illegal matches, but the mode
  // should not carry a rule the old grammar never had.
  const DOUBLE_QUOTED_STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [
      hljs.modes.BACKSLASH_ESCAPE,
      VARIABLE
    ]
  };

  // Function: $(func arg,...)
  const FUNCTION = {
    scope: "variable",
    begin: /\$\([\w-]+\s/,
    end: /\)/,
    keywords: {
      built_in: [
        "abspath",
        "addprefix",
        "addsuffix",
        "and",
        "basename",
        "call",
        "dir",
        "error",
        "eval",
        "file",
        "filter",
        "filter-out",
        "findstring",
        "firstword",
        "flavor",
        "foreach",
        "if",
        "join",
        "lastword",
        "notdir",
        "or",
        "origin",
        "patsubst",
        "realpath",
        "shell",
        "sort",
        "strip",
        "subst",
        "suffix",
        "value",
        "warning",
        "wildcard",
        "word",
        "wordlist"
      ]
    },
    contains: [
      VARIABLE,
      DOUBLE_QUOTED_STRING
    ]
  };

  // Variable assignment
  const ASSIGNMENT = {
    match: hljs.regex.concat(/^/, hljs.UNDERSCORE_IDENT_RE, /\s*(?=[:+?]?=)/)
  };

  // Meta targets (.PHONY) — a special make directive.
  const META = {
    scope: "meta.preprocessor",
    begin: /^\.PHONY:/,
    end: /$/,
    keywords: {
      $pattern: /[\.\w]+/,
      keyword: [
        ".PHONY"
      ]
    }
  };

  // Targets
  const TARGET = {
    scope: "section",
    begin: /^[^\s]+:/,
    end: /$/,
    contains: [VARIABLE]
  };

  return {
    name: "Makefile",
    aliases: [
      "mk",
      "mak",
      "make"
    ],
    keywords: {
      $pattern: /[\w-]+/,
      keyword: [
        "-include",
        "define",
        "else",
        "endef",
        "endif",
        "export",
        "ifdef",
        "ifeq",
        "ifndef",
        "ifneq",
        "include",
        "override",
        "private",
        "sinclude",
        "undefine",
        "unexport",
        "vpath"
      ]
    },
    contains: [
      hljs.modes.HASH_COMMENT,
      VARIABLE,
      DOUBLE_QUOTED_STRING,
      FUNCTION,
      ASSIGNMENT,
      META,
      TARGET
    ]
  };
}
