'use strict';

import "./plain.mjs";
import "./highlight_block_callbacks.mjs"
import "./highlight_all.mjs";
import "./highlight_empty.mjs";
import { releaseDom } from "./test_case.mjs";

// Step 2B: worker.mjs retired with its subject — it proved the classic
// bundle loads via importScripts inside a web worker, and that artifact
// class no longer exists (see build migration steps 3/4). If worker-thread
// loader coverage is ever wanted, it belongs on node:worker_threads as a
// fresh, deliberate addition — not resurrected here.

// Restore any realm globals the DOM suites swapped in, once, after the
// whole run (root-level hook; idempotent, safe under folded or standalone
// entry). Each case re-assigns globals through createDom regardless.
after(function () {
  releaseDom();
});