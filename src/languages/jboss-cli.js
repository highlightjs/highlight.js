/*
Language: JBoss CLI
Description: language definition jboss cli
Website: https://docs.jboss.org/author/display/WFLY/Command+Line+Interface
Category: config
*/

/** @type LanguageFn */
export default function(hljs) {
  // A `name=value` pair inside a parameter block: only the name scopes.
  const PARAM = {
    match: [
      /[\w-]+/,
      / *=/
    ],
    beginScope: {
      1: "attr"
    }
  };

  // A parenthesized parameter block, e.g. `(code=UsersRoles, ...)`.
  const PARAMSBLOCK = {
    scope: "params",
    begin: /\(/,
    end: /\)/,
    contains: [ PARAM ]
  };

  // An operation like `:add` or `:remove` on a resource address.
  const OPERATION = {
    scope: "function",
    match: /:[\w\-.]+/
  };

  // A resource address, e.g. `/subsystem=security/...` or `./foo=bar`.
  const PATH = {
    scope: "string",
    match: /\B([\/.])[\w\-.\/=]+/
  };

  // A long flag like `--queue-address=myQueue`.
  const COMMAND_PARAMS = {
    scope: "params",
    match: /--[\w\-=\/]+/
  };

  return {
    name: "JBoss CLI",
    aliases: [ "wildfly-cli" ],
    keywords: {
      $pattern: /[a-z\-]+/,
      keyword: [
        "alias",
        "batch",
        "cd",
        "clear",
        "command",
        "connect",
        "connection-factory",
        "connection-info",
        "data-source",
        "deploy",
        "deployment-info",
        "deployment-overlay",
        "echo",
        "echo-dmr",
        "help",
        "history",
        "if",
        "jdbc-driver-info",
        "jms-queue",
        "jms-topic",
        "ls",
        "patch",
        "pwd",
        "quit",
        "read-attribute",
        "read-operation",
        "reload",
        "rollout-plan",
        "run-batch",
        "set",
        "shutdown",
        "try",
        "unalias",
        "undeploy",
        "unset",
        "version",
        "xa-data-source"
      ],
      literal: [
        "true",
        "false"
      ]
    },
    contains: [
      hljs.modes.HASH_COMMENT,
      hljs.modes.DOUBLE_QUOTED_STRING,
      COMMAND_PARAMS,
      OPERATION,
      PATH,
      PARAMSBLOCK
    ]
  };
}
