'use strict';

// Shared regex-security detection — ONE implementation consumed by both the
// mocha suite (test/regex/index.mjs) and the standalone CLI
// (tools/scan_regex.mjs). Extracted 2026-12-28 with suite behavior frozen:
// same checks, same message texts, same cache semantics (a pattern string is
// analyzed once per cache instance and skipped thereafter — including after
// findings, which is the historical behavior; the CLI passes a FRESH cache
// per input file so every asset fully self-reports).

import { visitRegExpAST } from 'regexpp';
import { JS, Words, NFA, CharSet, isDisjointWith, getIntersectionWords } from 'refa';
import { underAStar, firstOf } from './analysis.js';
import { analyse } from 'scslre';

export function createCaches() {
  return { exp: {}, poly: {} };
}

/**
 * @param {{ ast: object, rulePath: string }} ctx
 * @returns {string[]} findings (full messages)
 */
export function checkOctalEscapes({ ast, rulePath }) {
  const messages = [];
  visitRegExpAST(ast.pattern, {
    onCharacterEnter(node) {
      if (/^\\(?:[1-9]|\d{2,})$/.test(node.raw)) {
        messages.push(`${rulePath}: Octal escape ${node.raw}.\n\n` +
          `Octal escapes can be confused with backreferences, so please do not use them.\n` +
          `To fix this, use a different escape method. ` +
          `Note that this could also be an invalid backreference, so be sure to carefully analyse the pattern.`);
      }
    }
  });
  return messages;
}

/**
 * @param {{ ast: object, pattern: RegExp|string, rulePath: string, cache: object }} ctx
 * @returns {string[]} findings (full messages)
 */
