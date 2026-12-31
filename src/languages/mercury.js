/*
Language: Mercury
Author: mucaho <mkucko@gmail.com>
Description: Mercury is a logic/functional programming language which combines the clarity and expressiveness of declarative programming with advanced static analysis and error detection features.
Website: https://www.mercurylang.org
Category: functional
*/

/** @type LanguageFn */
export default function(hljs) {
  const KEYWORDS = {
    keyword: [
      "any_func",
      "any_pred",
      "atomic",
      "cc_multi",
      "cc_nondet",
      "det",
      "end_module",
      "erroneous",
      "external",
      "failure",
      "finalise",
      "finalize",
      "func",
      "implementation",
      "import_module",
      "include_module",
      "initialise",
      "initialize",
      "inst",
      "instance",
      "interface",
      "is",
      "mode",
      "module",
      "multi",
      "mutable",
      "nondet",
      "or_else",
      "pragma",
      "pred",
      "promise",
      "require_cc_multi",
      "require_cc_nondet",
      "require_complete_switch",
      "require_det",
      "require_erroneous",
      "require_failure",
      "require_multi",
      "require_nondet",
      "require_semidet",
      "semidet",
      "solver",
      "trace",
      "type",
      "typeclass",
      "use_module",
      "where"
    ],
    meta: [
      "affects_liveness",
      "attach_to_io_state",
      "can_pass_as_mercury_type",
      "check_termination",
      "does_not_affect_liveness",
      "does_not_terminate",
      "doesnt_affect_liveness",
      "fact_table",
      "foreign_code",
      "foreign_decl",
      "foreign_enum",
      "foreign_export",
      "foreign_export_enum",
      "foreign_import_module",
      "foreign_proc",
      "foreign_type",
      "inline",
      "local",
      "loop_check",
      "may_call_mercury",
      "may_duplicate",
      "may_modify_trail",
      "may_not_duplicate",
      "maybe_thread_safe",
      "memo",
      "minimal_model",
      "no_inline",
      "no_sharing",
      "not_thread_safe",
      "obsolete",
      "promise_equivalent_clauses",
      "promise_pure",
      "promise_semipure",
      "sharing",
      "source_file",
      "stable",
      "tabled_for_io",
      "terminates",
      "thread_safe",
      "trailed",
      "type_spec",
      "unknown_sharing",
      "untrailed",
      "will_not_call_mercury",
      "will_not_modify_trail",
      "will_not_throw_exception"
    ],
    built_in: [
      "all",
      "catch",
      "catch_any",
      "else",
      "fail",
      "false",
      "if",
      "impure",
      "impure_true",
      "not",
      "semidet_fail",
      "semidet_false",
      "semidet_true",
      "semipure",
      "some",
      "then",
      "true",
      "try"
    ]
  };

  const COMMENT = hljs.COMMENT("%", "$");

  const CHAR_CODE = {
    scope: "number",
    match: /\b0'(?:[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\n\r])/
  };

  const BINARY_NUMBER = {
    scope: "number",
    match: /\b0b[01_]*[01](?:_*[iu](?:8|16|32|64)?)?/
  };

  const OCTAL_NUMBER = {
    scope: "number",
    match: /\b0o[0-7_]*[0-7](?:_*[iu](?:8|16|32|64)?)?/
  };

  const HEX_NUMBER = {
    scope: "number",
    match: /\b0x[0-9a-fA-F_]*[0-9a-fA-F](?:_*[iu](?:8|16|32|64)?)?/
  };

  const SIMPLE_ESCAPE = /\\[abfnrtve]/;
  const HEX_ESCAPE = /\\x[0-9a-fA-F]+\\/;
  const OCTAL_ESCAPE = /\\[0-7]+\\/;
  const UNICODE_ESCAPE = hljs.regex.either(
    /\\u[0-9a-fA-F]{4}/,
    /\\U[0-9a-fA-F]{8}/
  );
  const PRINTF_FORMAT = /%[-+# *.0-9]*[dioxXucsfeEgGp]/;

  const STRING_FORMAT = {
    scope: "subst",
    match: hljs.regex.either(
      SIMPLE_ESCAPE,
      HEX_ESCAPE,
      OCTAL_ESCAPE,
      UNICODE_ESCAPE,
      PRINTF_FORMAT
    )
  };

  const STRING = hljs.inherit(hljs.modes.DOUBLE_QUOTED_STRING);
  STRING.contains = [STRING_FORMAT, ...STRING.contains.slice()];

  const IMPLICATION = {
    scope: "built_in",
    match: hljs.regex.either(/<=>/, /<=/, /=>/, /\/\\/, /\\\//)
  };

  const HEAD_BODY_CONJUNCTION = {
    scope: "built_in",
    match: hljs.regex.either(
      /(?<![!&*+./:<=>?@^~\\$#]):-(?![!&*+./:<=>?@^~\\$#])/,
      /(?<![!&*+./:<=>?@^~\\$#])-->(?![!&*+./:<=>?@^~\\$>#])/,
      /=/
    )
  };

  return {
    name: "Mercury",
    aliases: [
      "m",
      "moo"
    ],
    keywords: KEYWORDS,
    contains: [
      IMPLICATION,
      HEAD_BODY_CONJUNCTION,
      COMMENT,
      hljs.modes.C_BLOCK_COMMENT,
      CHAR_CODE,
      BINARY_NUMBER,
      OCTAL_NUMBER,
      HEX_NUMBER,
      hljs.modes.NUMBER,
      hljs.modes.SINGLE_QUOTED_STRING,
      STRING
    ]
  };
}
