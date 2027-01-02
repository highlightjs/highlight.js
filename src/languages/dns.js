/*
Language: DNS Zone
Author: Tim Schumacher <tim@datenknoten.me>
Category: config
Website: https://en.wikipedia.org/wiki/Zone_file
*/

/** @type LanguageFn */
export default function(hljs) {
  const { regex } = hljs;

  const KEYWORDS = [
    "A",
    "AAAA",
    "AFSDB",
    "APL",
    "CAA",
    "CDNSKEY",
    "CDS",
    "CERT",
    "CNAME",
    "DHCID",
    "DLV",
    "DNAME",
    "DNSKEY",
    "DS",
    "HIP",
    "IPSECKEY",
    "KEY",
    "KX",
    "LOC",
    "MX",
    "NAPTR",
    "NS",
    "NSEC",
    "NSEC3",
    "NSEC3PARAM",
    "PTR",
    "RP",
    "RRSIG",
    "SIG",
    "SOA",
    "SRV",
    "SSHFP",
    "TA",
    "TKEY",
    "TLSA",
    "TSIG",
    "TXT"
  ];

  // RFC 1035: \DDD, or \X where X is not a digit (disjoint → safe under +)
  const ESCAPE_RE = /\\(?:\d{3}|[^\d\n])/;
  const ESCAPE = {
    scope: "char.escape",
    match: ESCAPE_RE
  };

  const PUNCTUATION = {
    scope: "punctuation",
    match: /[()]/
  };

  const STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    illegal: /\n/,
    contains: [ ESCAPE ]
  };

  const CAA_PROPERTY_TAG =
    /\b(?:issuewild|issue|iodef|contactemail|contactphone|issuevmc|issuemail)\b/;

  const CAA = {
    match: [
      /\bCAA\b/,
      /[ \t]+/,
      /\d+/,
      /[ \t]+/,
      CAA_PROPERTY_TAG
    ],
    scope: {
      1: "keyword",
      3: "number",
      5: "attr"
    }
  };

  const UNQUOTED_TXT = {
    match: [
      /\bTXT\b/,
      /\s+/,
      // one unquoted token (stopgap; multi-string / full RDATA mode later)
      /(?!")(?:\\(?:\d{3}|[^\d\n])|[^\s;"()\\])+/
    ],
    scope: {
      1: "keyword",
      3: "string"
    }
  };

  const DIRECTIVE = {
    scope: "meta.preprocessor",
    begin: /^\$(TTL|GENERATE|INCLUDE|ORIGIN)\b/
  };

  const CLASS = {
    scope: "type",
    match: /\b(?:IN|CH|HS)\b/
  };

  const H16 = "[0-9A-Fa-f]{1,4}";
  const OCTET = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
  const IPV4_EMBED = `(?:${OCTET}(?:\\.${OCTET}){3})`;
  // IPv6 (lookahead: no word-boundary after trailing :)
  const IPV6 = {
    scope: "number",
    begin: regex.concat(
      regex.either(
        `(?:${H16}:){7}(?:${H16}|:)`,
        `(?:${H16}:){6}(?::${H16}|${IPV4_EMBED}|:)`,
        `(?:${H16}:){5}(?:(?::${H16}){1,2}|:${IPV4_EMBED}|:)`,
        `(?:${H16}:){4}(?:(?::${H16}){1,3}|(?::${H16})?:${IPV4_EMBED}|:)`,
        `(?:${H16}:){3}(?:(?::${H16}){1,4}|(?::${H16}){0,2}:${IPV4_EMBED}|:)`,
        `(?:${H16}:){2}(?:(?::${H16}){1,5}|(?::${H16}){0,3}:${IPV4_EMBED}|:)`,
        `(?:${H16}:)(?:(?::${H16}){1,6}|(?::${H16}){0,4}:${IPV4_EMBED}|:)`,
        `:(?:(?::${H16}){1,7}|(?::${H16}){0,5}:${IPV4_EMBED}|:)`
      ),
      /(?![0-9A-Fa-f:])/
    )
  };

  const IPV4 = {
    scope: "number",
    begin: /(?:(?:25[0-5]|(?:2[0-4]|1?\d)?\d)\.){3}(?:25[0-5]|(?:2[0-4]|1?\d)?\d)\b/
  };

  const NUMBER = hljs.inherit(hljs.NUMBER_MODE, { begin: /\b\d+[dhwm]?/ });

  const COMMENT = hljs.COMMENT(";", "$");

  return {
    name: "DNS Zone",
    aliases: [
      "bind",
      "zone"
    ],
    case_insensitive: true,
    keywords: KEYWORDS,
    contains: [
      COMMENT,
      CAA,
      STRING,
      UNQUOTED_TXT,
      DIRECTIVE,
      PUNCTUATION,
      CLASS,
      IPV6,
      IPV4,
      NUMBER
    ]
  };
}