export function checkExponentialBacktracking({ ast, pattern, rulePath, cache }) {
  const messages = [];
  const patternStr = String(pattern);
  if (cache[patternStr] === false) {
    // we know that the pattern won't cause exp backtracking because we checked before
    return messages;
  }

  const parser = JS.Parser.fromAst(ast);
  /**
   * Parses the given element and creates its NFA.
   *
   * @param {import("refa").JS.ParsableElement} element
   * @returns {NFA}
   */
  function toNFA(element, debug = false) {
    const { expression, maxCharacter } = parser.parseElement(element, {
      backreferences: "disable",
      assertions: "disable",
    });
    return NFA.fromRegex(expression, { maxCharacter });
  }

  /**
   * Checks whether the alternatives of the given node are disjoint. If the alternatives are not disjoint
   * and the give node is a descendant of an effective Kleene star, then an error will be thrown.
   *
   * @param {CapturingGroup | Group | LookaroundAssertion} node
   * @returns {void}
   */
  function checkDisjointAlternatives(node) {
    if (!underAStar(node) || node.alternatives.length < 2) {
      return;
    }

    const alternatives = node.alternatives;

    const total = toNFA(alternatives[0]);
    total.withoutEmptyWord();
    for (let i = 1, l = alternatives.length; i < l; i++) {
      const a = alternatives[i];
      const current = toNFA(a);
      current.withoutEmptyWord();

      if (!isDisjointWith(total, current)) {
        messages.push(`${rulePath}: The alternative \`${a.raw}\` is not disjoint with at least one previous alternative.`
          + ` This will cause exponential backtracking.`
          + `\n\nTo fix this issue, you have to rewrite the ${node.type} \`${node.raw}\`.`
          + ` The goal is that all of its alternatives are disjoint.`
          + ` This means that if a (sub-)string is matched by the ${node.type}, then only one of its alternatives can match the (sub-)string.`
          + `\n\nExample: \`(?:[ab]|\\w|::)+\``
          + `\nThe alternatives of the group are not disjoint because the string "a" can be matched by both \`[ab]\` and \`\\w\`.`
          + ` In this example, the pattern by easily fixed because the \`[ab]\` is a subset of the \`\\w\`, so its enough to remove the \`[ab]\` alternative to get \`(?:\\w|::)+\` as the fixed pattern.`
          + `\nIn the real world, patterns can be a lot harder to fix.`
          + ` If you are trying to make the tests pass for a pull request but can\'t fix the issue yourself, then make the pull request (or commit) anyway.`
          + ` A maintainer will help you.`
          + `\n\nFull pattern:\n${pattern}`);
      } else if (i !== l - 1) {
        total.union(current);
      }
    }
  }

  visitRegExpAST(ast.pattern, {
    onCapturingGroupLeave: checkDisjointAlternatives,
    onGroupLeave: checkDisjointAlternatives,
    onAssertionLeave(node) {
      if (node.kind === "lookahead" || node.kind === "lookbehind") {
        checkDisjointAlternatives(node);
      }
    },

    onQuantifierLeave(node) {
      if (node.max < 10) {
        return; // not a star
      }
      if (node.element.type !== "CapturingGroup" && node.element.type !== "Group") {
        return; // not a group
      }

      // The idea here is the following:
      //
      // We have found a part `A*` of the regex (`A` is assumed to not accept the empty word). Let `I` be
      // the intersection of `A` and `A{2,}`. If `I` is not empty, then there exists a non-empty word `w`
      // that is accepted by both `A` and `A{2,}`. That means that there exists some `m>1` for which `w`
      // is accepted by `A{m}`.
      // This means that there are at least two ways `A*` can accept `w`. It can be accepted as `A` or as
      // `A{m}`. Hence there are at least 2^n ways for `A*` to accept the word `w{n}`. This is the main
      // requirement for exponential backtracking.
      //
      // This is actually only a crude approximation for the real analysis that would have to be done. We
      // would actually have to check the intersection `A{p}` and `A{p+1,}` for all p>0. However, in most
      // cases, the approximation is good enough.

      const nfa = toNFA(node.element, true);
      nfa.withoutEmptyWord();
      const twoStar = nfa.copy();
      twoStar.quantify(2, Infinity);

      if (!isDisjointWith(nfa, twoStar)) {
        const example = Words.fromUnicodeToString(firstOf(getIntersectionWords(nfa, twoStar)));

        messages.push(`${rulePath}: The quantifier \`${node.raw}\` ambiguous for all words ${JSON.stringify(example)}.repeat(n) for any n>1.`
          + ` This will cause exponential backtracking.`
          + `\n\nTo fix this issue, you have to rewrite the element (let's call it E) of the quantifier.`
          + ` The goal is modify E such that it is disjoint with repetitions of itself.`
          + ` This means that if a (sub-)string is matched by E, then it must not be possible for E{2}, E{3}, E{4}, etc. to match that (sub-)string.`
          + `\n\nExample: \`(?:\\w+|::)+\``
          + `\nThe problem lies in \`\\w+\` because \`\\w+\` and \`(?:\\w+){2}\` are not disjoint as the string "aa" is fully matched by both.`
          + ` In this example, the pattern by easily fixed by changing \`\\w+\` to \`\\w\`.`
          + `\nIn the real world, patterns can be a lot harder to fix.`
          + ` If you are trying to make the tests pass for a pull request but can\'t fix the issue yourself, then make the pull request (or commit) anyway.`
          + ` A maintainer will help you.`
          + `\n\nFull pattern:\n${pattern}`);
      }
    },
  });

  cache[patternStr] = false;
  return messages;
}

/**
 * @param {{ ast: object, pattern: RegExp|string, rulePath: string, cache: object }} ctx
 * @returns {string[]} findings (full messages)
 */
