Building and Testing
====================

To use Highlight.js it is first necessary to build it for the environment
where you plan to execute it: the browser, the Node.js server, etc.

TLDR
----

Often when contributing a pull-request it's sufficient to build the ESM
package tree and run the main suite — the DOM-facing suites are part of
``npm test`` now. Our CI process covers everything else, so nothing needs
to be run separately during development.

::

    npm run build-esm
    npm test

The DOM-facing suites (jsdom-based) are part of the main ``npm test`` graph
and need only the ESM package tree (``npm run build-esm``). For a standalone
run of just those suites:

::

    npx mocha test/browser

Building
--------

The build tool is written in JavaScript using node.js. Before running the
script, make sure to have node installed and run ``npm install`` to get the
dependencies.

The tool is located in ``tools/build_esm.js`` (the npm scripts ``build`` and
``build-esm`` are the same command). A few useful examples:

* Build the full ESM package tree (all languages)::

    node tools/build_esm.js

* Build a CDN-shaped tree separately from the npm one (adds DIGESTS.md and
  a stripped package.json; never touches ``build/esm``)::

    node tools/build_esm.js --mode cdn --out build/cdn-assets

* Build two specific languages for debugging, skipping compression in this case::

    node tools/build_esm.js --no-minify python ruby

On some systems the node binary is named ``nodejs``; simply replace ``node``
with ``nodejs`` in the examples above if that is the case.

The full option reference is available with the usual ``--help`` option.

The build result will be in the ``build/esm/`` directory (CDN variant:
``build/cdn-assets/``).

.. _basic-testing:

Basic testing
-------------

The usual approach to debugging and testing a language is first doing it
visually. Build only the language you're working on (without compression),
serve the repo root over http, and open the Developer tool at
``tools/developer.html``::

    node tools/build_esm.js --no-minify rust
    npm run devtool      # then browse to http://localhost:8080/tools/developer.html

A test snippet should be short and give the idea of the overall look of the
language. It shouldn't include every possible syntactic element and shouldn't
even make practical sense.

After you are satisfied with the result, rebuild the full tree (``npm run build``)
and make sure the whole suite passes with your grammar included (``npm test``).
Auto-detection is deprecated in v12; markup expectations are the gate.

Testing is done using `Mocha <http://mochajs.org/>`_ and the
files are found in the ``test/`` directory. You can use the node build to
run the tests from the command line with ``npm test`` after building_. (Using
``npm run build_and_test`` you can build and then test with one command.)

**Note**: for Debian-based machine, like Ubuntu, you might need to create an
alias or symbolic link for nodejs to node. The reason for this is the
dependencies that are requires to test highlight.js has a reference to
"node".


Testing markup
--------------

You can also provide additional markup tests for the language to test isolated
cases of various syntactic construct. If your language has 19 different string
literals or complicated heuristics for telling division (``/``) apart from
regexes (``/ .. /``) -- this is the place.

A test case consists of two files:

* ``test/markup/<language>/<test_name>.txt``: test code
* ``test/markup/<language>/<test_name>.expect.txt``: reference rendering

To generate reference rendering use the Developer tool located at
``tools/developer.html``. Make sure to explicitly select your language in the
drop-down menu, as automatic detection is unlikely to work in this case.

Skipped markup tests (unsupported edge cases)
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The suite must not ship failing markup tests. For edge cases that are not
supported yet (or are tracked as future work), commit the pair with a
``.skip`` suffix on the base name:

* ``test/markup/<language>/<test_name>.skip.txt``
* ``test/markup/<language>/<test_name>.skip.expect.txt``

These are registered with Mocha as skipped tests: they appear in the report
but do not fail CI. Prefer this over omitting the case entirely so the gap
stays visible. Link a tracking issue in the PR or a nearby comment when you
add a skip.


Building and Testing with Docker
--------------------------------

If you don't want to install dependencies on your system, you can use the
included Dockerfile to build a container that will add the source code
and then deploy a web server for you to preview it. Specifically, after you
finish with your changes you can build the container from the root of the repository:

::

  docker build -t highlight-js .


And then run the container. You will need to expose port 80 on the host for the
web interface, and note that we are running it in detached (-d) mode.

::

  docker run -d --name highlight-js --rm -p 80:80 highlight-js


If your preference is for another port, you can do that too:


::

  docker run -d --name highlight-js --rm -p 80:8080 highlight-js


Or you can skip binding a port if your intention is to interactively shell
into the container to use it as a development environment.


::

  docker run -d --name highlight-js --rm highlight-js


Whatever you choose, you can use docker ps to ensure that it's running.

::

  $ docker ps
  CONTAINER ID        IMAGE               COMMAND                  CREATED             STATUS              PORTS                NAMES
  0e15a7c99adf        highlight-js        "docker-entrypoint.s…"   8 seconds ago       Up 7 seconds        0.0.0.0:80->80/tcp   highlight-js


Then, open up to http://127.0.0.1/tools/developer.html to see the developer page
for preview. When you are done, clean up your container.

::

  docker stop highlight-js

If you want a more advanced testing setup, you can bind the source folder when you
run the container.

::

  docker run -d --name highlight-js --volume $PWD/src:/var/www/html/src --rm -p 80:80 highlight-js

Then if you want to make changes, you can do so locally (the folder is bound as a volume),
and execute a command to the container to trigger a rebuild:

::

  docker exec highlight-js node tools/build_esm.js


And then reload the page to see changes. When you finish, don't forget to remove the container.
