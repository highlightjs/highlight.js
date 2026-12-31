/*
Language: PureBASIC
Author: Tristano Ajmone <tajmone@gmail.com>
Description: Syntax highlighting for PureBASIC (v.5.00-5.60). No inline ASM highlighting.
Website: https://www.purebasic.com
Category: system
*/

// Keywords from all versions of PureBASIC 5.00 upward. Sorted alphabetically.
const KEYWORDS = [
    "Align",
    "And",
    "Array",
    "As",
    "Break",
    "CallDebugger",
    "Case",
    "CompilerCase",
    "CompilerDefault",
    "CompilerElse",
    "CompilerElseIf",
    "CompilerEndIf",
    "CompilerEndSelect",
    "CompilerError",
    "CompilerIf",
    "CompilerSelect",
    "CompilerWarning",
    "Continue",
    "Data",
    "DataSection",
    "Debug",
    "DebugLevel",
    "Declare",
    "DeclareC",
    "DeclareCDLL",
    "DeclareDLL",
    "DeclareModule",
    "Default",
    "Define",
    "Dim",
    "DisableASM",
    "DisableDebugger",
    "DisableExplicit",
    "Else",
    "ElseIf",
    "EnableASM",
    "EnableDebugger",
    "EnableExplicit",
    "End",
    "EndDataSection",
    "EndDeclareModule",
    "EndEnumeration",
    "EndIf",
    "EndImport",
    "EndInterface",
    "EndMacro",
    "EndModule",
    "EndProcedure",
    "EndSelect",
    "EndStructure",
    "EndStructureUnion",
    "EndWith",
    "Enumeration",
    "EnumerationBinary",
    "Extends",
    "FakeReturn",
    "For",
    "ForEach",
    "ForEver",
    "Global",
    "Gosub",
    "Goto",
    "If",
    "Import",
    "ImportC",
    "IncludeBinary",
    "IncludeFile",
    "IncludePath",
    "Interface",
    "List",
    "Macro",
    "MacroExpandedCount",
    "Map",
    "Module",
    "NewList",
    "NewMap",
    "Next",
    "Not",
    "Or",
    "Procedure",
    "ProcedureC",
    "ProcedureCDLL",
    "ProcedureDLL",
    "ProcedureReturn",
    "Protected",
    "Prototype",
    "PrototypeC",
    "ReDim",
    "Read",
    "Repeat",
    "Restore",
    "Return",
    "Runtime",
    "Select",
    "Shared",
    "Static",
    "Step",
    "Structure",
    "StructureUnion",
    "Swap",
    "Threaded",
    "To",
    "UndefineMacro",
    "Until",
    "UnuseModule",
    "UseModule",
    "Wend",
    "While",
    "With",
    "XIncludeFile",
    "XOr"
];

/** @type LanguageFn */
export default function(hljs) {
  const COMMENT = hljs.modes.COMMENT(/;/, /$/);

  // PureBASIC strings are double-quoted and allow a leading ~ to mark an
  // escaped string. The built-in string mode also handles backslash escapes,
  // but PureBASIC leaves backslash sequences uninterpreted here, so drop
  // the escape handling to keep the whole string a single span.
  const STRING = hljs.inherit(hljs.modes.DOUBLE_QUOTED_STRING, {
    begin: /(~)?"/,
    contains: []
  });

  // Constants such as #Constant_One or #Empty$, in the form "#" followed by
  // a letter or underscore, then letters, digits or underscores, with an
  // optional trailing "$".
  const CONSTANT = {
    scope: "symbol",
    match: /#[a-zA-Z_]\w*\$?/
  };

  const PROCEDURE_KEYWORD = {
    scope: "keyword",
    match: /\b(Procedure|Declare)(C|CDLL|DLL)?\b/
  };

  const PROCEDURE_RETURN_TYPE = {
    scope: "type",
    match: /\.\w*/
  };

  const PROCEDURE_NAME = hljs.inherit(hljs.modes.UNDERSCORE_TITLE, {
    scope: "title.function"
  });

  // Procedure and Declare headers, such as "Procedure.s Attach(" or
  // "DeclareDLL Name(". The lookahead end stops before the opening
  // parenthesis, leaving it for the surrounding text.
  const PROCEDURE_DEFINITION = {
    begin: /\b(Procedure|Declare)(C|CDLL|DLL)?\b/,
    end: /(?=\()/,
    returnBegin: true,
    contains: [
      PROCEDURE_KEYWORD,
      PROCEDURE_RETURN_TYPE,
      PROCEDURE_NAME
    ]
  };

  return {
    name: "PureBASIC",
    aliases: [
      "pb",
      "pbi"
    ],
    keywords: KEYWORDS,
    contains: [
      COMMENT,
      PROCEDURE_DEFINITION,
      STRING,
      CONSTANT
    ]
  };
}
