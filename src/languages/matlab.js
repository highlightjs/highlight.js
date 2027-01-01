/*
Language: Matlab
Author: Denis Bardadym <bardadymchik@gmail.com>
Contributors: Eugene Nizhibitsky <nizhibitsky@ya.ru>, Egor Rogov <e.rogov@postgrespro.ru>
Website: https://www.mathworks.com/products/matlab.html
Category: scientific
*/

/*
  Formal syntax is not published, helpful link:
  https://github.com/kornilova-l/matlab-IntelliJ-plugin/blob/master/src/main/grammar/Matlab.bnf
*/

/** @type LanguageFn */
export default function(hljs) {
  const TRANSPOSE_RE = /('|\.')+/;

  const TRANSPOSE = {
    contains: [{ match: TRANSPOSE_RE }]
  };

  const FUNCTION_PARAMETERS = {
    scope: "params",
    variants: [
      {
        begin: /\(/,
        end: /\)/
      },
      {
        begin: /\[/,
        end: /\]/
      }
    ]
  };

  const FUNCTION = {
    beginKeywords: "function",
    end: /$/,
    contains: [
      hljs.inherit(hljs.modes.UNDERSCORE_TITLE, {
        scope: "title.function"
      }),
      FUNCTION_PARAMETERS
    ]
  };

  const BOOLEAN = {
    scope: "built_in",
    begin: /true|false/,
    starts: TRANSPOSE
  };

  const IDENTIFIER_TRANSPOSE = {
    match: /[a-zA-Z][A-Za-z0-9_]*('|\.')+/
  };

  // unlike `C_NUMBER_RE`, two dots are never a range: `1..*x` is `1.` and `.*`
  const NUMBER = {
    scope: "number",
    match: /-?(?:\b0[xX][a-fA-F0-9]+|(?:\b\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?)/,
    starts: TRANSPOSE
  };

  const SINGLE_QUOTED_STRING = hljs.inherit(hljs.modes.SINGLE_QUOTED_STRING, {
    contains: [{ match: /''/ }]
  });

  const CLOSING_DELIMITER = {
    begin: /\]|\}|\)/,
    starts: TRANSPOSE
  };

  const DOUBLE_QUOTED_STRING = hljs.inherit(hljs.modes.DOUBLE_QUOTED_STRING, {
    contains: [{ match: /""/ }],
    starts: TRANSPOSE
  });

  const BLOCK_COMMENT = hljs.modes.COMMENT(/^\s*%\{\s*$/, /^\s*%\}\s*$/);
  const LINE_COMMENT = hljs.modes.COMMENT(/%/, /$/);

  const KEYWORDS = {
    keyword: [
      "arguments",
      "break",
      "case",
      "catch",
      "classdef",
      "continue",
      "else",
      "elseif",
      "end",
      "enumeration",
      "events",
      "for",
      "function",
      "global",
      "if",
      "methods",
      "otherwise",
      "parfor",
      "persistent",
      "properties",
      "return",
      "spmd",
      "switch",
      "try",
      "while"
    ],
    built_in: [
      "abs",
      "accumarray",
      "acos",
      "acosd",
      "acosh",
      "acot",
      "acotd",
      "acoth",
      "acsc",
      "acscd",
      "acsch",
      "airy",
      "angle",
      "ans",
      "asec",
      "asecd",
      "asech",
      "asin",
      "asind",
      "asinh",
      "atan",
      "atan2",
      "atand",
      "atanh",
      "besselh",
      "besseli",
      "besselj",
      "besselk",
      "bessely",
      "beta",
      "betainc",
      "betaln",
      "blkdiag",
      "bsxfun",
      "cart2pol",
      "cart2sph",
      "cat",
      "ceil",
      "cellfun",
      "circshift",
      "compan",
      "complex",
      "conj",
      "cos",
      "cosd",
      "cosh",
      "cot",
      "cotd",
      "coth",
      "cplxpair",
      "cross",
      "csc",
      "cscd",
      "csch",
      "diag",
      "disp",
      "dot",
      "ellipj",
      "ellipke",
      "eps",
      "erf",
      "erfc",
      "erfcx",
      "erfinv",
      "exp",
      "expint",
      "expm1",
      "eye",
      "factor",
      "factorial",
      "figure",
      "find",
      "fix",
      "flipdim",
      "fliplr",
      "flipud",
      "floor",
      "freqspace",
      "gallery",
      "gamma",
      "gammainc",
      "gammaln",
      "gcd",
      "hadamard",
      "hankel",
      "hilb",
      "hold",
      "hsv2rgb",
      "hypot",
      "i",
      "imag",
      "ind2sub",
      "inf",
      "intersect",
      "invhilb",
      "ipermute",
      "isempty",
      "isequal",
      "isequalwithequalnans",
      "isfinite",
      "isinf",
      "ismember",
      "isnan",
      "isprime",
      "isreal",
      "isscalar",
      "isvector",
      "j",
      "lcm",
      "legend",
      "legendre",
      "length",
      "linspace",
      "log",
      "log10",
      "log1p",
      "log2",
      "logspace",
      "magic",
      "max",
      "mean",
      "meshgrid",
      "min",
      "mod",
      "nan",
      "nanmax",
      "nanmean",
      "nanmin",
      "nchoosek",
      "ndgrid",
      "ndims",
      "nextpow2",
      "nthroot",
      "num2cell",
      "numel",
      "ones",
      "pascal",
      "perms",
      "permute",
      "pi",
      "plot",
      "plot3",
      "pol2cart",
      "pow2",
      "primes",
      "procrustes",
      "psi",
      "rand",
      "randn",
      "rat",
      "rats",
      "readtable",
      "real",
      "reallog",
      "realmax",
      "realmin",
      "realpow",
      "realsqrt",
      "rem",
      "repmat",
      "reshape",
      "rgb2hsv",
      "rosser",
      "rot90",
      "round",
      "scatter",
      "scatter3",
      "sec",
      "secd",
      "sech",
      "shiftdim",
      "sign",
      "sin",
      "sind",
      "sinh",
      "size",
      "sort",
      "sortrows",
      "sph2cart",
      "sqrt",
      "squeeze",
      "sub2ind",
      "table",
      "tan",
      "tand",
      "tanh",
      "toeplitz",
      "tril",
      "triu",
      "type",
      "unwrap",
      "vander",
      "why",
      "wilkinson",
      "writetable",
      "zeros"
    ]
  };

  return {
    name: "Matlab",
    keywords: KEYWORDS,
    contains: [
      FUNCTION,
      BOOLEAN,
      IDENTIFIER_TRANSPOSE,
      NUMBER,
      SINGLE_QUOTED_STRING,
      CLOSING_DELIMITER,
      DOUBLE_QUOTED_STRING,
      BLOCK_COMMENT,
      LINE_COMMENT
    ]
  };
}
