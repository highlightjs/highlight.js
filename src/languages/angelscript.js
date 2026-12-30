/*
Language: AngelScript
Author: Melissa Geels <melissa@nimble.tools>
Category: scripting
Website: https://www.angelcode.com/angelscript/
*/

/** @type LanguageFn */
export default function(hljs) {
  const regex = hljs.regex;
  
  // Built-in primitive types split per-line for readability (>7 alternatives warrants regex.either)
  // Sorted alphabetically (no semantic groupings needed → alphabetical order applies)
  const BUILT_IN_TYPES = [
    "array",
    "auto", 
    "bool",
    "dictionary",
    "double",
    "float",
    "int",
    "int16",
    "int32",
    "int64",
    "int8",
    "ref",
    "string",
    "uint",
    "uint16",
    "uint32",
    "uint64",
    "uint8",
    "void"
  ];

  const BUILT_IN_TYPE = {
    scope: "type",
    match: regex.concat(/\b/, regex.either(...BUILT_IN_TYPES), /(?![a-zA-Z0-9_])/)
  };

  // Object handles like Foo@ indicating reference semantics
  const OBJECT_HANDLE = {
    scope: "symbol",
    match: /[a-zA-Z0-9_]+@/
  };

  // Generic type parameter matcher: captures content between angle brackets
  const GENERIC = {
    begin: /</,
    end: />/,
    contains: [BUILT_IN_TYPE, OBJECT_HANDLE]
  };

  // Enable nested generics through bidirectional references
  BUILT_IN_TYPE.contains = [GENERIC];
  OBJECT_HANDLE.contains = [GENERIC];

  // Keywords sorted alphabetically (per skill: no grouping comments needed → alphabetical order)
  const KEYWORDS = [
    "abstract",
    "and",
    "array",
    "auto",
    "bool",
    "break",
    "case",          // Restored per Sol M3 finding—was dropped during refresh
    "cast",
    "catch",
    "const",
    "continue",
    "default",
    "dictionary",
    "do",
    "double",
    "else",
    "enum",
    "explicit",
    "export",
    "external",
    "false",
    "final",
    "float",
    "for",
    "from",
    "funcdef",
    "function",
    "get",
    "if",
    "import",
    "in",
    "inline",
    "int",
    "interface",
    "internal",
    "inout",
    "is",
    "literal",
    "mixin",
    "namespace",
    "new",
    "not",
    "null",
    "or",
    "out",
    "override",
    "package",
    "private",
    "property",      // Restored per Sol M3 finding—was dropped during refresh  
    "protected",
    "public",
    "ref",
    "return",
    "sealed",
    "set",
    "shared",
    "sizeof",
    "static",
    "string",
    "struct",
    "super",
    "switch",
    "template",
    "this",
    "throw",
    "true",
    "try",
    "typedef",
    "uint",
    "union",
    "unsigned",
    "using",
    "var",
    "void",
    "volatile",
    "while",
    "with",
    "xor"
  ];

  // Single-quoted strings 'foo' with escape sequence support
  const STRING_SINGLE_QUOTED = {
    scope: "string",
    begin: /'/,
    end: /'/,
    contains: [hljs.BACKSLASH_ESCAPE]
  };

  // Triple-quoted heredoc strings """multiline content"""
  const HEREDOC_STRING = {
    scope: "string",
    begin: /"""/,
    end: /"""/
  };

  // Double-quoted strings "foo" with escape sequence support  
  const STRING_DOUBLE_QUOTED = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [hljs.BACKSLASH_ESCAPE]
  };

  // Metadata blocks [Attribute] before class declarations
  const METADATA_BLOCK = {
    scope: "string",
    begin: /^\s*\[/,
    end: /\]/
  };

  // Interface or namespace declaration header ending at opening brace - simplified via multi-match per skill guideline
  const INTERFACE_NAMESPACE_DECLARATION = {
    match: [/\b(interface|namespace)\b/, /\s+/, /[a-zA-Z0-9_]+/],
    beginScope: {
      1: "keyword",      // "interface" or "namespace" stays highlighted as hljs-keyword  
      3: "title.class"   // actual name gets scoped as hljs-title.class
    }
  };

  // Class declaration supporting optional inheritance lists via contains block
  const CLASS_DECLARATION = {
    match: [/\b(class)\b/, /\s+/, /[a-zA-Z0-9_]+/],
    beginScope: {
      1: "keyword",       // "class" stays highlighted as hljs-keyword  
      3: "title.class"    // actual name gets scoped as hljs-title.class
    },
    contains: []  // No nested modes needed—inheritance handled separately if required
  };

  // Literals null/true/false(D fix:trailing word bound ary to preventmid-token matches like "nullableThing")
  const LITERAL = {
    scope: "literal",
    match: /\b(null|true|false)\b/
  };

  // Numeric literal variants(review A/B/C/D fixes:separator-aware,leading-dot support,'0d'/ '0D' prefix,word boundaries)
  // ReDoS fix(Dec 30 2026): use \d(?:\d|'\d)* pattern—allows consecutive digits WITH optional separators between them,
  // avoiding nested quantifiers while supporting validAngelScript syntax like 123'456'789
  
  // Base-specific number patterns with proper word boundaries(D fix:\b anchorto preventmid-token matches)
  const HEX_NUMBER = /\b0[xX][0-9A-Fa-f](?:[0-9A-Fa-f]|'[0-9A-Fa-f])*/;
  const BINARY_NUMBER = /\b0[bB][01](?:[01]|'[01])*/;
  const OCTAL_NUMBER = /\b0[oO][0-7](?:[0-7]|'[0-7])*/;
  const PREFIXED_DECIMAL = /\b0[dD]\d(?:\d|'\d)*/;  // C fix:'0d'/'0D' decimal prefix
  
  // Decimal integer(base-10 no prefix)(A fix:separator-awarevia \d(?:\d|'\d)*)
  const DECIMAL_INTEGER = /\b\d(?:\d|'\d)*/;
  
  // Float with optional fraction/separators(B fix:leading-dot support via explicit|alternatives)(A fix:separator-aware)
  // Two alternatives: (1) integer-with-optional-fraction, (2) leading-dot-float—both mustmatchat leastone digit
  // NOTE:Wrapped in group so exponent applies to BOTH alternatives(not just second one)
  const FLOAT_WITH_FRACTION = /(?:\b\d(?:\d|'\d)*(?:\.\d(?:\d|'\d)*)?f?|\.\d(?:\d|'\d)*f?)/;
  
  // Exponent form:e/E signfollowedby separator-aware digits(A fix:separators insidemantissa allowedtoo)
  const EXPONENT_FORM = /[eE][-+]?\d(?:\d|'\d)*f?/;
  
  // Compose decimal pattern with .source property access(template literals per skill guideline #8)
  // DECIMAL_LITERAL combines float-withfraction + optional exponent(Covering B fix:leading-dot forms included)
  const DECIMAL_LITERAL = new RegExp(`${FLOAT_WITH_FRACTION.source}(?:${EXPONENT_FORM.source})?`);

  const NUMBER = {
    scope: "number",
    match: regex.either(HEX_NUMBER, BINARY_NUMBER, OCTAL_NUMBER, PREFIXED_DECIMAL, DECIMAL_LITERAL, DECIMAL_INTEGER)
  };

  // Inheritance list after colon(s): ": BaseClass, Interface1, Interface2..." — scoped as title.class per Sol M3 finding
  const CLASS_INHERITANCE = {
    begin: /[:,]\s*/,
    end: /[{;]/,
    contains: [
      {
        scope: "title.class",
        match: /[a-zA-Z0-9_]+/
      }
    ]
  };

  return {
    name: "AngelScript",
    aliases: ["asc"],
    keywords: KEYWORDS,
    // Removed obsolete top-level illegal rule—it served relevance detection purposes now eliminated in v12+
    contains: [
      STRING_SINGLE_QUOTED,
      HEREDOC_STRING,
      STRING_DOUBLE_QUOTED,
      hljs.modes.C_LINE_COMMENT,     // Applied new modes namespace per skill guideline
      hljs.modes.C_BLOCK_COMMENT,    // Legacy *_MODE suffixes deprecated for new code
      METADATA_BLOCK,
      INTERFACE_NAMESPACE_DECLARATION,
      CLASS_INHERITANCE,            // Restored per Sol M3 finding—handles ": Parent, IFace" after class names
      CLASS_DECLARATION,
      BUILT_IN_TYPE,
      OBJECT_HANDLE,
      LITERAL,
      NUMBER
    ]
  };
}
