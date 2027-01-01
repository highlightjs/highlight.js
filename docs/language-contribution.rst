Language contributor checklist
==============================

1. Know that you are creating a 3rd party grammar
-------------------------------------------------

*Sadly, due to lack of maintainer time we no longer merge new language grammars
into the core library.* Instead, the project works by encouraging 3rd party
language grammar development by willing contributors ready to help and maintain
them. Contributors host these grammars themselves or with their language
community; we no longer host new 3rd party grammar repositories in the
``highlightjs`` organization. Once a grammar is ready, we're happy to link to it
in ``SUPPORTED_LANGUAGES.md``.

We also make it easy to build, maintain, and distribute 3rd party grammar
modules so that Highlight.js can always be easily extended with new languages.
Using a 3rd party language (for end users) is often as simple as just adding a
single line of code to their JavaScript or build system.

We'd love to have your grammar as a 3rd party language module if you'd be
willing to maintain it over time.  It's easy to develop and publish a 3rd party
language module.  If you already started work in the main source tree - it's
trivial to convert your existing work into a 3rd party module. (you pretty much
just move your files into a new project folder)

2. Set up your own repository
-----------------------------

Grammar development happens OUTSIDE the highlight.js source tree. The core
repository no longer carries an ``extra/`` folder for building third-party
grammars, and new grammars are not merged into core.

Start from the official scaffold:
https://github.com/highlightjs/highlightjs-grammar-template

It provides:

* ``src/languages/<grammar>.js`` — the grammar definition (ES module)
* ``src/cjs-entry.js`` — the build input for the optional v11 CJS files (step 5)
* ``test/markup/<grammar>/`` — markup test pairs (``default.txt`` +
  ``default.expect.txt``)
* ``rollup.config.mjs`` — the reference build (step 5)
* ``package.json`` wired for ``npm install`` / ``npm test`` / ``npm run build``

Workflow::

  npm install
  npm test          # builds, then runs your markup tests against every dist file
  npm run build     # writes dist/

Commit the generated ``dist/`` files together with your source — they are the
published artifact consumers download.

ES modules are the canonical build. Every grammar should ship, at minimum, a
readable and a minified ES module: ``dist/<grammar>.js`` and
``dist/<grammar>.min.js``. Supporting Highlight.js v11 as well is your choice.

3. Create a language grammar definition file
--------------------------------------------

The file defines a function accepting a reference to the library and returning a language object.
The library parameter (``hljs``) is useful to access common modes and regexps. You should not
immediately call this function (you only need to export it). Whether, when, and how it gets
called is the consumer's business: your bundler config, the v12 loader, or — for the
optional v11 CJS files — the ``registerLanguage`` call in ``src/cjs-entry.js`` (step 5).

::

  export default function(hljs) {
    return {
      name: "Language Name",
      keywords: 'foo bar',
      contains: [ ..., hljs.NUMBER_MODE, ... ]
    }
  }

The name of the file is used as the short language identifier in your package
and should be usable as a class name in HTML and CSS. Typically you'll place
this file in ``src/languages/`` of your grammar repository.

4. Add language metadata
------------------------

Each grammar file starts with a specially formatted comment block::

  /*
  Grammar: Superlanguage
  Description: Some cool language definition
  Category: syntax
  Author: John Smith <email@domain.com>
  Contributors: Mike Johnson <...@...>, Matt Wilson <...@...>
  Website: https://superlanguage.example.com
  */

These fields are documentation: they describe your grammar for humans, for
your README, and for the ``SUPPORTED_LANGUAGES.md`` pull request. The core
build no longer parses third-party grammars, so nothing consumes them
automatically anymore.

If your grammar requires other languages, document them in your
README, and tell consumers the loading order: dependencies must be
registered (or loaded) BEFORE your grammar — with the v12 loader that means
calling ``loadLanguage()`` for each dependency first.

5. Build the dist assets — reference rollup config
--------------------------------------------------

The scaffold's ``rollup.config.mjs`` is the complete, working reference
build. One config, two passes — the build script chains them::

  "build": "rollup -c && rollup -c --environment MINIFY:1"

and the config reads::

  import terser from '@rollup/plugin-terser';

  const banner = '/*! `example` grammar for Highlight.js */\n';

  // One config file, two passes: plain `rollup -c` writes the readable
  // assets, `rollup -c --environment MINIFY:1` writes the .min pair.
  const MINIFY = !!process.env.MINIFY;
  const ext = MINIFY ? '.min' : '';

  const build = (input, file, format) => ({
    input,
    output: { file, format, banner },
    plugins: MINIFY ? [terser()] : []
  });

  export default [
    // ES module: the canonical build.
    build('src/languages/example.js', `dist/example${ext}.js`, 'es'),
    // Optional Highlight.js v11 support: registers on the global `hljs`.
    build('src/cjs-entry.js', `dist/example${ext}.cjs`, 'cjs')
  ];

