/*
 Language: Gherkin
 Author: Sam Pikesley (@pikesley) <sam.pikesley@theodi.org>
 Description: Gherkin is the format for cucumber specifications. It is a domain specific language which helps you to describe business behavior without the need to go into detail of implementation.
 Website: https://cucumber.io/docs/gherkin/
 */

// Table cell escapes: `\|` (literal pipe), `\\` (backslash), `\n` (newline).
const CELL_ESCAPE = {
  scope: "char.escape",
  match: /\\[|\\n]/
};

const VARIABLE = {
  scope: "variable",
  match: /<[^>\s]+>/
};

// `<...>` placeholder inside a data table row, where recognized cell
// escapes nest inside the variable scope.
const TABLE_PLACEHOLDER = {
  scope: "variable",
  // Only enter when a `>` closes this line with no whitespace inside,
  // matching VARIABLE's `<[^>\s]+>` boundary.
  begin: /<(?=[^>\s]*>)/,
  end: />/,
  contains: [CELL_ESCAPE]
};

// Leading indent is part of multi-match (unscoped); Gherkin keywords are line-head only.
// https://cucumber.io/docs/gherkin/reference/
const LINE_START = /^[ \t]*/;

const COMMENT = {
  scope: "comment",
  begin: /^[ \t]*#/,
  end: /$/
};

// One or more tags on a line (after optional indent)
const TAGS = {
  match: [
    LINE_START,
    /@[^@\s]+(?:[ \t]+@[^@\s]+)*/
  ],
  scope: {
    2: "meta.annotation"
  }
};

// Optional content type after opener, e.g. """markdown
// Closer must be alone on the line (indent + delimiter only).
const QUOTED_DOCSTRING = {
  begin: /^[ \t]*"""\w*/,
  end: /^[ \t]*"""[ \t]*$/
};

const BACKTICK_DOCSTRING = {
  begin: /^[ \t]*```\w*/,
  end: /^[ \t]*```[ \t]*$/
};

const DOCSTRING = {
  scope: "string",
  variants: [QUOTED_DOCSTRING, BACKTICK_DOCSTRING]
};

// Text runs between pipes; a backslash stays in the run unless it starts a
// recognized escape pair (handled by CELL_ESCAPE first in TABLE_ROW).
const TABLE_CELL_TEXT = {
  scope: "string",
  match: /(?:[^|\\<\n]|\\(?![|\\n]))+/
};

// Data tables: line-head `| … |` rows (Gherkin secondary keyword)
const TABLE_ROW = {
  begin: /^[ \t]*\|/,
  end: /$/,
  contains: [CELL_ESCAPE, TABLE_PLACEHOLDER, TABLE_CELL_TEXT]
};

export default function(hljs) {
  const LINE_CONTENT = [VARIABLE, hljs.modes.DOUBLE_QUOTED_STRING];

  // "Business Need" and "Ability" are English dialect aliases, not primary keywords:
  // https://cucumber.io/docs/gherkin/languages/#gherkin-dialect-en-content
  const SECTION_HEADER = {
    begin: [
      LINE_START,
      /(Feature|Business Need|Ability|Rule|Examples?|Scenario(?:s| Outline| Template)?|Background)/,
      /:/
    ],
    beginScope: {
      2: "keyword",
      3: "punctuation"
    },
    end: /$/,
    contains: LINE_CONTENT
  };

  const STEP = {
    begin: [
      LINE_START,
      /(?:\b(?:Given|When|Then|And|But)\b|\*(?=[ \t]))/
    ],
    beginScope: {
      2: "keyword"
    },
    end: /$/,
    contains: LINE_CONTENT
  };

  return {
    name: "Gherkin",
    aliases: ["feature"],
    // No global keywords — they are line-head structural tokens only
    contains: [
      COMMENT,
      TAGS,
      DOCSTRING,
      SECTION_HEADER,
      STEP,
      TABLE_ROW
    ]
  };
}
