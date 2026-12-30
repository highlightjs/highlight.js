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

  // Keywords audited againstofficialAngelScript SDK reserved/context-sensitive lists (doc_reserved_keywords.html)
  // Reserved keywords that can't be usedas identifiers + context-sensitive keywords dependingon position
  const KEYWORDS = [
    "abstract",      // Context-sensitive(officialSDK list)
    "auto",          // Reserved(officialSDK list)  
    "bool",          // Reserved(officialSDK list)
    "break",         // Reserved(officialSDK list)
    "case",          // Reserved(officialSDK list)—restoredper SolM3 finding
    "cast",          // Reserved(officialSDK list)
    "catch",         // Reserved(officialSDK list)
    "class",         // Reserved(officialSDK list)—was missing,now added
    "const",         // Reserved(officialSDK list)
    "continue",      // Reserved(officialSDK list)
    "default",       // Reserved(officialSDK list)
    "do",            // Reserved(officialSDK list)
    "double",        // Reserved(officialSDK list)
    "else",          // Reserved(officialSDK list)
    "enum",          // Reserved(officialSDK list)
    "explicit",      // Context-sensitive(officialSDK list)
    "external",      // Context-sensitive(officialSDK list)
    "false",         // Reserved(officialSDK list)
    "final",         // Context-sensitive(officialSDK list)
    "float",         // Reserved(officialSDK list)
    "for",           // Reserved(officialSDK list)
    "foreach",       // Reserved(officialSDK list)—was missing,now added
    "from",          // Context-sensitive(officialSDK list)
    "funcdef",       // Reserved(officialSDK list)
    "function",      // Context-sensitive(officialSDK list)
    "get",           // Context-sensitive(officialSDK list)
    "if",            // Reserved(officialSDK list)
    "import",        // Reserved(officialSDK list)
    "in",            // Reserved(officialSDK list)
    "int",           // Reserved(officialSDK list)
    "int8",          // Reserved(officialSDK list)—was missing,now added  
    "int16",         // Reserved(officialSDK list)—was missing,now added
    "int32",         // Reserved(officialSDK list)—was missing,now added
    "int64",         // Reserved(officialSDK list)—was missing,now added
    "interface",     // Reserved(officialSDK list)
    "inout",         // Reserved(officialSDK list)
    "is",            // Reserved(officialSDK list)
    "mixin",         // Reserved(officialSDK list)
    "namespace",     // Reserved(officialSDK list)
    "not",           // Reserved(officialSDK list)
    "null",          // Reserved(officialSDK list)
    "or",            // Reserved(officialSDK list)
    "out",           // Reserved(officialSDK list)
    "override",      // Context-sensitive(officialSDK list)
    "private",       // Reserved(officialSDK list)
    "property",      // Context-sensitive(officialSDK list)—restoredper SolM3 finding
    "protected",     // Reserved(officialSDK list)
    "return",        // Reserved(officialSDK list)
    "set",           // Context-sensitive(officialSDK list)
    "shared",        // Context-sensitive(officialSDK list)
    "super",         // Context-sensitive(officialSDK list)
    "switch",        // Reserved(officialSDK list)
    "this",          // Context-sensitive(officialSDK list)
    "true",          // Reserved(officialSDK list)
    "try",           // Reserved(officialSDK list)
    "typedef",       // Reserved(officialSDK list)
    "uint",          // Reserved(officialSDK list)
    "uint8",         // Reserved(officialSDK list)—was missing,now added
    "uint16",        // Reserved(officialSDK list)—was missing,now added
    "uint32",        // Reserved(officialSDK list)—was missing,now added
    "uint64",        // Reserved(officialSDK list)—was missing,now added
    "using",         // Reserved(officialSDK list)
    "void",          // Reserved(officialSDK list)
    "while",         // Reserved(officialSDK list)
    "xor"            // Reserved(officialSDK list)
    // REMOVED perSol's SDKaudit: package,sealed,public,inline,internal,literal,new,sizeof,static,string,struct,template,throw,union,unsigned,var,volatile,with(and,export)—not inofficialreserved/context lists
    // NOTE: array/dictionary/ref are HOST ADD-ONS not corelanguage primitives—theyshoulduseBUILT_IN_TYPE scopeinsteadofKEYWORDS(already handledvia BUILT_IN_TYPES array)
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
      CLASS_DECLARATION,
      BUILT_IN_TYPE,
      OBJECT_HANDLE,
      LITERAL,
      NUMBER
    ]
  };
}
