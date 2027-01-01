/*
Language: OpenSCAD
Description: OpenSCAD is a language for the 3D CAD modeling software of the same name.
Website: https://www.openscad.org
Category: scientific
*/

/** @type LanguageFn */
export default function(hljs) {
  // Special variables like `$fn` or `$vp`.
  const SPECIAL_VARIABLES = {
    scope: "variable.language",
    match: /\$(f[asn]|t|vp[rtd]|children)/
  };

  const LITERALS = {
    scope: "literal",
    match: /false|true|PI|undef/
  };

  const NUMBERS = {
    scope: "number",
    match: /\b\d+(\.\d+)?(e-?\d+)?/ // adds 1e5, 1e-10
  };

  const STRING = hljs.modes.DOUBLE_QUOTED_STRING;

  const PREPROCESSOR = {
    scope: "meta.preprocessor",
    keywords: [
      "include",
      "use"
    ],
    begin: /(?<![\p{XID_Continue}$])(?:include|use)[ \t\n]*</u,
    end: />/
  };

  const PARAMS = {
    scope: "params",
    begin: /\(/,
    end: /\)/,
    contains: [
      "self",
      NUMBERS,
      STRING,
      SPECIAL_VARIABLES,
      LITERALS
    ]
  };

  // Modifier operators: ! root, # show, * disable, % background.
  const MODIFIERS = {
    scope: "operator",
    match: /[*!#%]/
  };

  const FUNCTIONS = {
    beginKeywords: "module function",
    end: /=|\{/,
    contains: [
      PARAMS,
      hljs.inherit(hljs.modes.UNDERSCORE_TITLE, { scope: "title.function" })
    ]
  };

  return {
    name: "OpenSCAD",
    aliases: [ "scad" ],
    unicodeRegex: true,
    keywords: {
      keyword: [
        "else",
        "for",
        "function",
        "if",
        "include",
        "intersection_for",
        "module",
        "use"
      ],
      literal: [
        "false",
        "PI",
        "true",
        "undef"
      ],
      built_in: [
        "abs",
        "acos",
        "asin",
        "assign",
        "atan",
        "atan2",
        "ceil",
        "children",
        "chr",
        "circle",
        "color",
        "concat",
        "cos",
        "cross",
        "cube",
        "cylinder",
        "difference",
        "dxf_cross",
        "dxf_dim",
        "dxf_linear_extrude",
        "echo",
        "exp",
        "floor",
        "hull",
        "import",
        "import_dxf",
        "intersection",
        "let",
        "linear_extrude",
        "ln",
        "log",
        "lookup",
        "max",
        "min",
        "minkowski",
        "mirror",
        "multmatrix",
        "norm",
        "offset",
        "parent_module",
        "polygon",
        "polyhedron",
        "pow",
        "projection",
        "rands",
        "render",
        "resize",
        "rotate",
        "rotate_extrude",
        "round",
        "scale",
        "search",
        "sign",
        "sin",
        "sphere",
        "sqrt",
        "square",
        "str",
        "surface",
        "tan",
        "text",
        "translate",
        "union",
        "version",
        "version_num"
      ]
    },
    contains: [
      hljs.modes.C_LINE_COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      NUMBERS,
      PREPROCESSOR,
      STRING,
      SPECIAL_VARIABLES,
      MODIFIERS,
      FUNCTIONS
    ]
  };
}
