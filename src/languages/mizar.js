/*
Language: Mizar
Description: The Mizar Language is a formal language derived from the mathematical vernacular.
Website: http://mizar.org/language/
Category: scientific
*/

/** @type LanguageFn */
export default function(hljs) {
  // Mizar comments begin with "::" and run to the end of the line.
  const COMMENT = hljs.COMMENT(/::/, /$/);

  return {
    name: 'Mizar',
    keywords: {
      keyword: [
        'and',
        'as',
        'assume',
        'asymmetry',
        'attr',
        'be',
        'begin',
        'being',
        'by',
        'cases',
        'cluster',
        'coherence',
        'commutativity',
        'compatibility',
        'connectedness',
        'consider',
        'constructors',
        'contradiction',
        'correctness',
        'deffunc',
        'define',
        'definition',
        'definitions',
        'defpred',
        'end',
        'environ',
        'equals',
        'ex',
        'existence',
        'for',
        'from',
        'func',
        'hence',
        'holds',
        'idempotence',
        'iff',
        'implies',
        'in',
        'involutiveness',
        'irreflexivity',
        'is',
        'let',
        'means',
        'mode',
        'not',
        'notations',
        'now',
        'of',
        'or',
        'per',
        'pred',
        'projectivity',
        'proof',
        'provided',
        'reconsider',
        'redefine',
        'reflexivity',
        'registration',
        'registrations',
        'requirements',
        'reserve',
        'scheme',
        'schemes',
        'set',
        'st',
        'struct',
        'such',
        'suppose',
        'symmetry',
        'take',
        'that',
        'then',
        'theorem',
        'theorems',
        'thesis',
        'thus',
        'uniqueness',
        'vocabularies'
      ]
    },
    contains: [ COMMENT ]
  };
}
