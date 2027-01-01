/*
Syntax highlighting.
https://highlightjs.org/
*/

import Response from './lib/response.js';
import TokenTreeEmitter from './lib/token_tree.js';
import * as regex from './lib/regex.js';
import * as utils from './lib/utils.js';
import * as MODES from './lib/modes.js';
import { compileLanguage } from './lib/mode_compiler.js';
import * as packageJSON from '../package.json';
import * as logger from "./lib/logger.js";
import HTMLInjectionError from "./lib/html_injection_error.js";
import GRAMMAR_ALIASES from './lib/grammar_aliases.js';


/**
@typedef {import('highlight.js').Mode} Mode
@typedef {import('highlight.js').CompiledMode} CompiledMode
@typedef {import('highlight.js').CompiledScope} CompiledScope
@typedef {import('highlight.js').Language} Language
@typedef {import('highlight.js').HLJSApi} HLJSApi
@typedef {import('highlight.js').HLJSPlugin} HLJSPlugin
@typedef {import('highlight.js').PluginEvent} PluginEvent
@typedef {import('highlight.js').HLJSOptions} HLJSOptions
@typedef {import('highlight.js').LanguageFn} LanguageFn
@typedef {import('highlight.js').HighlightedHTMLElement} HighlightedHTMLElement
@typedef {import('highlight.js').BeforeHighlightContext} BeforeHighlightContext
@typedef {import('highlight.js/private').MatchType} MatchType
@typedef {import('highlight.js/private').EnhancedMatch} EnhancedMatch
@typedef {import('highlight.js/private').AnnotatedError} AnnotatedError
@typedef {import('highlight.js').HighlightAllOptions} HighlightAllOptions
@typedef {import('highlight.js').HighlightOptions} HighlightOptions
@typedef {import('highlight.js').HighlightResult} HighlightResult
*/


const escape = utils.escapeHTML;
const inherit = utils.inherit;
const NO_MATCH = Symbol("nomatch");

/**
 * @param {any} hljs - object that is extended (legacy)
 * @returns {HLJSApi}
 */
