#!/usr/bin/env node
'use strict';

// scan_regex — standalone regex-security scanner for hljs grammar assets.
//
// Point it at ANYTHING that exports (or self-registers) a valid hljs grammar:
// ESM grammar modules (preferred — a real default export), CJS grammar
// modules, or self-registering browser assets (the robots-txt dist shape).
// Each asset is loaded through a capturing registerLanguage funnel onto a
// fresh HighlightJS instance, compiled, walked into its raw regexes (the
// same regexFor stack the mocha suite uses), and analyzed by the SHARED
// detection library (test/regex/lib/detection.js) — one implementation for
// suite and CLI, so third parties get exactly the checks core CI enforces.
//
// Usage:
//   node tools/scan_regex.mjs [--verbose] <grammar-asset...>
//
// Exit codes: 0 clean · 1 findings · 2 usage/load errors.
// Finding kinds: octal | exp | poly | scslre (single-character super-linear
// analysis via Trade/Self reports; Move reports are audit material, not gated).
//
// Context note: since third-party grammars no longer build inside the core
// tree (extra/ retired), this tool is how external authors get regex scrutiny
// before shipping — wire it into your own CI the same way core does.

import { pathToFileURL } from 'url';
import { createRequire } from 'module';
import path from 'path';

import { HighlightJS } from '../build/esm/highlight.js';
import { parseRegex, regexFor } from '../test/regex/lib/util.js';
import {
  createCaches,
  checkOctalEscapes,
  checkExponentialBacktracking,
  checkPolynomialBacktracking,
  checkScslre
} from '../test/regex/lib/detection.js';

const VERBOSE = process.argv.includes('--verbose');
const TARGETS = process.argv.slice(2).filter((a) => a !== '--verbose');

if (TARGETS.length === 0) {
  console.error('usage: node tools/scan_regex.mjs [--verbose] <grammar-asset...>');
  process.exit(2);
}

/** Filename-derived registration key: robots-txt.min.js -> robots-txt */
function deriveName(file) {
  return path.basename(file)
    .replace(/\.(min|es|iife)\.(js|mjs|cjs)$/i, '.$2')
    .replace(/\.(js|mjs|cjs)$/i, '');
}

