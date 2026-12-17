Core API
========

Highlight.js exports a few functions as methods of the ``hljs`` object.

.. _newerapi:

highlight
---------

::

  highlight(code, {language, ignoreIllegals})

Core highlighting function.  Accepts the code to highlight (string) and a list of options (object).
The ``language`` parameter must be present and specify the language name or alias
of the grammar to be used for highlighting.
The optional ``ignoreIllegals`` parameter defaults to ``true``. When it is
``true``, highlighting continues past matches that the grammar marks as illegal.
When it is ``false``, an illegal match stops highlighting: ``highlight()``
returns the HTML-escaped source without highlighting and sets ``illegal`` to
``true`` rather than throwing for that match.

*This option is semi-private.* It exists to support ``highlightAuto``
internally and will be removed in v12. For normal use, leave it at its
default of ``true``.

Returns an object with the following properties:

* ``language``: language name, same as the name passed in ``languageName``
* ``value``: HTML string with highlighting markup
* ``top``: top of the current mode stack
* ``illegal``: whether an illegal match stopped highlighting. Illegal matches
  skipped because ``ignoreIllegals`` is ``true`` do not set this flag.
* ``code``: the original raw code


highlightElement
----------------

::

  await highlightElement(element)

Applies highlighting to a DOM node containing code. Returns a ``Promise`` that
resolves when highlighting is finished.

This function is the one to use to apply highlighting dynamically after page load
or within initialization code of third-party JavaScript frameworks.

The language must be specified via the ``class`` attribute of the DOM node
(for example ``language-python`` or ``lang-python``). See the :doc:`scopes reference
</scope-reference>` for all available language names and scopes.

If the grammar is not yet registered, Highlight.js tries to load it dynamically.
Configure ``grammarPath`` or register a module URL via ``registerAliases``. The
promise rejects if the language cannot be resolved or loaded.




highlightAll
------------

::

  await highlightAll(options)

Applies highlighting to all elements on a page (or within a specified ``root``) matching the configured ``cssSelector``.
Returns a ``Promise`` that resolves when every matching element has been processed.
The default ``cssSelector`` value is ``'pre code'``, which highlights all code blocks.
This can be called before or after the page's ``onload`` event has fired. For the
main document, the promise waits for ``DOMContentLoaded`` when necessary.

Accepts an optional options object:

* ``root``: a DOM ``Document``, ``Element``, ``DocumentFragment``, or ``ShadowRoot`` to scope the query to. Defaults to ``document``. When a custom ``root`` (other than ``document``) is provided, highlighting runs immediately against the elements currently inside that root. Note that only the main ``document`` defers highlighting until the page has finished loading; other ``Document`` roots (such as an iframe's ``contentDocument``) are highlighted immediately, so their content should already be loaded when called.

::

  const shadowRoot = document.getElementById('widget').shadowRoot;
  await hljs.highlightAll({ root: shadowRoot });


newInstance
-----------

Returns a new instance of the highlighter with default configuration.


configure
---------

::

  configure(options)

Configures global options:

* ``classPrefix``: a string prefix added before class names in the generated markup, used for backwards compatibility with stylesheets.
* ``languageDetectRe``: a regex to configure how CSS class names map to language (allows class names like say `color-as-php` vs the default of `language-php`, etc.)
* ``noHighlightRe``: a regex to configure which CSS classes are to be skipped completely.
* ``cssSelector``: a CSS selector to configure which elements are affected by ``hljs.highlightAll``. Defaults to ``'pre code'``.
* ``grammarPath``: URL/path **prefix** for dynamic grammar modules used by
  ``loadLanguage`` / async DOM highlighting. Final module URL is
  ``grammarPath + canonicalId + ".js"`` (a trailing ``/`` is added if missing).
  Example: ``"https://cdn.example/highlight.js/languages/"``.
  When unset, defaults to a ``languages/`` directory next to the core module
  (derived from ``import.meta.url``), which matches the normal npm/CDN layout.
  Override when grammars are hosted elsewhere, or pass a per-call
  ``grammarPath`` / ``registerAliases({ url })``.
Pre-existing markup in code blocks is treated as a potential HTML injection and
throws ``HTMLInjectionError`` after logging the security warning. Plain,
attribute-free ``<mark>`` elements containing only text are allowed as semantic
annotations; all other tags, attributes, and nested elements are rejected.


Accepts an object representing options with the values to updated. Other options don't change
::

  hljs.configure({
    noHighlightRe: /^do-not-highlightme$/i,
    languageDetectRe: /\bgrammar-([\w-]+)\b/i, // for `grammar-swift` style CSS naming
    grammarPath: '/assets/hljs/languages/',
    classPrefix: ''     // don't append class prefix
                        // … other options aren't changed
  });


registerLanguage
----------------

::

  registerLanguage(languageName, languageDefinition)

Adds new language to the library under the specified name. Used mostly internally.

* ``languageName``: a string with the name of the language being registered
* ``languageDefinition``: a function that returns an object which represents the
  language definition. The function is passed the ``hljs`` object to be able
  to use common regular expressions defined within it.


unregisterLanguage
------------------

::

  unregisterLanguage(languageName)

Removes a language and its aliases from the library. Used mostly internally.

* ``languageName``: a string with the name of the language being removed.


.. _registerAliases:

registerAliases
---------------

::

  registerAliases(alias|aliases, { languageName, url })

Adds aliases for a language and teaches the dynamic loader how to resolve them.

* ``alias|aliases``: a string or array with the name of alias being registered
* ``languageName``: the canonical name used by ``registerLanguage`` and as the
  default filename under ``grammarPath``.
* ``url``: an optional full module URL. This takes precedence over ``grammarPath``.

::

  hljs.registerAliases('uc', {
    languageName: 'unicorn',
    url: 'https://cdn.example/vendor/unicorn.js'
  });
  await hljs.loadLanguage('uc');


.. _loadLanguage:

loadLanguage
------------

::

  await loadLanguage(nameOrAlias, { grammarPath } = {})

Dynamically imports and registers a grammar module, returning its language object.
The per-call ``grammarPath`` overrides the configured path. Built-in aliases are
available before their grammars are loaded, concurrent loads of the same canonical
grammar are deduplicated, and already registered grammars resolve immediately.
The promise rejects for unknown names, missing paths, invalid modules, or import errors.


loadLanguages
-------------

::

  await loadLanguages(namesOrAliases, { grammarPath } = {})

Loads multiple languages in parallel and returns their language objects.


listLanguages
-------------

Returns the languages names list.


.. _getLanguage:


getLanguage
-----------

::

  getLanguage(name)

Looks up a language by name or alias.

Returns the language object if found, ``undefined`` otherwise.


versionString
-------------

::

   versionString

Returns the full Highlight.js version as a string, ie: ``"11.0.1"``.


safeMode
--------

::

   safeMode()

Enables safe mode. This is the default mode, providing the most reliable experience for production usage.


debugMode
---------

::

   debugMode()

Enables *debug/development* mode.

.. warning::

   This mode purposely makes Highlight.js more fragile!  It should only be used for testing and local development (of languages or the library itself).

For example, if a new version suddenly had a serious bug (or breaking change) that affected only a single language:

* **In Safe Mode** all other languages would continue to highlight just fine. The broken language would appear as a code block, but without any highlighting (as if it were plaintext).
* **In Debug Mode** all highlighting would stop and a JavaScript error would be thrown.

addPlugin
---------

::

  addPlugin(plugin)

Add a plugin to this instance of Highlight.js.  See the :doc:`plugin api </plugin-api>` for additional plugin information.


removePlugin
---------

::

  removePlugin(plugin)

Remove the specified plugin from this instance.  ``plugin`` must be exactly the same object that was passed to ``addPlugin``.


Removed in v12
--------------

The following APIs were removed in Highlight.js 12.0:

* ``highlightAuto`` (language auto-detection)
* ``highlightBlock`` (use ``highlightElement``)
* ``initHighlighting`` / ``initHighlightingOnLoad`` (use ``highlightAll``)
* the older ``highlight(language, code, ignoreIllegals)`` signature
* ``autoDetection``
* ``configure({ languages })`` auto-detection subsetting
