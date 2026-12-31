/*
Language: Dockerfile
Requires: bash.js
Description: language definition for Dockerfile files
Website: https://docs.docker.com/engine/reference/builder/
Category: config
*/

/** @type LanguageFn */
export default function(hljs) {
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
  // The trailing backslash
  // continues the command onto the next line, so `end` is a non-backslash
  // end-of-line.
  const SHELL_COMMAND = {
    beginKeywords: "run cmd entrypoint volume add copy workdir label healthcheck shell",
    starts: {
      end: /[^\\]$/,
      subLanguage: "bash"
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
