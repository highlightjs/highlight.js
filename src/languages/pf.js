/*
Language: Packet Filter config
Description: pf.conf — packet filter configuration file (OpenBSD)
Website: http://man.openbsd.org/pf.conf
Category: config
*/

/** @type LanguageFn */
export default function(hljs) {
  // A macro reference, e.g. `$iface`.
  const MACRO = {
    scope: "variable",
    match: /\$[\w\d#@][\w\d_]*/
  };

  // A table reference, e.g. `<table>`.
  const TABLE = {
    scope: "variable",
    begin: /<(?!\/)/,
    end: />/
  };

  return {
    name: "Packet Filter config",
    aliases: [ "pf.conf" ],
    keywords: {
      $pattern: /[a-z0-9_<>-]+/,
      // block match pass are "actions" in pf.conf(5), the rest are
      // lexically similar top-level commands.
      built_in: [
        "anchor",
        "antispoof",
        "block",
        "load",
        "match",
        "pass",
        "set",
        "table"
      ],
      keyword: [
        "af-to",
        "allow-opts",
        "bandwidth",
        "basic",
        "binat-to",
        "bitmask",
        "block-policy",
        "const",
        "counters",
        "debug",
        "default",
        "divert-packet",
        "divert-reply",
        "divert-to",
        "drop",
        "dup-to",
        "fingerprints",
        "flags",
        "floating",
        "flush",
        "for",
        "fragment",
        "from",
        "global",
        "group",
        "hostid",
        "icmp-type",
        "icmp6-type",
        "if-bound",
        "in",
        "inet",
        "inet6",
        "keep",
        "label",
        "least-stats",
        "limit",
        "log",
        "loginterface",
        "max",
        "max-mss",
        "max-src-conn",
        "max-src-conn-rate",
        "max-src-nodes",
        "max-src-states",
        "min",
        "min-ttl",
        "modulate",
        "nat-to",
        "no",
        "no-df",
        "no-sync",
        "none",
        "on",
        "once",
        "optimization",
        "os",
        "out",
        "overload",
        "parent",
        "persist",
        "pflow",
        "port",
        "prio",
        "probability",
        "profile",
        "proto",
        "qlimit",
        "queue",
        "quick",
        "random",
        "random-id",
        "rdomain",
        "rdr-to",
        "reassemble",
        "recieved-on",
        "reply-to",
        "round-robin",
        "route",
        "route-to",
        "rtable",
        "rule",
        "ruleset-optimization",
        "scrub",
        "skip",
        "sloppy",
        "source-hash",
        "source-track",
        "state",
        "state-defaults",
        "state-policy",
        "static-port",
        "synproxy",
        "tag",
        "tagged",
        "timeout",
        "to",
        "tos",
        "user"
      ],
      literal: [
        "all",
        "any",
        "egress",
        "no-route",
        "self",
        "unknown",
        "urpf-failed"
      ]
    },
    contains: [
      hljs.modes.HASH_COMMENT,
      hljs.modes.NUMBER,
      hljs.modes.DOUBLE_QUOTED_STRING,
      MACRO,
      TABLE
    ]
  };
}