const HighlightJS = function() {
  let hljs = {};

  // Global internal variables used within the highlight.js library.
  /** @type {Record<string, Language>} */
  const languages = Object.create(null);
  /** @type {Record<string, string>} */
  const aliases = Object.create(null);
  /** @type {Record<string, { id: string, url?: string }>} */
  const grammarModules = Object.create(null);
  /** @type {HLJSPlugin[]} */
  const plugins = [];

  // safe/production mode - swallows more errors, tries to keep running
  // even if a single syntax or parse hits a fatal error
  let SAFE_MODE = true;
  const LANGUAGE_NOT_FOUND = "Could not find the language '{}', did you forget to load/include a language module?";
  /** @type {Language} */
  const PLAINTEXT_LANGUAGE = { name: 'Plain text', contains: [] };

  // Global options used when within external APIs. This is modified when
  // calling the `hljs.configure` function.
  /** @type HLJSOptions */
  let options = {
    noHighlightRe: /^(no-?highlight)$/i,
    languageDetectRe: /\blang(?:uage)?-([\w-]+)\b/i,
    classPrefix: 'hljs-',
    cssSelector: 'pre code',
    // prefix for dynamic grammar imports; null = derive from import.meta.url
    // final URL = grammarPath + canonicalId + ".js"
    grammarPath: null,
    // beta configuration options, subject to change, welcome to discuss
    // https://github.com/highlightjs/highlight.js/issues/1086
    __emitter: TokenTreeEmitter
  };

  /** @type {Map<string, Promise<Language|undefined>>} */
  const languageLoads = new Map();

  /* Utility functions */

  /**
   * Tests a language name to see if highlighting should be skipped
   * @param {string} languageName
   */
  function shouldNotHighlight(languageName) {
    return options.noHighlightRe.test(languageName);
  }

  function hasOnlyPlainMarkElements(element) {
    return Array.from(element.children).every((child) => {
      if (child.tagName !== 'MARK' || child.attributes.length !== 0) return false;
      return Array.from(child.childNodes).every((node) => node.nodeType === 3);
    });
  }

  /**
   * Detect a requested language from element classes without requiring its
   * grammar to be registered yet.
   * @param {HighlightedHTMLElement} block
   * @returns {string|undefined}
   */
  function blockLanguage(block) {
    let classes = block.className + ' ';

    classes += block.parentNode ? block.parentNode.className : '';

    // language-* takes precedence over non-prefixed class names.
    const match = options.languageDetectRe.exec(classes);
    if (match) {
      return match[1];
    }

    return classes
      .split(/\s+/)
      .find((_class) => shouldNotHighlight(_class) || getLanguage(_class) || resolveGrammarId(_class));
  }

  /**
   * @param {string} nameOrAlias
   * @returns {string|undefined}
   */
  function resolveGrammarId(nameOrAlias) {
    if (!nameOrAlias) return;
    const key = String(nameOrAlias).toLowerCase();
    if (grammarModules[key]) return grammarModules[key].id;
    if (GRAMMAR_ALIASES[key]) return GRAMMAR_ALIASES[key];
    if (aliases[key]) return aliases[key];
    // A manually registered grammar need not have a module or aliases.
    if (languages[key]) return key;
  }

  /**
   * @param {string} nameOrAlias
   * @param {string} canonicalId
   * @returns {string|undefined}
   */
  function resolveGrammarUrl(nameOrAlias, canonicalId) {
    const keys = [
      String(nameOrAlias || '').toLowerCase(),
      String(canonicalId || '').toLowerCase()
    ];
    for (const key of keys) {
      if (key && grammarModules[key] && grammarModules[key].url) {
        return grammarModules[key].url;
      }
    }
  }

  /**
   * Default grammar directory: sibling `languages/` next to this module.
   * @returns {string}
   */
  function defaultGrammarPath() {
    return new URL('./languages/', import.meta.url).href;
  }

  /**
   * @param {string|null|undefined} [path]
   * @returns {string}
   */
  function normalizeGrammarPath(path) {
    // eslint-disable-next-line no-undefined
    if (path === undefined || path === null || path === '') {
      path = defaultGrammarPath();
    }
    return path.endsWith('/') ? path : `${path}/`;
  }

  /**
   * @param {string} lookupName
   * @param {string} languageName
   * @param {string} [url]
   */
  function rememberGrammarModule(lookupName, languageName, url) {
    const key = String(lookupName).toLowerCase();
    const previous = grammarModules[key];
    const entry = { id: languageName };
    // Only carry the previous URL over when it belongs to the same language;
    // re-binding an alias to a different language must not inherit the old
    // module's URL.
    const previousUrl = previous && previous.id === languageName ? previous.url : null;
    const resolvedUrl = url || previousUrl;
    // eslint-disable-next-line no-undefined
    if (resolvedUrl !== undefined && resolvedUrl !== null && resolvedUrl !== '') {
      entry.url = resolvedUrl;
    }
    grammarModules[key] = entry;
  }

  /**
   * @param {string} nameOrAlias
   * @param {{ grammarPath?: string }} [opts]
   * @returns {Promise<Language|undefined>}
   */
  function loadLanguage(nameOrAlias, opts = {}) {
    // Already-registered grammars resolve immediately, whether reached by
    // name or alias; this includes registerLanguage() grammars without
    // aliases, which have no grammar-module entry for resolveGrammarId.
    const direct = getLanguage(nameOrAlias);
    if (direct) return Promise.resolve(direct);

    const canonical = resolveGrammarId(nameOrAlias);
    if (!canonical) {
      return Promise.reject(new Error(LANGUAGE_NOT_FOUND.replace("{}", nameOrAlias)));
    }

    const registered = getLanguage(canonical);
    if (registered) return Promise.resolve(registered);

    const existing = languageLoads.get(canonical);
    if (existing) return existing;

    let url = resolveGrammarUrl(nameOrAlias, canonical);
    if (!url) {
      try {
        // eslint-disable-next-line no-undefined
        const pathOpt = opts.grammarPath !== undefined ? opts.grammarPath : options.grammarPath;
        url = `${normalizeGrammarPath(pathOpt)}${canonical}.js`;
      } catch (err) {
        return Promise.reject(err);
      }
    }

    const pending = import(url)
      .then((mod) => {
        const fn = mod && mod.default;
        if (typeof fn !== 'function') {
          throw new Error(`Grammar module for '${canonical}' does not export a default language function (${url})`);
        }
        registerLanguage(canonical, fn);
        return getLanguage(canonical);
      })
      .finally(() => {
        languageLoads.delete(canonical);
      });

    languageLoads.set(canonical, pending);
    return pending;
  }

  /**
   * @param {string[]} namesOrAliases
   * @param {{ grammarPath?: string }} [opts]
   * @returns {Promise<Array<Language|undefined>>}
   */
  function loadLanguages(namesOrAliases, opts = {}) {
    return Promise.all((namesOrAliases || []).map((name) => loadLanguage(name, opts)));
  }

  /**
   * Core highlighting function.
   *
   * @param {string} code - the code to highlight
   * @param {HighlightOptions} options - options, including the language to
   *   use for highlighting
   *
   * @returns {HighlightResult} Result - an object that represents the result
   * @property {string} language - the language name
   * @property {string} value - the highlighted HTML code
   * @property {string} code - the original raw code
   * @property {CompiledMode[]} top - mode stack (continuation)
   * @property {boolean} illegal - indicates whether any illegal matches were found
  */
  function highlight(code, options) {
    const languageName = options.language;

    /** @type {BeforeHighlightContext} */
    const context = {
      code,
      language: languageName
    };
    // the plugin can change the desired language or the code to be highlighted
    // just be changing the object it was passed
    fire("before:highlight", context);

    // normalize whitespace so grammars only see LF and horizontal spaces
    // (#3298, #4686)
    context.code = context.code
      .replace(/\r\n?/g, "\n")
      .replace(/[\f\v]/g, " ");
    // a before plugin can usurp the result completely by providing it's own
    // in which case we don't even need to call highlight
    const result = context.result
      ? context.result
      : _highlight(context.language, context.code);

    result.code = context.code;
    // the plugin can change anything in result to suite it
    fire("after:highlight", result);

    return result;
  }

  /**
   * private highlight that's used internally and does not fire callbacks
   *
   * @param {string} languageName - the language to use for highlighting
   * @param {string} codeToHighlight - the code to highlight
    * @param {CompiledMode[]?} [continuation] - mode stack to resume, if any
    * @param {Record<string, any>} [inheritedContext] - `_priv_context` from
    *   the enclosing parse, inherited by sub-language parses
    * @returns {HighlightResult} - result of the highlight operation
   */
  function _highlight(languageName, codeToHighlight, continuation, inheritedContext) {
    function processKeywords() {
      if (!top.keywords) {
        emitter.addText(modeBuffer);
        return;
      }

      let lastIndex = 0;
      top.keywordPatternRe.lastIndex = 0;
      let match = top.keywordPatternRe.exec(modeBuffer);
      let buf = "";

      while (match) {
        buf += modeBuffer.substring(lastIndex, match.index);
        const word = language.case_insensitive ? match[0].toLowerCase() : match[0];
        const scope = top.keywords[word];
        if (scope) {
          emitter.addText(buf);
          buf = "";

          const finalScope = language.scopeAliases[scope] || scope;
          emitKeyword(match[0], finalScope);
        } else {
          buf += match[0];
        }
        lastIndex = top.keywordPatternRe.lastIndex;
        match = top.keywordPatternRe.exec(modeBuffer);
      }
      buf += modeBuffer.substring(lastIndex);
      emitter.addText(buf);
    }

    /** @param {CompiledMode} mode */
    function subLanguageOf(mode) {
      // v12 has no language detection: an array subLanguage is accepted for
      // compatibility and its first entry is used, exactly like a string.
      return Array.isArray(mode.subLanguage) ? mode.subLanguage[0] : mode.subLanguage;
    }

    /** @param {string} subLanguage */
    function continuationMapForCurrentMode(subLanguage) {
      const index = modeStack.length - 1;
      const existing = continuationMapStack[index];
      if (existing) return existing;

      // Sibling blocks share by language. A nested block of the same
      // language starts fresh and keeps its own state across buffer flushes.
      const hasSameSublanguageAncestor = modeStack.slice(0, index)
        .some((mode) => subLanguageOf(mode) === subLanguage);
      const continuations = hasSameSublanguageAncestor ? {} : sharedContinuationMap;
      continuationMapStack[index] = continuations;
      return continuations;
    }

    function processSubLanguage() {
      if (modeBuffer === "") return;

      const subLanguage = subLanguageOf(top);
      if (!subLanguage || !languages[subLanguage]) {
        // Unknown or missing language — plain text, the same fallback the
        // string path has always had.
        emitter.addText(modeBuffer);
        return;
      }

<<<<<<< HEAD
      const continuations = continuationMapForCurrentMode(subLanguage);
      const result = _highlight(subLanguage, modeBuffer, continuations[subLanguage]);
=======
      const result = _highlight(subLanguage, modeBuffer, continuations[subLanguage], _priv_context);
>>>>>>> origin/feat/match-priv-context
      continuations[subLanguage] = /** @type {CompiledMode[]} */ (result._top);
      emitter.__addSublanguage(result._emitter, result.language);
    }

    function processBuffer() {
      if (top.subLanguage != null) {
        processSubLanguage();
      } else {
        processKeywords();
      }
      modeBuffer = '';
    }

    /**
     * @param {string} text
     * @param {string} scope
     */
    function emitKeyword(keyword, scope) {
      if (keyword === "") return;

      emitter.startScope(scope);
      emitter.addText(keyword);
      emitter.endScope();
    }

    /**
     * @param {CompiledScope} scope
     * @param {RegExpMatchArray} match
     */
    function emitMultiClass(scope, match) {
      let i = 1;
      const max = match.length - 1;
      while (i <= max) {
        if (!scope._emit[i]) { i++; continue; }
        const klass = language.scopeAliases[scope[i]] || scope[i];
        const text = match[i];
        if (klass) {
          emitKeyword(text, klass);
        } else {
          modeBuffer = text;
          processKeywords();
          modeBuffer = "";
        }
        i++;
      }
    }

    /**
     * @param {CompiledMode} mode - new mode to start
     * @param {RegExpMatchArray} match
     */
    function startNewMode(mode, match) {
      if (mode.scope && typeof mode.scope === "string") {
        emitter.openNode(language.scopeAliases[mode.scope] || mode.scope);
      }
      if (mode.beginScope) {
        // beginScope just wraps the begin match itself in a scope
        if (mode.beginScope._wrap) {
          emitKeyword(modeBuffer, language.scopeAliases[mode.beginScope._wrap] || mode.beginScope._wrap);
          modeBuffer = "";
        } else if (mode.beginScope._multi) {
          // at this point modeBuffer should just be the match
          emitMultiClass(mode.beginScope, match);
          modeBuffer = "";
        }
      }

      modeStack.push(mode);
      continuationMapStack.push(null);
      top = mode;
      return top;
    }

    /**
     * @param {number} stackIndex - index in modeStack of the mode to potentially end
     * @param {RegExpMatchArray & { type?: MatchType, position?: number }} match - the scanner match
     * @returns {{index: number, match: RegExpMatchArray} | null} - the mode whose
     *   end matched, together with that mode's own match. The scanner match
     *   can cover different text (e.g. a shorter child end), so end handling
     *   must use the accepted mode's match, not the scanner's.
     */
    function endOfMode(stackIndex, match) {
      const mode = modeStack[stackIndex];
      const ownMatch = regex.execAt(mode.endRe, codeToHighlight, match.index);

      if (ownMatch) {
        if (!mode["on:end"]) return { index: stackIndex, match: ownMatch };

        // In a combined terminator the child's groups precede the parent's.
        // An inherited end needs the captures from its own expression.
        const endMatch = stackIndex === modeStack.length - 1
          ? match
          : Object.assign(ownMatch, { type: match.type, position: match.position });
        const resp = new Response(mode);
        mode["on:end"](endMatch, resp);
        if (!resp.isMatchIgnored) return { index: stackIndex, match: endMatch };
      }
      // even if on:end fires an `ignore` it's still possible
      // that we might trigger the end node because of a parent mode
      if (mode.endsWithParent && stackIndex > 0) {
        return endOfMode(stackIndex - 1, match);
      }
      return null;
    }

    /**
     * Handle matching but then ignoring a sequence of text
     *
     * @param {string} lexeme - string containing full match text
     */
    function doIgnore(lexeme) {
      if (top.matcher.regexIndex === 0) {
        // no more regexes to potentially match here, so we move the cursor forward one
        // space
        modeBuffer += lexeme[0];
        return 1;
      } else {
        // no need to move the cursor, we still have additional regexes to try and
        // match at this very spot
        resumeScanAtSamePosition = true;
        return 0;
      }
    }

    /**
     * Handle the start of a new potential mode match
     *
     * @param {EnhancedMatch} match - the current match
     * @returns {number} how far to advance the parse cursor
     */
    function doBeginMatch(match) {
      const lexeme = match[0];
      const newMode = match.rule;

      const resp = new Response(newMode);
      // first internal before callbacks, then the public ones
      const beforeCallbacks = [newMode.__beforeBegin, newMode["on:begin"]];
      for (const cb of beforeCallbacks) {
        if (!cb) continue;
        cb(match, resp);
        if (resp.isMatchIgnored) return doIgnore(lexeme);
      }

      if (newMode.skip) {
        modeBuffer += lexeme;
      } else {
        if (newMode.excludeBegin) {
          modeBuffer += lexeme;
        }
        processBuffer();
        if (!newMode.returnBegin && !newMode.excludeBegin) {
          modeBuffer = lexeme;
        }
      }
      startNewMode(newMode, match);
      return newMode.returnBegin ? 0 : lexeme.length;
    }

    /**
     * Handle the potential end of mode
     *
     * @param {RegExpMatchArray} match - the current match
     */
    function doEndMatch(match) {
      const accepted = endOfMode(modeStack.length - 1, match);
      if (accepted === null) { return NO_MATCH; }
      const matchedIndex = accepted.index;
      match = accepted.match;
      const lexeme = match[0];

      // endsParent changes how far we pop, not which end matched.
      let endIndex = matchedIndex;
      while (modeStack[endIndex].endsParent && endIndex > 0) {
        endIndex--;
      }
      const endMode = modeStack[endIndex];
      const origin = top;
      if (top.endScope && top.endScope._wrap) {
        processBuffer();
        emitKeyword(lexeme, top.endScope._wrap);
      } else if (top.endScope && top.endScope._multi && matchedIndex === modeStack.length - 1) {
        processBuffer();
        emitMultiClass(top.endScope, match);
      } else if (origin.skip) {
        modeBuffer += lexeme;
      } else {
        if (!(origin.returnEnd || origin.excludeEnd)) {
          modeBuffer += lexeme;
        }
        processBuffer();
        if (origin.excludeEnd) {
          modeBuffer = lexeme;
        }
      }
      // pop through endMode (leave its parent on top)
      while (modeStack.length > endIndex) {
        if (top.scope) {
          emitter.closeNode();
        }
        modeStack.pop();
        continuationMapStack.pop();
        top = modeStack[modeStack.length - 1];
      }
      if (endMode.starts) {
        startNewMode(endMode.starts, match);
      }
      return origin.returnEnd ? 0 : lexeme.length;
    }

    function processContinuations() {
      // reopen scopes for modes above the language root (index 0)
      for (let i = 1; i < modeStack.length; i++) {
        const scope = modeStack[i].scope;
        if (scope) {
          emitter.openNode(scope);
        }
      }
    }

    /** @type {{type?: MatchType, index?: number, rule?: Mode}}} */
    let lastMatch = {};

    /**
     *  Process an individual match
     *
     * @param {string} textBeforeMatch - text preceding the match (since the last match)
     * @param {EnhancedMatch} [match] - the match itself
     */
    function processLexeme(textBeforeMatch, match) {
      if (match) match._priv_context = _priv_context;
      const lexeme = match && match[0];

      // add non-matched text to the current mode buffer
      modeBuffer += textBeforeMatch;

      if (lexeme == null) {
        processBuffer();
        return 0;
      }

      // we've found a 0 width match and we're stuck, so we need to advance
      // this happens when we have badly behaved rules that have optional matchers to the degree that
      // sometimes they can end up matching nothing at all
      // Ref: https://github.com/highlightjs/highlight.js/issues/2140
      if (lastMatch.type === "begin" && match.type === "end" && lastMatch.index === match.index && lexeme === "") {
        // spit the "skipped" character that our regex choked on back into the output sequence
        modeBuffer += codeToHighlight.slice(match.index, match.index + 1);
        if (!SAFE_MODE) {
          /** @type {AnnotatedError} */
          const err = new Error(`0 width match regex (${languageName})`);
          err.languageName = languageName;
          err.badRule = lastMatch.rule;
          throw err;
        }
        return 1;
      }
      lastMatch = match;

      if (match.type === "begin") {
        return doBeginMatch(match);
      } else if (match.type === "end") {
        const processed = doEndMatch(match);
        if (processed !== NO_MATCH) {
          return processed;
        }
      }

      // edge case for when illegal matches $ (end of line/text) which is technically
      // a 0 width match but not a begin/end match, so it's not caught by the
      // begin/end handling; ignored illegal matches remain ordinary text in
      // the current mode
      if (match.type === "illegal" && lexeme === "") {
        if (match.index === codeToHighlight.length) {
          // we have matched the end of the text, so we can stop without
          // hacking modeBuffer
        } else {
          // matched literal `\n` (with `$`) so we must manually add the newline
          // itself to the modeBuffer so it is not lost when we advance the cursor
          modeBuffer += "\n";
        }
        return 1;
      }

      // infinite loops are BAD, this is a last ditch catch all. if we have a
      // decent number of iterations yet our index (cursor position in our
      // parsing) still 3x behind our index then something is very wrong
      // so we bail
      if (iterations > 100000 && iterations > match.index * 3) {
        const err = new Error('potential infinite loop, way more iterations than matches');
        throw err;
      }

      /*
      Why might be find ourselves here?  An potential end match that was
      triggered but could not be completed.  IE, `doEndMatch` returned NO_MATCH.
      (this could be because a callback requests the match be ignored, etc)

      This causes no real harm other than stopping a few times too many.
      */

      modeBuffer += lexeme;
      return lexeme.length;
    }

    const language = getLanguage(languageName);
    if (!language) {
      logger.error(LANGUAGE_NOT_FOUND.replace("{}", languageName));
      throw new Error('Unknown language: "' + languageName + '"');
    }

    const md = compileLanguage(language);
    // EXPERIMENTAL MVP: one `_priv_context` per top-level parse, shared
    // with callbacks via the Match object (`match._priv_context`) and
    // inherited by sub-language parses. See #4634.
    const _priv_context = inheritedContext || {};
    let result = '';
    /** @type {CompiledMode[]} */
    const modeStack = continuation ? continuation.slice() : [md];
    /** @type {CompiledMode} */
    let top = modeStack[modeStack.length - 1];
    /** @type {Record<string, CompiledMode[]>} */
    const sharedContinuationMap = {};
    // Each mode caches its choice of shared or private map on first use.
    /** @type {(Record<string, CompiledMode[]> | null)[]} */
    const continuationMapStack = modeStack.map(() => null);
    const emitter = new options.__emitter(options);
    processContinuations();
    let modeBuffer = '';
    let index = 0;
    let iterations = 0;
    let resumeScanAtSamePosition = false;

    try {
      if (!language.__emitTokens) {
        top.matcher.considerAll();

        for (;;) {
          iterations++;
          if (resumeScanAtSamePosition) {
            // only regexes not matched previously will now be
            // considered for a potential match
            resumeScanAtSamePosition = false;
          } else {
            top.matcher.considerAll();
          }
          top.matcher.lastIndex = index;

          const match = top.matcher.exec(codeToHighlight);
          // console.log("match", match[0], match.rule && match.rule.begin)

          if (!match) break;

          const beforeMatch = codeToHighlight.substring(index, match.index);
          const processedCount = processLexeme(beforeMatch, match);
          index = match.index + processedCount;
        }
        processLexeme(codeToHighlight.substring(index));
      } else {
        language.__emitTokens(codeToHighlight, emitter);
      }

      emitter.finalize();
      result = emitter.toHTML();

      return {
        language: languageName,
        value: result,
        illegal: false,
        _emitter: emitter,
        _top: modeStack
      };
    } catch (err) {
      // No throw site produces an "Illegal ..." message anymore (illegal
      // matches are always ignored), so there is nothing special to catch
      // here: any error is a real error, soft-failing in safe mode and
      // throwing otherwise.
      if (SAFE_MODE) {
        return {
          language: languageName,
          value: escape(codeToHighlight),
          illegal: false,
          errorRaised: err,
          _emitter: emitter,
          _top: modeStack
        };
      } else {
        throw err;
      }
    }
  }

  /**
   * Builds new class name for block given the language name
   *
   * @param {HTMLElement} element
   * @param {string} [currentLang]
   * @param {string} [resultLang]
   */
  function updateClassName(element, currentLang, resultLang) {
    const language = (currentLang && aliases[currentLang]) || resultLang;

    element.classList.add("hljs");
    const langName = language || resultLang;
    if (langName) {
      element.classList.add(`language-${langName}`);
    } else {
      element.classList.add("language-plaintext");
    }
  }

  /**
   * Applies highlighting to a DOM node containing code.
   *
   * @param {HighlightedHTMLElement} element - the HTML element to highlight
   * @returns {Promise<void>}
  */
  async function highlightElement(element) {
    /** @type HTMLElement */
    let node = null;
    const language = blockLanguage(element);

    if (!language || shouldNotHighlight(language)) return;

    fire("before:highlightElement",
      { el: element, language });

    if (element.dataset.highlighted) {
      console.log("Element previously highlighted. To highlight again, first unset `dataset.highlighted`.", element);
      return;
    }

    // Existing markup is potentially an HTML injection attack. Plain mark
    // elements are tolerated on input (they do not survive highlighting;
    // the output is rebuilt from textContent); everything else throws.
    if (element.children.length > 0 && !hasOnlyPlainMarkElements(element)) {
      console.warn("One of your code blocks includes unescaped HTML. This is a potentially serious security risk.");
      console.warn("https://github.com/highlightjs/highlight.js/wiki/security");
      console.warn("The element with unescaped HTML:");
      console.warn(element);
      const err = new HTMLInjectionError(
        "One of your code blocks includes unescaped HTML.",
        element.innerHTML
      );
      throw err;
    }

    if (!getLanguage(language)) {
      await loadLanguage(language);
    }

    node = element;
    const text = node.textContent;
    const result = highlight(text, { language });

    element.innerHTML = result.value;
    element.dataset.highlighted = "yes";
    updateClassName(element, language, result.language);
    element.result = {
      language: result.language
    };

    fire("after:highlightElement", { el: element, result, text });
  }

  /**
   * Updates highlight.js global options with the passed options
   *
   * @param {Partial<HLJSOptions>} userOptions
   */
  function configure(userOptions) {
    options = inherit(options, userOptions);
  }

  /**
   * auto-highlights all pre>code elements on the page (or within a given root)
   *
   * @param {HighlightAllOptions} [userOptions]
   * @returns {Promise<void>}
   */
  function highlightAll(userOptions) {
    const root = (userOptions && userOptions.root) || document;

    // if we are called too early in the loading process
    if (root === document && document.readyState === "loading") {
      return new Promise((resolve, reject) => {
        window.addEventListener('DOMContentLoaded', () => {
          highlightAll(userOptions).then(resolve, reject);
        }, { once: true });
      });
    }

    const blocks = Array.from(root.querySelectorAll(options.cssSelector));
    return Promise.all(blocks.map((element) => highlightElement(element))).then(() => {});
  }

  /**
   * v12 registry invariant: identifiers are strictly lowercase. A mixed-case
   * name registers under one spelling while every lookup normalizes to another
   * (#4827); half-working silently is worse than failing at the door, so the
   * write side rejects uppercase outright. Reads stay case-insensitive.
   *
   * @param {string} name - identifier being written to the registry
   * @param {string} what - human-readable kind, for the error message
   */
  function assertCanonicalName(name, what) {
    const text = typeof name === 'string' ? name : String(name);
    if (/\p{Lu}/u.test(text)) {
      throw new TypeError(`${what} must be lowercase; got ${JSON.stringify(text)} (v12 registry invariant)`);
    }
  }

  /**
   * Register a language grammar module
   *
   * @param {string} languageName
   * @param {LanguageFn} languageDefinition
   */
  function registerLanguage(languageName, languageDefinition) {
    assertCanonicalName(languageName, 'language name');
    let lang = null;
    try {
      lang = languageDefinition(hljs);
    } catch (error) {
      logger.error("Language definition for '{}' could not be registered.".replace("{}", languageName));
      // hard or soft error
      if (!SAFE_MODE) { throw error; } else { logger.error(error); }
      // languages that have serious errors are replaced with essentially a
      // "plaintext" stand-in so that the code blocks will still get normal
      // css classes applied to them - and one bad language won't break the
      // entire highlighter
      lang = PLAINTEXT_LANGUAGE;
    }
    // give it a temporary name if it doesn't have one in the meta-data
    if (!lang.name) lang.name = languageName;
    languages[languageName] = lang;
    lang.rawDefinition = languageDefinition.bind(null, hljs);

    if (lang.aliases) {
      registerAliases(lang.aliases, { languageName });
    }
  }

  /**
   * Remove a language grammar module
   *
   * @param {string} languageName
   */
  function unregisterLanguage(languageName) {
    assertCanonicalName(languageName, 'language name');
    delete languages[languageName];
    for (const alias of Object.keys(aliases)) {
      if (aliases[alias] === languageName) {
        delete aliases[alias];
      }
    }
    for (const key of Object.keys(grammarModules)) {
      if (grammarModules[key].id === languageName) {
        delete grammarModules[key];
      }
    }
  }

  /**
   * @returns {string[]} List of language internal names
   */
  function listLanguages() {
    return Object.keys(languages);
  }

  /**
   * @param {string} name - name of the language to retrieve
   * @returns {Language | undefined}
   */
  function getLanguage(name) {
    name = (name || '').toLowerCase();
    return languages[name] || languages[aliases[name]];
  }

  /**
   *
   * @param {string|string[]} aliasList - single alias or list of aliases
   * @param {{languageName: string, url?: string}} opts
   */
  function registerAliases(aliasList, { languageName, url } = {}) {
    if (!languageName) {
      throw new Error('registerAliases requires { languageName }');
    }
    assertCanonicalName(languageName, 'languageName option');
    if (typeof aliasList === 'string') {
      aliasList = [aliasList];
    }
    if (!aliasList) aliasList = [];

    // Validate every alias before mutating any registry state, so a rejected
    // (e.g. mixed-case or non-string) alias late in the list cannot leave
    // partial state behind (atomicity).
    aliasList.forEach((alias) => {
      if (typeof alias !== 'string') {
        throw new TypeError(`alias must be a string; got ${typeof alias} ${JSON.stringify(alias)} (v12 registry invariant)`);
      }
      assertCanonicalName(alias, 'alias');
    });

    rememberGrammarModule(languageName, languageName, url);
    aliasList.forEach((alias) => {
      aliases[alias.toLowerCase()] = languageName;
      rememberGrammarModule(alias, languageName, url);
    });
  }

  /**
   * @param {HLJSPlugin} plugin
   */
  function addPlugin(plugin) {
    plugins.push(plugin);
  }

  /**
   * @param {HLJSPlugin} plugin
   */
  function removePlugin(plugin) {
    const index = plugins.indexOf(plugin);
    if (index !== -1) {
      plugins.splice(index, 1);
    }
  }

  /**
   *
   * @param {PluginEvent} event
   * @param {any} args
   */
  function fire(event, args) {
    const cb = event;
    plugins.forEach(function(plugin) {
      if (plugin[cb]) {
        plugin[cb](args);
      }
    });
  }

  /* Interface definition */
  Object.assign(hljs, {
    highlight,
    highlightAll,
    highlightElement,
    configure,
    registerLanguage,
    unregisterLanguage,
    listLanguages,
    getLanguage,
    registerAliases,
    loadLanguage,
    loadLanguages,
    inherit,
    addPlugin,
    removePlugin
  });

  hljs.debugMode = function() { SAFE_MODE = false; };
  hljs.safeMode = function() { SAFE_MODE = true; };
  hljs.versionString = packageJSON.version;
  // returns a new instance of the highlighter to be used for extensions
  // check https://github.com/wooorm/lowlight/issues/47
  hljs.newInstance = () => HighlightJS();

  hljs.regex = {
    concat: regex.concat,
    lookahead: regex.lookahead,
    negativeLookahead: regex.negativeLookahead,
    either: regex.either,
    optional: regex.optional,
    anyNumberOfTimes: regex.anyNumberOfTimes
  };

  for (const key in MODES) {
    // @ts-ignore
    if (typeof MODES[key] === "object") {
      // @ts-ignore
      utils.deepFreeze(MODES[key]);
    }
  }

  // merge all the modes/regexes into our main object
  Object.assign(hljs, MODES);

  // New namespace API introduced in v12.x for cleaner organization
  // Old constants remain available during transition period
  hljs.modes = {
    get COMMENT() { return hljs.COMMENT; },
    get NUMBER() { return hljs.NUMBER_MODE; },
    get SINGLE_QUOTED_STRING() { return hljs.APOS_STRING_MODE; },
    get DOUBLE_QUOTED_STRING() { return hljs.QUOTE_STRING_MODE; },
    get BACKSLASH_ESCAPE() { return hljs.BACKSLASH_ESCAPE; },
    get C_LINE_COMMENT() { return hljs.C_LINE_COMMENT_MODE; },
    get C_BLOCK_COMMENT() { return hljs.C_BLOCK_COMMENT_MODE; },
    get HASH_COMMENT() { return hljs.HASH_COMMENT_MODE; },
    get TITLE() { return hljs.TITLE_MODE; },
    get UNDERSCORE_TITLE() { return hljs.UNDERSCORE_TITLE_MODE; },
    get METHOD_GUARD() { return hljs.METHOD_GUARD; },
    get REGEXP() { return hljs.REGEXP_MODE; },
    get C_NUMBER() { return hljs.C_NUMBER_MODE; }
  };

  return hljs;
};

// export the entire highlighter
export { HighlightJS };