async function scanAsset(file) {
  const findings = [];
  const loadErrors = [];
  const instance = new HighlightJS();
  instance.debugMode();

  const registered = [];
  const origRegister = instance.registerLanguage.bind(instance);
  instance.registerLanguage = (name, fn) => {
    registered.push(name);
    return origRegister(name, fn);
  };

  // Self-registering assets (IIFE/global style) resolve bare `hljs` through
  // the global scope at evaluation time.
  const prevGlobal = globalThis.hljs;
  globalThis.hljs = instance;

  try {
    let mod = null;
    let importErr = null;
    try {
      mod = await import(pathToFileURL(path.resolve(file)).href);
    } catch (err) {
      importErr = err;
    }

    if (importErr) {
      // Last resort for exotic CJS that plain import cannot load.
      try {
        const req = createRequire(import.meta.url);
        const m = req(path.resolve(file));
        if (typeof m === 'function') {
          instance.registerLanguage(deriveName(file), m);
        } else if (m && typeof m.definer === 'function') {
          instance.registerLanguage(deriveName(file), m.definer); // historical extra/ package shape
        } else if (registered.length === 0) {
          // Loaded but exposed no grammar function and registered nothing;
          // without this the CLI would report a false [OK] with 0 findings.
          loadErrors.push(`import failed (${importErr.message}); require fallback exposed no grammar function and registered nothing`);
        }
        // else: self-registering asset; registered was populated during require.
      } catch (err2) {
        loadErrors.push(`import failed (${importErr.message}); require fallback failed (${err2.message})`);
      }
    } else if (mod && typeof mod.default === 'function') {
      // Goes through the WRAPPER (not origRegister) so the name is captured
      // for the scan loop below.
      instance.registerLanguage(deriveName(file), mod.default);
    } else if (mod && typeof mod.definer === 'function') {
      // historical extra/ package shape (module.exports.definer / { definer }).
      // Plain import() does NOT throw for valid CJS, so the definer compat in
      // the require fallback above is unreachable for it; handle it here.
      instance.registerLanguage(deriveName(file), mod.definer);
    } else if (mod && mod.default && typeof mod.default.definer === 'function') {
      instance.registerLanguage(deriveName(file), mod.default.definer);
    } else if (registered.length === 0) {
      loadErrors.push('asset exposes no grammar function (default export) and registered nothing');
    }
    // else: self-registering asset — `registered` was populated via the
    // capturing wrapper during module evaluation.
  } finally {
    globalThis.hljs = prevGlobal;
  }

  if (loadErrors.length) {
    for (const message of loadErrors) findings.push({ file, language: '-', kind: 'load', rulePath: '-', pattern: '', message });
    return { findings, matcherCount: 0, languages: registered };
  }

  const caches = createCaches(); // FRESH per asset: every file fully self-reports
  let matcherCount = 0;

  for (const name of registered) {
    try {
      instance.highlight('', { language: name }); // force compilation, suite-style
    } catch (err) {
      findings.push({ file, language: name, kind: 'compile', rulePath: '-', pattern: '', message: err.message });
      continue;
    }
    const language = instance.getLanguage(name);
    const rules = regexFor(language, { context: name, depth: 0 });
    matcherCount += rules.length;

    for (const rule of rules) {
      let ast;
      try {
        ast = parseRegex(rule.re);
      } catch (err) {
        findings.push({ file, language: name, kind: 'parse', rulePath: rule.path, pattern: String(rule.re), message: err.message });
        continue;
      }
      const ctx = { ast, pattern: rule.re, rulePath: rule.path };
      for (const message of checkOctalEscapes(ctx)) {
        findings.push({ file, language: name, kind: 'octal', rulePath: rule.path, pattern: String(rule.re), message });
      }
      for (const message of checkExponentialBacktracking({ ...ctx, cache: caches.exp })) {
        findings.push({ file, language: name, kind: 'exp', rulePath: rule.path, pattern: String(rule.re), message });
      }
      for (const message of checkPolynomialBacktracking({ ...ctx, cache: caches.poly })) {
        findings.push({ file, language: name, kind: 'poly', rulePath: rule.path, pattern: String(rule.re), message });
      }
      for (const message of checkScslre(ctx)) {
        findings.push({ file, language: name, kind: 'scslre', rulePath: rule.path, pattern: String(rule.re), message });
      }
    }
  }

  return { findings, matcherCount, languages: registered };
}

let totalMatchers = 0;
let totalFindings = 0;
let loadFailures = 0;

for (const target of TARGETS) {
  let result;
  try {
    result = await scanAsset(target);
  } catch (err) {
    console.error(`[ERR ] ${target}: ${err.message}`);
    loadFailures += 1;
    continue;
  }
  totalMatchers += result.matcherCount;
  const bad = result.findings.length;
  totalFindings += bad;
  if (bad && result.findings.every((f) => f.kind === 'load' || f.kind === 'compile')) loadFailures += 1;

  const tag = bad ? '[FAIL]' : '[OK] ';
  console.log(`${tag} ${path.basename(target)} — ${result.matcherCount} matcher(s), ${bad} finding(s)` +
    (result.languages.length ? ` [languages: ${result.languages.join(', ')}]` : ''));

  for (const f of result.findings) {
    if (f.kind === 'load' || f.kind === 'compile' || f.kind === 'parse') {
      console.log(`  - ${f.kind.toUpperCase()} ${f.language !== '-' ? `(${f.language}) ` : ''}${f.message.split('\n')[0]}`);
      continue;
    }
    const pattern = f.pattern.length > 60 ? `${f.pattern.slice(0, 57)}...` : f.pattern;
    const gist = f.message.split('\n')[0].replace(/^\S+: /, '');
    console.log(`  - ${f.kind.padEnd(5)} ${f.rulePath}  ${pattern}`);
    console.log(`        ${gist}`);
    if (VERBOSE) {
      console.log(f.message.split('\n').slice(1).map((l) => `        ${l}`).join('\n'));
    }
  }
}

console.log(`\nscan_regex: ${TARGETS.length} asset(s), ${totalMatchers} matcher(s), ${totalFindings} finding(s).`);
if (loadFailures) process.exit(2);
process.exit(totalFindings ? 1 : 0);