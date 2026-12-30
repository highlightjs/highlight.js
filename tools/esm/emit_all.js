'use strict';

const fs = require('fs');
const path = require('path');
const Terser = require('terser');
const buildConfig = require('../build_config.js');

/**
 * Emit the eager-all entry (all.js [+ .min.js]).
 *
 * Statically imports every emitted language module and registers it into
 * the SHARED core instance (`import hljs from './highlight.js'`), so a
 * single `import hljs from 'highlight.js/all'` yields a synchronously
 * ready, fully registered highlighter. Aliases ride along automatically
 * via registerLanguage's definition-level propagation. Module-evaluation
 * order guarantees the core evaluates first and each registration runs
 * before the importer's body — no async plumbing anywhere.
 *
 * @param {{ names: string[], minify?: boolean }} options
 *   names = sorted canonical language ids (post-filter, as returned by emitLanguages)
 * @returns {Promise<{ file: string, minFile: string|null, count: number }>}
 */
async function emitAll(options = {}) {
  if (!process.env.BUILD_DIR) {
    throw new Error('emitAll requires process.env.BUILD_DIR');
  }
  const names = options.names || [];
  if (!names.length) {
    throw new Error('emitAll requires at least one language name');
  }
  const minify = options.minify !== false;

  // Language ids are not guaranteed to be valid JS identifiers (digits,
  // dashes, leading numerals); derive stable, collision-free locals.
  const safeId = (name) => 'lang_' + String(name).replace(/[^A-Za-z0-9_$]/g, '_');

  // Build the entry source for a given import suffix: '' for the unminified
  // tree (./highlight.js, ./languages/x.js) and '.min' for the minified tree
  // (./highlight.min.js, ./languages/x.min.js). all.min.js must reference the
  // .min files, or a CDN consumer loading it still pulls the unminified core
  // plus every unminified grammar.
  const buildSrc = (suffix) => {
    const imports = names
      .map((n) => `import ${safeId(n)} from './languages/${n}${suffix}.js';`)
      .join('\n');
    const registrations = names
      .map((n) => `hljs.registerLanguage(${JSON.stringify(n)}, ${safeId(n)});`)
      .join('\n');
    return [
      '/*! highlight.js eager-all entry: every built-in grammar pre-registered into the shared core instance */',
      `import hljs from './highlight${suffix}.js';`,
      '',
      imports,
      '',
      registrations,
      '',
      'export default hljs;',
      'export { hljs };',
      ''
    ].join('\n');
  };

  const src = buildSrc('');
  fs.writeFileSync(path.join(process.env.BUILD_DIR, 'all.js'), src);

  let minFile = null;
  if (minify) {
    const mini = await Terser.minify(buildSrc('.min'), { ...buildConfig.terser, module: true });
    fs.writeFileSync(path.join(process.env.BUILD_DIR, 'all.min.js'), mini.code);
    minFile = 'all.min.js';
  }

  return { file: 'all.js', minFile, count: names.length };
}

module.exports = { emitAll };