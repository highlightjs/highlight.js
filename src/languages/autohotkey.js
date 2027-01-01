/*
Language: AutoHotkey
Description: AutoHotkey language definition
Category: scripting
*/

/** @type LanguageFn */
export default function(hljs) {
  const BACKTICK_ESCAPE = { begin: /`[\s\S]/ };

  // A variable like `%name%`.
  const VARIABLE = {
    scope: "variable",
    match: /%[a-zA-Z0-9#_$@]+%/
  };

  // A command invocation, e.g. `MsgBox,` or `Gosub,`.
  const COMMAND = {
    scope: "built_in",
    match: /^\s*\w+\s*(,|%)/
  };

  // A hotkey or hotstring definition, e.g. `#Space::` or `label1:`.
  const HOTKEY = {
    scope: "title",
    variants: [
      { begin: /^[^\n";]+::(?!=)/ },
      {
        begin: /^[^\n";]+:(?!=)/
        // This catches a broad range of command forms.
        // followed by a single ':' in many languages
      }
    ]
  };

  const PREPROCESSOR = {
    scope: "meta.preprocessor",
    begin: /^\s*#\w+/,
    end: /$/
  };

  // An environment variable like `A_ComputerName`.
  const ENV_VARIABLE = {
    scope: "built_in",
    match: /A_\w+/
  };

  return {
    name: "AutoHotkey",
    case_insensitive: true,
    aliases: [ "ahk" ],
    keywords: {
      keyword: [
        "ahk_class",
        "ahk_exe",
        "ahk_group",
        "ahk_id",
        "ahk_pid",
        "Break",
        "Continue",
        "Critical",
        "Exit",
        "ExitApp",
        "Gosub",
        "Goto",
        "New",
        "OnExit",
        "Pause",
        "return",
        "SetBatchLines",
        "SetTimer",
        "Suspend",
        "Thread",
        "Throw",
        "Until"
      ],
      literal: [
        "AND",
        "false",
        "NOT",
        "OR",
        "true"
      ],
      built_in: [
        "Clipboard",
        "ClipboardAll",
        "ComSpec",
        "ErrorLevel"
      ]
    },
    contains: [
      BACKTICK_ESCAPE,
      { ...hljs.modes.DOUBLE_QUOTED_STRING, contains: [ BACKTICK_ESCAPE ] },
      hljs.COMMENT(/;/, /$/),
      hljs.modes.C_BLOCK_COMMENT,
      hljs.modes.NUMBER,
      VARIABLE,
      COMMAND,
      HOTKEY,
      PREPROCESSOR,
      ENV_VARIABLE
    ]
  };
}
