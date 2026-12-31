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

  // Instructions whose arguments are delegated to bash highlighting
  // (subLanguage) up to the end of the logical line — a heuristic: only
  // some of these (RUN, CMD, ENTRYPOINT) actually take shell commands.
  const SHELL_COMMAND = {
    // Only at the start of a line: `run` is a stage name in `FROM alpine AS run`
    begin: regex.concat(
      /\b(?<=^[ \t]*(?:onbuild[ \t]+)?)/,
      /(?:run|cmd|entrypoint|volume|add|copy|workdir|label|healthcheck|shell)(?=\s|\[|$)/
    ),
    beginScope: "keyword",
    starts: {
      // The last line of the instruction is the first one that doesn't end in `\`
      // (or in a separate "`", for Windows images that set `# escape`), without
      // counting the comment lines and empty lines in between.
      end: /(?:[^\\`\s]|[^ \t]`)[ \t]*$/,
      subLanguage: "bash",
      contains: [ hljs.COMMENT(/#(?<=^[ \t]*#)/, /$/) ]
    }
  };

  return {
    name: "Dockerfile",
    aliases: [ "docker" ],
    case_insensitive: true,
    keywords: KEYWORDS,
    contains: [
      hljs.modes.HASH_COMMENT,
      hljs.modes.SINGLE_QUOTED_STRING,
      hljs.modes.DOUBLE_QUOTED_STRING,
      hljs.modes.NUMBER,
      SHELL_COMMAND
    ]
  };
}