export function checkPolynomialBacktracking({ ast, pattern, rulePath, cache }) {
  const messages = [];
  const patternStr = String(pattern);
  if (cache[patternStr] === false) {
    // we know that the pattern won't cause poly backtracking because we checked before
    return messages;
  }

  const EMPTY = ast.flags.unicode ? CharSet.empty(0x10FFFF) : CharSet.empty(0xFFFF);

  /**
   * @param {Node} node
   * @returns {CharSet}
   */
  function toCharSet(node) {
    switch (node.type) {
      case "Alternative": {
        if (node.elements.length === 1) {
          return toCharSet(node.elements[0]);
        }
        return EMPTY;
      }
      case "CapturingGroup":
      case "Group": {
        let total = EMPTY;
        for (const item of node.alternatives) {
          total = total.union(toCharSet(item));
        }
        return total;
      }
      case "Character":
        return JS.createCharSet([node.value], ast.flags);
      case "CharacterClass": {
        const value = JS.createCharSet(node.elements.map(x => {
          if (x.type === "CharacterSet") {
            return x;
          } else if (x.type === "Character") {
            return x.value;
          } else {
            return { min: x.min.value, max: x.max.value };
          }
        }), ast.flags);
        if (node.negate) {
          return value.negate();
        } else {
          return value;
        }
      }
      case "CharacterSet":
        return JS.createCharSet([node], ast.flags);

      default:
        return EMPTY;
    }
  }

  /**
   * @param {Element} from
   * @returns {Element | null}
   */
  function getAfter(from) {
    const parent = from.parent;
    if (parent.type === "Quantifier") {
      return getAfter(parent);
    } else if (parent.type === "Alternative") {
      const index = parent.elements.indexOf(from);
      const after = parent.elements[index + 1];
      if (after) {
        return after;
      } else {
        const grandParent = parent.parent;
        if (grandParent.type === "Pattern") {
          return null;
        } else {
          return getAfter(grandParent);
        }
      }
    } else {
      throw Error("Unreachable");
    }
  }

  visitRegExpAST(ast.pattern, {
    onQuantifierLeave(node) {
      if (node.max !== Infinity) {
        return;
      }
      const char = toCharSet(node.element);
      tryReachUntil(getAfter(node), char, null);

      /**
       * @param {Quantifier} quantifier
       * @param {CharSet} char
       */
      function assertNoPoly(quantifier, char) {
        if (quantifier.max === Infinity) {
          const qChar = toCharSet(quantifier.element);
          if (qChar && !qChar.isDisjointWith(char)) {
            const intersection = qChar.intersect(char);
            const literal = JS.toLiteral({
              type: "Concatenation",
              elements: [
                { type: "CharacterClass", characters: intersection }
              ]
            })
            const lang = `/${literal.source}/${literal.flags}`;

            const rangeStr = patternStr.substring(node.start + 1, quantifier.end + 1);
            const rangeHighlight = `^${"~".repeat(node.end - node.start - 1)}${" ".repeat(quantifier.start - node.end)}^${"~".repeat(quantifier.end - quantifier.start - 1)}`;

            messages.push(`${rulePath}: Polynomial backtracking. By repeating any character that matches ${lang}, an attack string can be created.\n\n    ${rangeStr}\n    ${rangeHighlight}\n\nFull pattern:\n${patternStr}\n${" ".repeat(node.start + 1)}${rangeHighlight}`);
          }
        }
      }

      /**
       * @param {Element | null | undefined} element
       * @param {CharSet} char
       * @param {Element | null | undefined} until
       * @returns {CharSet}
       */
      function tryReachUntil(element, char, until) {
        if (!element || element == until || char.isEmpty) {
          return char;
        }

        const after = getAfter(element);

        if (element.type === "Quantifier") {
          assertNoPoly(element, char);
        }

        return tryReachUntil(after, goInto(element, after, char), until);
      }

      /**
       * @param {Element} element
       * @param {Element} after
       * @param {CharSet} char
       * @returns {CharSet}
       */
      function goInto(element, after, char) {
        switch (element.type) {
          case "Assertion": {
            if (element.kind === "lookahead" || element.kind === "lookbehind") {
              for (const alt of element.alternatives) {
                if (alt.elements.length > 0) {
                  tryReachUntil(alt.elements[0], char, after);
                }
              }
            }
            return EMPTY;
          }
          case "Group":
          case "CapturingGroup": {
            let total = EMPTY;
            for (const alt of element.alternatives) {
              if (alt.elements.length > 0) {
                total = total.union(tryReachUntil(alt.elements[0], char, after));
              } else {
                total = char;
              }
            }
            return total;
          }
          case "Character":
          case "CharacterClass":
          case "CharacterSet": {
            return char.intersect(toCharSet(element));
          }
          case "Quantifier": {
            if (element.min === 0) {
              goInto(element.element, after, char);
              return char;
            } else {
              return goInto(element.element, after, char);
            }
          }
          default:
            return EMPTY;
        }
      }
    },
  });

  cache[patternStr] = false;
  return messages;
}

