// Self-test fixture for tools/scan_regex — DELIBERATELY vulnerable grammar.
// Each pattern is chosen to trip a specific shared-detector check:
//   /\d+\d+/          -> polynomial (adjacent unbounded quantifiers, shared charset)
//   /a[\1]b/          -> octal escape heuristic (\1 raw inside a character class;
//                        outside a class \1 parses as a BACKREFERENCE node, which
//                        the character-enter visitor intentionally does not flag)
// Do not copy these patterns into real grammars.
export default function (hljs) {
  return {
    name: 'Vuln ESM',
    contains: [
      hljs.COMMENT('#', '$'),
      { match: /(a+)+b/, scope: 'bad' },
      { match: /(?:[ab]|\w)+/, scope: 'bad' },
      { match: /\d+\d+/, scope: 'bad' },
      { match: /a[\1]b/, scope: 'bad' }
    ]
  };
}