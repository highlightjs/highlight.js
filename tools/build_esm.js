#!/usr/bin/env node
'use strict';

/**
 * ESM packaging build (v12) — THE builder: npm tree (build/esm) and, via
 * --mode cdn [--out dir], the CDN-shaped tree with DIGESTS.md.
 *
 * Layout (npm and cdn share the same tree; mode only changes extras):
 *   build/esm/
 *     highlight.js
 *     languages/*.js
 *     themes/**
 */

const { program } = require('commander');
const path = require('path');
const fs = require('fs');
const { clean } = require('./lib/makestuff.js');
const { emitThemes } = require('./esm/emit_themes.js');
const { emitLanguages } = require('./esm/emit_languages.js');
const { emitAll } = require('./esm/emit_all.js');
const { emitDigests } = require('./esm/emit_digests.js');
const { bundleCore } = require('./esm/bundle_core.js');
const { emitPackage } = require('./esm/package_json.js');
const { writeAliasMap } = require('./esm/build_alias_map.js');

const MODES = ['npm', 'cdn', 'all'];
const ROOT = path.dirname(__dirname);
const ESM_BUILD_ROOT = path.join(ROOT, 'build', 'esm');

program
  .name('build_esm')
  .description('Build the ESM package layout (v12): npm tree + cdn mode.')
  .option(
    '-m, --mode <mode>',
    `publish mode: ${MODES.join(' | ')}`,
    'npm'
  )
  .option('-n, --no-minify', 'Disable minification (cdn mode still may minify later)')
  .option(
    '--out <dir>',
    'output directory (default: build/esm; --mode all writes <out>/npm and ' +
    '<out>/cdn, or build/esm/<mode> when --out is not given)',
    ''
  )
  .allowUnknownOption(false)
  .argument('[languages...]', 'optional language id filter')
  .addHelpText('after', `
Examples:
  node tools/build_esm.js
  node tools/build_esm.js --mode cdn
  node tools/build_esm.js javascript python
  npm run build-esm -- --no-minify
`)
  .parse(process.argv);

const opts = program.opts();
const mode = String(opts.mode || 'npm').toLowerCase();
const languageFilter = program.args;
const doMinify = opts.minify !== false;

function modeBuildDir(m) {
  // 'all' always separates modes into subdirs — even with --out, so the
  // two passes never clean or overwrite each other's output.
  if (mode === 'all') {
    return path.join(opts.out ? path.resolve(opts.out) : ESM_BUILD_ROOT, m);
  }
  if (opts.out) {
    return path.resolve(opts.out);
  }
  return ESM_BUILD_ROOT;
}

async function buildMode(m) {
  if (!['npm', 'cdn'].includes(m)) {
    throw new Error(`Unknown mode '${m}' (use npm, cdn, or all)`);
  }

  const buildDir = modeBuildDir(m);
  process.env.BUILD_DIR = buildDir;

  console.log(`build_esm: mode=${m} out=${buildDir} minify=${doMinify}`);
  await clean(buildDir);

  console.log('build_esm: extracting grammar aliases.');
  const aliasStats = writeAliasMap();
  console.log(`build_esm: alias map keys=${aliasStats.count}`);

  console.log('build_esm: writing themes.');
  const themeStats = emitThemes();
  console.log(`build_esm: themes css=${themeStats.css} other=${themeStats.other}`);

  console.log('build_esm: writing languages.');
  const langStats = await emitLanguages({
    languages: languageFilter,
    minify: doMinify
  });
  console.log(`build_esm: languages count=${langStats.count}`);

  // The CDN build ships only the core and individual grammar files: no
  // eager-all entry (all.js / all.min.js are npm-package-only).
  let allStats = null;
  if (m !== 'cdn') {
    console.log('build_esm: writing eager-all entry.');
    allStats = await emitAll({ names: langStats.names, minify: doMinify });
    console.log(`build_esm: all.js ${allStats.count} languages${allStats.minFile ? ` + ${allStats.minFile}` : ''}`);
  }

  console.log('build_esm: bundling core.');
  const coreStats = await bundleCore({ minify: doMinify });
  console.log(`build_esm: core ${coreStats.file}${coreStats.minFile ? ` + ${coreStats.minFile}` : ''}`);

  console.log('build_esm: writing package.json.');
  const pkg = emitPackage({ mode: m });
  console.log(`build_esm: package ${pkg.name}@${pkg.version}`);

  let digestStats = null;
  if (m === 'cdn') {
    console.log('build_esm: generating DIGESTS.md.');
    digestStats = emitDigests();
    console.log(`build_esm: digests ${digestStats.count} files.`);
  }

  const marker = {
    pipeline: 'build_esm',
    step: 'A5-package',
    mode: m,
    minify: doMinify,
    languages: languageFilter.length ? languageFilter : null,
    themes: themeStats,
    languageCount: langStats.count,
    all: allStats,
    digests: digestStats,
    core: coreStats,
    packageName: pkg.name,
    createdAt: new Date().toISOString()
  };
  // Diagnostic marker lives OUTSIDE buildDir: buildDir is the publish tree
  // (npm publish ./build/esm), and the marker must not ship in the tarball.
  // --out can point elsewhere, leaving build/ absent; create it first.
  const markerPath = path.join(ROOT, 'build', '.build_esm.json');
  fs.mkdirSync(path.dirname(markerPath), { recursive: true });
  fs.writeFileSync(markerPath, `${JSON.stringify(marker, null, 2)}\n`);

  console.log(`build_esm: wrote under ${buildDir}`);
}

async function main() {
  if (mode === 'all') {
    await clean(opts.out ? path.resolve(opts.out) : ESM_BUILD_ROOT);
    for (const m of ['npm', 'cdn']) {
      await buildMode(m);
    }
  } else if (mode === 'npm' || mode === 'cdn') {
    await buildMode(mode);
  } else {
    console.error(`ERROR: unknown --mode '${mode}' (expected ${MODES.join(', ')})`);
    process.exitCode = 1;
    return;
  }
  console.log('build_esm: done.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
