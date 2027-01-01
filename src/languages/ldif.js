/*
Language: LDIF
Category: enterprise, config
Website: https://en.wikipedia.org/wiki/LDAP_Data_Interchange_Format
*/

/** @type LanguageFn */
export default function(hljs) {
  // An LDIF record is a sequence of "attribute: value" lines. Only the
  // attribute name (the key before the colon) is scoped; the value is left
  // plain. "dn:" is just one such attribute, so it needs no rule of its own.
  const ATTRIBUTE_NAME = {
    scope: 'attribute',
    match: /^\w+(?=:)/
  };

  // In ldapmodify-style LDIF change records, a line starting with "-" ends
  // the current modify operation and the next line begins a new one (the
  // "Separator Line" of the Sun/Oracle Directory Server LDIF format; the
  // convention is shared across OpenLDAP-family tooling and is not defined
  // by RFC 2849 itself).
  const OPERATION_SEPARATOR = {
    scope: 'literal',
    match: /^-/
  };

  return {
    name: 'LDIF',
    contains: [
      ATTRIBUTE_NAME,
      OPERATION_SEPARATOR,
      hljs.modes.HASH_COMMENT
    ]
  };
}
