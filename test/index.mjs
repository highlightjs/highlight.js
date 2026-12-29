'use strict';


import { hljs } from "../build/esm/all.js";

// Tests specific to the API exposed inside the hljs object.
// Right now, that only includes tests for several common regular expressions.
import './api/index.mjs';

// Test weird bugs we've fixed over time
import "./parser/index.mjs";

// HTML markup tests for particular languages. Usually when there is an
// incorrect highlighting of one language, once the bug get fixed, the
// expected markup will be added into the `test/markup` folder to keep
// theses highlighting errors from cropping up again.
import './markup/index.mjs';

// check regex for fatal issues like exponential backtracking, etc
import './regex/index.mjs';

// Tests meant for the browser only. Using the `test/fixtures/index.html` file
// along with `jsdom` these tests check for things like: custom markup already
// existing in the code being highlighted, blocks that disable highlighting,
// and several other cases. Do note that the `test/fixtures/index.html` file
// isn't actually used to test inside a browser but `jsdom` acts as a virtual
// browser inside of node.js and runs together with all the other tests.
import './special/index.mjs';

// v12 step 2B: DOM-facing suites joined the main graph — they need only the
// ESM tree + jsdom, both guaranteed by the CI wiring. Standalone DOM-only
// runs: `npx mocha test/browser`.
import './browser/index.mjs';

// Minified-artifact smoke test. The suites above import the unminified tree
// only, so this guard imports the .min.js builds directly to catch
// minification regressions (e.g. a terser option that breaks the core at load).
import './builds/index.mjs';

hljs.debugMode(); // tests run in debug mode so errors are raised
