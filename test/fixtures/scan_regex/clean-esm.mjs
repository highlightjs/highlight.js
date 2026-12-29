// Self-test fixture for tools/scan_regex — CLEAN grammar (expect zero findings).
export default function (hljs) {
  return {
    name: 'Clean ESM',
    contains: [
      hljs.COMMENT('//', '$'),
      { match: /\b(?:if|else|while|for)\b/, className: 'keyword' },
      { begin: /"/, end: /"/, className: 'string' },
      { match: /\d+(?:\.\d+)?/, className: 'number' }
    ]
  };
}