The CJS files build from a small companion entry rather than the grammar
itself, ``src/cjs-entry.js``::

  // Optional Highlight.js v11 support: register on the host's global `hljs`
  // and export nothing.
  import grammar from './languages/example.js';
  hljs.registerLanguage('example', grammar);

(add ``@rollup/plugin-terser`` as a devDependency.)

The banner is version-free on purpose. The grammar builds with its own
rollup setup, not against a particular highlight.js release, so there is no
version worth stamping — and a stamped one would go stale while making
identical sources build to different bytes depending on install date.

The committed files, all from one grammar source:

* ``dist/example.js`` and ``dist/example.min.js`` (required) — ES modules with
  the grammar function as the default export. No side effects; the consumer
  registers it.
* ``dist/example.cjs`` and ``dist/example.min.cjs`` (optional, v11) — register
  the grammar on the global ``hljs`` as soon as they load and export nothing,
  so ``require('example-grammar')`` returns ``{}``. They never load
  highlight.js themselves. They also work as classic ``<script>`` files.

Users install your package from npm or copy files from ``dist/`` into their own
project. In the browser with ES modules::

  <script type="module">
    import hljs from '/assets/highlight.min.js';
    import example from '/assets/example.min.js';
    hljs.registerLanguage('example', example);
    await hljs.highlightAll();
  </script>

With v11 script tags, after copying ``example.min.cjs`` (the server must send
``.cjs`` files as JavaScript, which some do not by default)::

  <script src="/assets/highlight.min.js"></script>
  <script src="/assets/example.min.cjs"></script>
  <script>hljs.highlightAll();</script>

With v11 and ``require()``::

  globalThis.hljs = require('highlight.js');
  require('example-grammar');

The matching ``package.json``::

  {
    "type": "module",
    "main": "dist/example.cjs",
    "module": "dist/example.js",
    "exports": {
      ".": {
        "import": "./dist/example.js",
        "require": "./dist/example.cjs"
      },
      "./dist/*": "./dist/*",
      "./package.json": "./package.json"
    },
    "files": [ "src", "dist" ]
  }

``"type": "module"`` is what makes ``example.js`` resolve as ESM; the
``.cjs`` extension keeps the CommonJS files unambiguous regardless.
``./dist/*`` lets users import the minified files from your package.

**Dropping v11.** Delete ``src/cjs-entry.js``, its build entry, and the two
``.cjs`` files. In ``package.json``, remove the ``require`` export and point
``main`` at ``dist/example.js``.

**If you publish releases,** bump the major version when you move to this
layout: file formats and what ``require()`` returns both change.

6. Test your grammar
--------------------

Markup tests: keep pairs under ``test/markup/<grammar>/`` (input ``.txt`` +
expected ``.expect.txt``). The scaffold's mocha run exercises them against
your built ESM dist — that is your regression net. Detection fixtures are a
thing of the past: v12 removed relevance-based auto-detection, so there is
no ``test/detect`` convention to follow anymore.

The scaffold devDepends on the highlight.js major your tests run against and
imports the bare core from it (``highlight.js/lib/core`` on v11,
``highlight.js`` on v12) to register
the grammar. Nothing in the shipped artifacts imports the core — the
devDependency is test-only. Entry-point paths are not guaranteed stable
across majors: when you move to a new core major, bump the devDep and
re-verify that import in the same change.

Regex security: core no longer scans third-party grammars automatically.
Run the shared scanner yourself. It ships in a highlight.js checkout and
imports the real core + detection library from that checkout, so build it
first (``npm install && npm run build``). Then point it at your built assets
from your grammar repo, since the asset paths resolve against your current
directory::

  node /path/to/highlight.js/tools/scan_regex.mjs dist/example.js dist/example.min.js dist/example.cjs dist/example.min.cjs

It loads each asset through the real registration funnel, compiles it, and
checks every regex for octal escapes, exponential backtracking, and
polynomial backtracking. It exits non-zero when anything is found — wire it
into your own CI exactly the way core does for built-in grammars. Point it at
every asset you ship, ESM or not.

7. Write a class reference if your class uses custom classes
------------------------------------------------------------

A class reference document should typically be placed at the root of your
language repository: ``css-class-reference.md``

Describe shortly names of all meaningful modes used in your language definition.

Note: If you use custom classes please be aware that all the build-in themes
are not going to support your custom classes and you should likely also
distribute your own custom theme.

8. Host your repository, then tell us about it
----------------------------------------------

Host your grammar repository yourself or with your language community. We no
longer host new 3rd party grammar repositories in the ``highlightjs``
organization.

When your grammar is ready, open a pull request adding it to
`SUPPORTED_LANGUAGES.md <https://github.com/highlightjs/highlight.js/blob/main/SUPPORTED_LANGUAGES.md>`_
so people can find it. Include the display name, the identifier(s)/aliases,
and a link to your repository.