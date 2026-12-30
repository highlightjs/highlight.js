'use strict';

const fs = require('fs');
const path = require('path');
const { sha384 } = require('../lib/bundling.js');

const ROOT = path.dirname(path.dirname(__dirname));
const TEMPLATE_PATH = path.join(ROOT, 'tools', 'templates', 'DIGESTS.md');

/**
 * Generate DIGESTS.md (Subresource Integrity listing) for an emitted tree —
 * the cdn-mode successor to build_cdn.js's buildSRIDigests flow.
 *
 * Format contract preserved EXACTLY from the legacy renderer:
 *   - template placeholders: $DIGEST_LIST, $MIN_JS_DIGEST, $GO_SHA, $VERSION
 *   - list lines are "<sha384-...> <relative-path>", deterministically sorted
 *   - hashes come from lib/bundling.js sha384 (SRI base64 form)
 * Scope: every *.js / *.css file under BUILD_DIR (recursive). Declaration
 * files (.ts) and dotfiles are out by extension filter, as in the legacy flow.
 *
 * Fails LOUDLY when the anchor artifacts (highlight.min.js,
 * languages/go.min.js) are absent — a silently-empty digest document would
 * rot the release surface without anyone noticing.
 *
 * @returns {{ count: number, file: string }}
 */
function emitDigests() {
  if (!process.env.BUILD_DIR) {
    throw new Error('emitDigests requires process.env.BUILD_DIR');
  }
  const buildDir = process.env.BUILD_DIR;

  const files = [];
  const walk = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), rel);
      } else if (/\.(js|css)$/.test(entry.name) && !entry.name.startsWith('.')) {
        files.push(rel);
      }
    }
  };
  walk(buildDir, '');
  files.sort();

  const shas = new Map();
  for (const rel of files) {
    shas.set(rel, sha384(fs.readFileSync(path.join(buildDir, rel), 'utf8')));
  }

  const minJs = shas.get('highlight.min.js');
  const goSha = shas.get('languages/go.min.js');
  if (!minJs || !goSha) {
    throw new Error(`DIGESTS anchors missing (highlight.min.js: ${!!minJs}, `
      + `languages/go.min.js: ${!!goSha}) — cdn tree incomplete`);
  }

  const digestList = [...shas.entries()].map(([file, digest]) => `${digest} ${file}`).join('\n');
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const out = template
    .replace('<!-- $DIGEST_LIST -->', digestList)
    .replace('<!-- $MIN_JS_DIGEST -->', minJs)
    .replace('<!-- $GO_SHA -->', goSha)
    .replace(/<!-- \$VERSION -->/g, version);

  fs.writeFileSync(path.join(buildDir, 'DIGESTS.md'), out);
  return { count: files.length, file: 'DIGESTS.md' };
}

module.exports = { emitDigests };