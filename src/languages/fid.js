/*
Language: Fid
Description: Self-hosting systems programming language; the compiler writes executables itself (no LLVM, assembler, or linker)
Author: Mehdi Berel <mehdi-berel@users.noreply.github.com>
Website: https://fid-lang.org
Category: common
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;

  const KEYWORDS = [
    "if", "else", "match", "for", "while", "loop", "break", "continue",
    "return", "in", "defer", "handle", "do", "with", "try", "spawn",
    "await", "yield", "guard", "resume", "select", "region", "sandbox",
    "txn", "query", "grad", "backward",
    "val", "var", "const", "type", "struct", "enum", "impl", "cap",
    "module", "static", "extern", "layer", "model", "component", "system",
    "state", "on",
    "pub", "mut", "dyn", "async", "comptime", "interrupt", "unsafe",
    "persist", "given", "ensure", "where", "move",
    "use", "as", "is", "include", "link", "fn", "self"
  ];

  const LITERALS = ["true", "false"];

  const TYPES = [
    "i8", "i16", "i32", "i64", "i128",
    "u8", "u16", "u32", "u64", "u128",
    "f32", "f64", "bool", "str", "void", "q8", "q4"
  ];

  const COMMENT = {
    variants: [
      hljs.COMMENT('//[/!]', '$'),
      hljs.COMMENT('//', '$'),
      hljs.COMMENT('/\\*', '\\*/')
    ]
  };

  const ESCAPE = {
    scope: "subst",
    match: /\\(x[0-9a-fA-F]{2}|u\{[0-9a-fA-F]+\}|.)/
  };

  const INTERPOLATION = {
    scope: "subst",
    begin: /\{/,
    end: /\}/,
    contains: [ESCAPE]
  };

  const STRING = {
    scope: "string",
    variants: [
      {
        begin: /\bf"/,
        end: /"/,
        contains: [ESCAPE, INTERPOLATION]
      },
      {
        begin: /\br#"/,
        end: /"#/,
        contains: [ESCAPE]
      },
      {
        begin: /\br"/,
        end: /"/
      },
      hljs.QUOTE_STRING_MODE
    ]
  };

  const CHAR = {
    scope: "string",
    begin: /'/,
    end: /'/,
    contains: [ESCAPE]
  };

  const NUMBER = {
    scope: "number",
    variants: [
      { begin: /\b0[xX][0-9a-fA-F]+\b/ },
      { begin: /\b0[bB][01]+\b/ },
      { begin: /\b0[oO][0-7]+\b/ },
      { begin: /\b\d[\d_]*\.\d[\d_]*([eE][+-]?\d+)?\b/ },
      { begin: /\b\d[\d_]*\b/ }
    ]
  };

  const FUNCTION_INVOKE = {
    scope: "title.function.invoke",
    begin: regex.concat(
      /\b/,
      regex.negativeLookahead("(?:" + KEYWORDS.join("|") + ")\\b"),
      hljs.IDENT_RE,
      regex.lookahead(/\s*\(/))
  };

  const OPERATOR = {
    scope: "operator",
    match: /->|=>|::|\.\.=|\.\.|\?\?|\?\.|\|>|~>|&&|\|\||==|!=|<=|>=|<<=|>>=|[-+*/%&|^]=|<<|>>|[-+*/%=<>!&|^~?]/
  };

  return {
    name: "Fid",
    aliases: ["fides"],
    keywords: {
      keyword: KEYWORDS,
      literal: LITERALS,
      type: TYPES
    },
    contains: [
      COMMENT,
      {
        scope: "meta",
        match: /@[A-Za-z_][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)*/
      },
      {
        scope: "keyword",
        match: /!\s*[A-Z][A-Za-z0-9_]*/
      },
      {
        match: [/\bfn\b/, /\s+/, hljs.IDENT_RE],
        scope: {
          1: "keyword",
          3: "title.function"
        }
      },
      FUNCTION_INVOKE,
      {
        scope: "title.class",
        match: /\b[A-Z][A-Za-z0-9_]*\b/
      },
      STRING,
      CHAR,
      NUMBER,
      OPERATOR,
      {
        scope: "punctuation",
        match: /[{}()\[\].,;:#]/
      }
    ]
  };
}
