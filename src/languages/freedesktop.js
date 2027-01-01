/*
Language: FreeDesktop Configs
Description: FreeDesktop Config Specification file format
Category: config
Website: https://www.freedesktop.org/
*/
const FIELD_CODES = {
  scope: "variable",
  match: /%[a-zA-Z]/
};

const COMMENT = {
  scope: "comment",
  begin: /#/,
  end: /$/
};

const SECTIONS = [
  "802-11-wireless",
  "802-11-wireless-security",
  "802-3-ethernet",
  "Automount",
  "Bridge",
  /Desktop Action\s+[A-Za-z0-9_-]+/,
  "Desktop Entry",
  "Install",
  "Journal",
  "Manager",
  "Mount",
  "Path",
  "Scope",
  "Service",
  "Slice",
  "Socket",
  "Swap",
  "Timer",
  "Unit",
  "connection",
  "ipv4",
  "ipv6",
  "vpn",
  "wifi",
  "wifi-security"
];

const OPERATOR = {
  scope: "operator",
  match: /=/
};

const LITERAL = {
  scope: "literal",
  match: /\b(?:Application|Directory|False|Link|OneShot|True|false|forking|oneshot|true)\b/
};

export default function(hljs) {
  const regex = hljs.regex;

  const STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [ hljs.modes.BACKSLASH_ESCAPE ]
  };

  const SECTION = {
    scope: "section",
    match: regex.concat(/^\[/, regex.either(...SECTIONS), /\]$/)
  };

  const KEY_VALUE = {
    begin: regex.concat(
      /^[A-Za-z0-9_-]+(\[[A-Za-z0-9_@.]+\])?/,
      regex.lookahead(/\s*=/)
    ),
    beginScope: "attr",
    end: /$/,
    contains: [
      OPERATOR,
      STRING,
      LITERAL,
      FIELD_CODES
    ]
  };

  return {
    name: "FreeDesktop config",
    aliases: ["desktop", "systemd"],
    case_insensitive: false,
    contains: [
      COMMENT,
      SECTION,
      KEY_VALUE
    ]
  };
}
