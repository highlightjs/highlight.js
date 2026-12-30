/*
Language: Ada
Author: Lars Schulna <kartoffelbrei.mit.muskatnuss@gmail.org>
Description: Ada is a general-purpose programming language that has great support for saftey critical and real-time applications.
             It has been developed by the DoD and thus has been used in military and safety-critical applications (like civil aviation).
             The first version appeared in the 80s, but it's still actively developed today with
             the newest standard being Ada2012.
*/

// We try to support full Ada 2022
//
// We highlight all appearances of types, keywords, literals (string, char, number, bool)
// and titles (user defined function/procedure/package)
// CSS classes are set accordingly
//
// Languages causing problems for language detection:
// xml (broken by Foo : Bar type), elm (broken by Foo : Bar type), vbscript-html (broken by body keyword)
// sql (ada default.txt has a lot of sql keywords)

/** @type LanguageFn */
export default function(hljs) {
  // Numeric literal patterns composed using regex helpers per AGENTS.md guidance
  // Separator-awaredigit classper review HIGH-2fix(RM-strict /\d(?:_?\d)*/ rejects invalidformslike 1__2,42_)
  
  // Decimal integer portion: digitspossiblyseparatedbyunderscores(separator-awareforvalidAda literals like1_000_000)
  const INTEGER_RE = /\d(?:_?\d)*/;
  
  // Exponent form:e/E sign followedby separator-aware digits(HIGH-2fix:validAdaunderscores like1e_5_3)
  const EXPONENT_RE = /[eE][-+]?\d(?:_?\d)*/;
  
  // Build decimal patternwithclean group structure(review LOW: removedvestigialgroup)
  const DECIMAL_RE = new RegExp(`${INTEGER_RE.source}(?:\\.\\d(?:_?\\d)*)?(?:${EXPONENT_RE.source})?`);
  
  // Based-integer portion for non-decimal formats (matches word characters)
  const BASED_INTEGER_RE = /[\w]+/;
  
  // Build based-literal pattern manually without string fragments mixing into concat()
  const BASED_BASE_PART = "([a-zA-Z0-9_]+)";
  const BASED_FRACTION_PART = "(?:\\.([\\w]+))?";
  const BASED_EXPONENT_PART = `(?:${EXPONENT_RE.source})?`;
  
  // Complete based-literal: base_number#value[.fraction][#exponent]
  const BASED_RE = new RegExp(`(?:${INTEGER_RE.source}#${BASED_INTEGER_RE.source}${BASED_FRACTION_PART}#${BASED_EXPONENT_PART})`);
  
  // Full numeric matcher supporting both decimal and based formats(no 'g' flag—core discardsit per mode_compiler.js)
  const NUMBER_RE = new RegExp(`\\b(${BASED_RE.source}|${DECIMAL_RE.source})`);

  // Identifier regex
  const ID_REGEX = '[A-Za-z](_?[A-Za-z0-9.])*';

  // Bad chars, only allowed in literals
  const BAD_CHARS = `\\{\\}%#'"`;

  // Line comments (Ada doesn't have block comments)
  const COMMENTS = hljs.COMMENT('--', '$');

  // Variable declarations of the form Foo : Bar := Baz; where only Bar is highlighted
  const VARIABLE_DECLARATIONS = {
    begin: /\s+:\s+/,
    end: /\s*(:=|;|\)|=>|$)/,
    contains: [
      {
        // Workaround to avoid highlighting named loops and declare blocks
        beginKeywords: 'loop for declare others',
        endsParent: true
      },
      {
        // Highlight all modifiers with proper scope
        scope: "keyword",
        beginKeywords: 'not null constant access function procedure in out aliased exception'
      },
      {
        scope: "type",
        begin: ID_REGEX,
        endsParent: true,
      }
    ]
  };

  // Keywords sorted alphabetically for easier maintenance/diffing (no semantic groupings present)
  const KEYWORDS = [
    "abort",
    "abs",        // Restored per review HIGH-1(Ada reservedword—sortposition:before "abstract")
    "abstract",
    "accept",
    "access",
    "aliased",
    "all",
    "and",
    "array",
    "at",
    "begin",
    "body",
    "case",
    "constant",
    "declare",
    "delay",
    "delta",
    "digits",        // Restored per Sol H4 finding—was silently dropped during sort commit c7190ebd
    "do",
    "else",
    "elsif",
    "end",
    "entry",
    "exception",
    "exit",
    "for",
    "function",
    "generic",
    "goto",
    "if",
    "in",
    "interface",
    "is",
    "limited",
    "loop",
    "mod",
    "new",
    "not",
    "of",
    "or",
    "others",
    "out",
    "overriding",
    "package",
    "parallel",
    "pragma",
    "private",
    "procedure",
    "protected",
    "raise",
    "range",
    "record",
    "rem",
    "renames",
    "requeue",
    "return",
    "reverse",
    "select",
    "separate",
    "some",
    "subtype",
    "synchronized",
    "tagged",
    "task",
    "terminate",
    "then",
    "type",
    "use",
    "when",
    "while",
    "with",
    "xor"
  ];

  const LITERALS = ["True", "False"];

  // String literals "foobar" with escaped quotes inside
  const STRING = {
    scope: "string",
    begin: /"/,
    end: /"/,
    contains: [{ begin: /""/ }]
  };

  // Character literals '' containing exactly one char
  const CHARACTER_LITERAL = {
    scope: "string",
    match: /'.'/
  };

  // Numeric literals supporting both decimal and based-format syntax
  const NUMBER = {
    scope: "number",
    match: NUMBER_RE
  };

  // Attributes like 'Attribute_Name
  const ATTRIBUTE = {
    scope: "symbol",
    match: "'" + ID_REGEX
  };

  // Package definition (possibly generic/private), scoped as title until 'is' or newline
  const PACKAGE_DECLARATION = {
    scope: "title",
    begin: /(\bwith\s+)?(\bprivate\s+)?\bpackage\s+(\bbody\s+)?/,
    end: /(is|$)/,
    keywords: ["package", "body"],  // Fixed: use array instead of space-separated string
    // Need both exclusions: begin captures leading optional words, 
    // end stops before 'is' keyword which should remain visible
    excludeBegin: true,
    excludeEnd: true
  };

  // Function/procedure declaration/definition (possibly overriding/generic)
  const FUNCTION_DECLARATION = {
    begin: /(\b(with|overriding)\s+)?\b(function|procedure)\s+/,
    end: /(\bis|\bwith|\brenames|\)\s*;)/,
    keywords: ["overriding", "function", "procedure", "with", "is", "renames", "return"],  // Fixed: use array
    // Need returnBegin: re-match 'function' keyword so title mode matches only once per occurrence
    returnBegin: true,
    contains: [
      COMMENTS,
      {
        // Name of function/procedure (excluded boundaries preserve clean scope)
        scope: "title",
        begin: /(\bwith\s+)?\b(function|procedure)\s+/,
        end: /(\(|\s+|$)/,
        // Need both exclusions: begin captures leading optional words ("with"), 
        // end stops before parenthesis/whitespace that starts parameters—not part of title name itself
        excludeBegin: true,
        excludeEnd: true
      },
      VARIABLE_DECLARATIONS,
      {
        // Return type annotation after 'return' keyword
        scope: "type",
        begin: /\breturn\s+/,
        end: /(\s+|;|$)/,
        keywords: ["return"],  // Fixed: use array instead of space-separated string
        // Need both exclusions: begin captures only leading whitespace/keyword without 
        // matching actual return type name; end stops before space/semicolon/newline—not part of type itself
        excludeBegin: true,
        excludeEnd: true,
        // Ends parent context since return type completes function signature parsing
        endsParent: true
      }
    ]
  };

  // Type declarations (subtypes use same pattern) - simplified via multi-match per AGENTS.md guidance
  const TYPE_DECLARATION = {
    match: [/\b(sub)?type\b/, /\s+/, /[A-Za-z_]\w*/],
    beginScope: {
      1: "keyword",     // "type" or "subtype" keyword stays highlighted
      3: "type"         // the actual type name gets scoped as hljs-type
    }
  };

  return {
    name: "Ada",
    case_insensitive: true,
    keywords: {
      keyword: KEYWORDS,
      literal: LITERALS
    },
    contains: [
      COMMENTS,
      STRING,
      CHARACTER_LITERAL,
      NUMBER,
      ATTRIBUTE,
      PACKAGE_DECLARATION,
      FUNCTION_DECLARATION,
      TYPE_DECLARATION,
      VARIABLE_DECLARATIONS
    ]
  };
}
