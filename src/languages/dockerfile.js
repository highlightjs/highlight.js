/*
Language: Dockerfile
Requires: bash.js
Description: language definition for Dockerfile files
Website: https://docs.docker.com/engine/reference/builder/
Category: config
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  const KEYWORDS = [
    "from",
    "maintainer",
    "expose",
    "env",
    "arg",
    "user",
    "onbuild",
    "stopsignal"
  ];

  // The `escape` directive (Windows images set it to a backtick) changes the
  // escape character of the whole file, but only at the very top, where nothing
  // but other parser directives can come before it.
  const BACKTICK_ESCAPE_DIRECTIVE = regex.concat(
    /(?<![\s\S])/,
    regex.lookahead(regex.concat(
      /\ufeff?/,
      /(?:[ \t]*#[ \t]*(?:syntax|check)[ \t]*=.*\n){0,2}/,
      /[ \t]*#[ \t]*escape[ \t]*=[ \t]*`[ \t]*$/
    ))
  );

  // An instruction goes on while its lines end in the escape character, without
  // counting the comment lines and empty lines in between. So its last line is
  // the first one that ends in:
  // - any other character, or
  // - a doubled escape character, which stands for the character itself.
  const END_WITH_BACKSLASH_ESCAPE = /(?:[^\\\s]|\\\\)[ \t]*$/;
  const END_WITH_BACKTICK_ESCAPE = /(?:[^`\s]|``)[ \t]*$/;

  // Instructions whose arguments are delegated to bash highlighting
  // (subLanguage) up to the end of the logical line — a heuristic: only
  // some of these (RUN, CMD, ENTRYPOINT) actually take shell commands.
  /** @param {RegExp} endOfInstruction */
  const shellCommand = (endOfInstruction) => ({
    // Only at the start of a line: `run` is a stage name in `FROM alpine AS run`
    begin: regex.concat(
      /\b(?<=^[ \t]*(?:onbuild[ \t]+)?)/,
      /(?:run|cmd|entrypoint|volume|add|copy|workdir|label|healthcheck|shell)(?=\s|\[|$)/
    ),
    beginScope: "keyword",
    starts: {
      end: endOfInstruction,
      subLanguage: "bash",
      contains: [ hljs.COMMENT(/#(?<=^[ \t]*#)/, /$/) ]
    }
  });

  const COMMON_CONTAINS = [
    hljs.modes.HASH_COMMENT,
    hljs.modes.SINGLE_QUOTED_STRING,
    hljs.modes.DOUBLE_QUOTED_STRING,
    hljs.modes.NUMBER
  ];

  return {
    name: "Dockerfile",
    aliases: [ "docker" ],
    case_insensitive: true,
    keywords: KEYWORDS,
    contains: [
      {
        // the rest of the file
        begin: BACKTICK_ESCAPE_DIRECTIVE,
        endsWithParent: true,
        keywords: KEYWORDS,
        contains: [
          ...COMMON_CONTAINS,
          shellCommand(END_WITH_BACKTICK_ESCAPE)
        ]
      },
      ...COMMON_CONTAINS,
      shellCommand(END_WITH_BACKSLASH_ESCAPE)
    ]
  };
}