// scslre: single-character super-linear analysis
// (https://github.com/RunDevelopment/scslre). Complements the heuristics above:
// in the 2026-12-29 bake-off it caught three real quadratic patterns (python
// integer literals, ruby heredoc guard, sas datalines) that stayed invisible to
// the NFA-based checks. See #4879.
//
// Scope notes:
// - scslre only proves attack strings that repeat a SINGLE character, so a clean
//   report is not a proof of linearity for multi-character tuples.
// - Move-type reports (the matching algorithm rescanning across input suffixes,
//   the #4529 family) are deliberately excluded from the gate: unanchored begins
//   are house style and would flag ~270 rules by design. They are audit-list
//   material, handled by targeted anchoring work like #4864 instead.

// Patterns scslre flags that we could NOT reproduce under attack during the
// bake-off. Keyed by exact pattern source. Remove the entry once someone
// reproduces a working payload or scslre improves.
const SCSLRE_ALLOWLIST = new Map([
  // yaml block-scalar header rule: Trade/exponential reported (pick=" "), but
  // three attack shapes (indent-blank runaway, backref-failing closers,
  // spaces-only lines) stayed linear to 32 KB. See #4879.
  ['[\\|>]([1-9][+-]?|[+-][1-9]?)?(?:[ \\t]+#[^\\n]*|[ \\t]*)\\n(?:[ ]*\\n)*( +)[^ ][^\\n]*\\n(?:(?:[ ]*\\n)*\\2[^\\n]+\\n?)*',
    'unreproduced in the 2026-12-29 bake-off (#4879)']
]);

/**
 * @param {{ pattern: RegExp|string, rulePath: string }} ctx
 * @returns {string[]} findings (full messages)
 */
export function checkScslre({ pattern, rulePath }) {
  const messages = [];
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern);

  if (SCSLRE_ALLOWLIST.has(re.source)) {
    return messages;
  }

  let result;
  try {
    result = analyse({ source: re.source, flags: re.flags }, {
      reportTypes: { Trade: true, Self: true, Move: false }
    });
  } catch (err) {
    // scslre throws SyntaxError for literals it cannot parse; the upstream
    // parseRegex gate already owns syntax validity, so stay silent there.
    // Anything else is an internal invariant failure inside scslre: let it
    // surface loudly instead of failing open as a silent pass (Neon review,
    // 2026-12-29).
    if (err instanceof SyntaxError) {
      return messages;
    }
    throw err;
  }

  for (const report of result.reports) {
    const degree = report.exponential ? 'exponential' : 'polynomial';
    const how = report.type === 'Self'
      ? 'a quantifier trading characters with itself across the iterations of its parent quantifier'
      : 'overlapping quantifiers trading characters between each other';
    messages.push(`${rulePath}: scslre reports ${degree} super-linear backtracking (${report.type}).`
      + `\n\nRepeating the character ${JSON.stringify(report.character.pick)} can force ${how}.`
      + `\n\nTo fix this, anchor the pattern, bound the quantifiers involved, or rewrite the overlapping sections so one repeated character cannot be distributed between them in multiple ways.`
      + `\n\nFull pattern:\n${re}`);
  }
  return messages;
}
