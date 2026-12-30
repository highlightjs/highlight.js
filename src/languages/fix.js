/*
Language: FIX
Website: https://www.fixtrading.org/
Category: protocols
*/

/** @type LanguageFn */
export default function(hljs) {
  // FIX messages are sequences of tagged fields, each terminated by the
  // unit-separator control character (SOH, \u0001); the printable glyph \u2401
  // is accepted as a separator alias. Inside a field, the tag number comes
  // before '=' and the value after it, up to the next separator.

  // The tag number of a field, e.g. the "35" in "35=8".
  const TAG = {
    begin: /([^\u2401\u0001=]+)/,
    end: /=([^\u2401\u0001=]+)/,
    returnEnd: true,
    returnBegin: false,
    scope: 'attr'
  };

  // The value of a field, e.g. the "8" in "35=8", running up to the next
  // separator (which terminates the whole field).
  const VALUE = {
    begin: /=/,
    end: /([\u2401\u0001])/,
    excludeEnd: true,
    excludeBegin: true,
    scope: 'string'
  };

  // One complete field between separators: begins with any run of non-
  // separator characters, ends at a separator (kept out of the span), and
  // delegates the tag/value split to TAG and VALUE.
  const FIELD = {
    begin: /[^\u2401\u0001]+/,
    end: /[\u2401\u0001]/,
    excludeEnd: true,
    returnBegin: true,
    returnEnd: false,
    contains: [
      TAG,
      VALUE
    ]
  };

  return {
    name: 'FIX',
    case_insensitive: true,
    contains: [
      FIELD
    ]
  };
}
