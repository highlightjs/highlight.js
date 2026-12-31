/*
Language: Scilab
Origin: matlab.js
Description: Scilab is a port from Matlab
Website: https://www.scilab.org
Category: scientific
*/

/** @type LanguageFn */
export default function(hljs) {
  // A single-quoted string. A doubled quote ('') is an escaped quote;
  // backslashes are literal in both quote modes. Adjacent mixed quote
  // pairs ('" and "') are string content, not delimiters.
  const SINGLE_QUOTED_STRING = {
    scope: "string",
    begin: /'/,
    end: /'/,
    contains: [
      { begin: /''/ },
      { begin: /'"|"'/ }
    ]
  };

  // A double-quoted string. A doubled quote ("") is an escaped quote;
  // backslashes are literal, as in single-quoted strings.
  const DOUBLE_QUOTED_STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [
      { begin: /""/ },
      { begin: /'"|"'/ }
    ]
  };

  const COMMON_CONTAINS = [
    hljs.modes.C_NUMBER,
    SINGLE_QUOTED_STRING,
    DOUBLE_QUOTED_STRING
  ];

  // A function declaration, e.g. `function y = f(x)`.
  const FUNCTION = {
    beginKeywords: "function",
    end: /$/,
    contains: [
      hljs.inherit(hljs.modes.UNDERSCORE_TITLE, { scope: "title.function" }),
      {
        scope: "params",
        begin: /\(/,
        end: /\)/
      }
    ]
  };

  // An identifier followed by trailing punctuation, e.g. `A'` or `x.`.
  const SUFFIXED_IDENTIFIER = {
    match: /\b[a-zA-Z_][a-zA-Z_0-9]*[\.']+/
  };

  // A bracketed block, e.g. `[1, 2]`.
  const BRACKET = {
    begin: /\[/,
    end: /\][\.']*/,
    contains: COMMON_CONTAINS
  };

  return {
    name: "Scilab",
    aliases: [ "sci" ],
    keywords: {
      $pattern: /%?\w+/,
      keyword: [
        "abort",
        "break",
        "case",
        "catch",
        "clear",
        "continue",
        "do",
        "else",
        "elseif",
        "end",
        "endfunction",
        "for",
        "function",
        "global",
        "if",
        "pause",
        "resume",
        "return",
        "select",
        "then",
        "try",
        "while"
      ],
      literal: [
        "%e",
        "%eps",
        "%F",
        "%f",
        "%i",
        "%inf",
        "%nan",
        "%pi",
        "%s",
        "%T",
        "%t",
        "%z"
      ],
      built_in: [
        // Scilab has more than 2000 functions. Just list the most commons
        "abs",
        "acos",
        "and",
        "asin",
        "atan",
        "cd",
        "ceil",
        "chdir",
        "clearglobal",
        "cos",
        "cosh",
        "cumprod",
        "deff",
        "disp",
        "error",
        "exec",
        "execstr",
        "exists",
        "exp",
        "eye",
        "floor",
        "fprintf",
        "fread",
        "fsolve",
        "gettext",
        "gsort",
        "imag",
        "isdef",
        "isempty",
        "isinfisnan",
        "isvector",
        "lasterror",
        "length",
        "linspace",
        "list",
        "listfiles",
        "load",
        "log",
        "log10",
        "log2",
        "matrix",
        "max",
        "mclose",
        "min",
        "mopen",
        "msprintf",
        "ones",
        "or",
        "pathconvert",
        "poly",
        "printf",
        "prod",
        "pwd",
        "rand",
        "real",
        "round",
        "sin",
        "sinh",
        "size",
        "sprintf",
        "sqrt",
        "strcat",
        "strcmps",
        "sum",
        "system",
        "tan",
        "tanh",
        "tring",
        "type",
        "typename",
        "warning",
        "zeros"
      ]
    },
    contains: [
      FUNCTION,
      // Guard: swallow [ident]' or [ident]. here, before keyword
      // matching, so attribute/transpose suffixes do not flag as
      // keywords.
      SUFFIXED_IDENTIFIER,
      BRACKET,
      hljs.modes.C_LINE_COMMENT,
      ...COMMON_CONTAINS
    ]
  };
}
