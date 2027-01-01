/*
Language: dsconfig
Description: dsconfig batch configuration language for LDAP directory servers
Category: enterprise, config
*/

/** @type LanguageFn */
export default function(hljs) {
  const QUOTED_PROPERTY = {
    scope: "string",
    begin: /"/,
    end: /"/
  };
  const APOS_PROPERTY = {
    scope: "string",
    begin: /'/,
    end: /'/
  };
  const UNQUOTED_PROPERTY = {
    scope: "string",
    begin: /[\w\-?]+:\w+/,
    end: /\W/
  };
  const VALUELESS_PROPERTY = {
    scope: "string",
    begin: /\w+(\-\w+)*/,
    end: /(?=\W)/
  };

  // The leading `dsconfig` command word.
  const DSCONFIG_COMMAND = {
    scope: "keyword",
    match: /^dsconfig(?=\s)/
  };

  // A verb like `create-client-connection-policy` or `delete-log-publisher`.
  // The `(-[\w]+)+` tail consumes every hyphenated segment in one match,
  // so no `end` is needed.
  const VERB = {
    scope: "built_in",
    match: /(list|create|get|set|delete)(-[\w]+)+/
  };

  // A long flag like `--policy-name`, or with an inline value like
  // `--hostname=server.example.com` or `--set=db-cache-percent:40`.
  // One match runs to whitespace, covering dots, colons, and `/`.
  const FLAG = {
    scope: "built_in",
    match: /--\S+/
  };

  return {
    name: "dsconfig",
    contains: [
      DSCONFIG_COMMAND,
      VERB,
      FLAG,
      QUOTED_PROPERTY,
      APOS_PROPERTY,
      UNQUOTED_PROPERTY,
      VALUELESS_PROPERTY,
      hljs.modes.HASH_COMMENT
    ]
  };
}
