// highlight.js v12 demo — ESM-native, assembled entirely at runtime.
// There is NO build step for this page. It imports the ESM core directly
// from build/esm/, discovers everything else over http, loads grammars on
// demand (honoring catalog `requires` chains, which highlightAll() does
// NOT consult), and highlights with the async highlightAll().
//
// Prerequisites (both operate on the repo root; file:// is impossible —
// ES modules and fetch are CORS-blocked there):
//   npm run build-esm   -> build/esm/ (core, languages/, languages.json, themes/)
//   npm run devtool     -> npx http-server serving the repo root
// Then open http://localhost:8080/demo/index.html

import { HighlightJS } from "../build/esm/highlight.js";

const hljs = new HighlightJS();

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function setStatus(text) {
  $("#demo-status").textContent = text;
}

// Probe-style fetch: never throws; null on any network/HTTP failure.
// Deliberately exception-free so demo.js stays parseable at the repo's
// ES2018 lint floor for demo/** (bare `catch {}` is ES2019 syntax).
async function probeText(url) {
  const res = await fetch(url).catch(() => null);
  if (!res || !res.ok) return null;
  return await res.text().catch(() => null);
}

// http-server lists entries as href="./name"; normalize to plain relative
// names (subdirectories keep their trailing "/"). URL-decoded so odd names
// survive. Returns [] for anything unparseable.
function listedEntries(html) {
  return [...html.matchAll(/href="([^"]+)"/g)]
    .map((m) => decodeURIComponent(m[1]).replace(/^\.\//, ""));
}

// Theme discovery walks build/esm/themes/ directory listings (compiled CSS
// shipped inside the ESM package tree), recursing into subfolders like
// base16/. Servers without listings degrade gracefully: Default theme
// only, picker hidden.
async function listThemeDir(relPath, depth) {
  const html = await probeText(`../build/esm/themes/${relPath}`);
  if (html === null) return [];
  const found = [];
  for (const entry of listedEntries(html)) {
    // http-server emits a parent link ("./../"); skipping anything with
    // ".." keeps recursion from cycling back up and re-listing parents.
    if (entry.includes("..")) continue;
    if (entry.endsWith("/")) {
      if (depth < 3) {
        for (const nested of await listThemeDir(`${relPath}${entry}`, depth + 1)) {
          found.push(entry + nested);
        }
      }
    } else if (entry.endsWith(".css") && !entry.endsWith(".min.css")) {
      found.push(entry);
    }
  }
  return found;
}

async function discoverThemes() {
  const all = await listThemeDir("", 0);
  return [...new Set(all)].filter((n) => n !== "default.css").sort();
}

// Sample lookup order: default.txt -> first plain .txt in the folder
// (never *.expect.txt) -> "No sample yet." card. Fixture folders match
// canonical grammar names (#4639 migration); aliases are a runtime-only
// concern and never key a path or URL.
async function findSample(name) {
  const direct = await probeText(`../test/markup/${name}/default.txt`);
  if (direct !== null) return direct;
  // Directory probe: first plain .txt (never *.expect.txt) in the folder.
  const listing = await probeText(`../test/markup/${name}/`);
  if (listing === null) return null;
  const candidates = listedEntries(listing)
    .filter((f) => f.endsWith(".txt") && !f.endsWith(".expect.txt")
      && !f.includes("/") && !f.includes(".."))
    .sort();
  if (candidates.length) {
    const body = await probeText(`../test/markup/${name}/${candidates[0]}`);
    if (body !== null) return body;
  }
  return null;
}

// Grammar provisioning mirrors the catalog contract: pull dependencies
// first-class alongside the language itself. The catalog's `requires`
// edges are NOT transitive (a dependency may require another: dart ->
// markdown -> xml), and loadLanguages() does not consult them at
// highlight time, so walk them to the closure. loadLanguage dedupes
// concurrent requests, so shared deps (xml everywhere) load once.
function grammarClosure(entry, langsByName) {
  const needed = [];
  const seen = new Set();
  const stack = [entry.name];
  while (stack.length) {
    const name = stack.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    needed.push(name);
    const dep = langsByName.get(name);
    if (dep && dep.requires) {
      for (const req of dep.requires) stack.push(req);
    }
  }
  return needed;
}

// Category nav replicates the historical demo semantics: implicit "all"
// bucket, empty categories collapse to "misc", common first + current.
function buildNav(languages) {
  const counter = new Map();
  const bump = (c) => counter.set(c, (counter.get(c) || 0) + 1);
  for (const lang of languages) {
    const cats = lang.categories && lang.categories.length ? lang.categories : ["misc"];
    cats.forEach(bump);
    bump("all");
  }
  const ordered = [
    "common",
    ...[...counter.keys()].filter((c) => !["common", "misc", "all"].includes(c)).sort(),
    "misc",
    "all",
  ].filter((c) => counter.has(c));

  const ul = $(".categories");
  ordered.forEach((category, i) => {
    const a = document.createElement("a");
    a.href = `#${category}`;
    a.dataset.category = category;
    a.textContent = `${category} (${counter.get(category)})`;
    if (i === 0) a.classList.add("current");
    const li = document.createElement("li");
    li.appendChild(a);
    ul.appendChild(li);
  });
  // The first category is the one marked current and shown on load; the
  // card builder must reveal the same slice (a filtered build may have no
  // "common" at all, so it cannot be hardcoded there).
  return ordered[0];
}

function buildThemes(themes) {
  const ul = $(".themes");
  if (!themes.length) {
    // Hide the Themes heading and list, not their common parent: the
    // parent is the whole <aside> (header, status, category nav live
    // there too), and aside { display: flex } overrides the UA [hidden]
    // rule anyway, so hiding the parent neither removes the sidebar nor
    // even visually hides it. h2/aside ul carry no author display rule,
    // so [hidden] works on them.
    ul.hidden = true;
    const heading = ul.previousElementSibling;
    if (heading && heading.tagName === "H2") heading.hidden = true;
    return;
  }
  const all = ["default.css", ...themes];
  for (const file of all) {
    const a = document.createElement("a");
    a.href = "#theme";
    // Light humanization of the path (historical demo used lodash
    // startCase; good enough for an internal tool).
    a.textContent = file.replace(/\.css$/, "").replace(/\//g, " / ");
    a.addEventListener("click", (event) => {
      event.preventDefault();
      $("#theme-css").href = `../build/esm/themes/${file}`;
      $$("ul.themes a").forEach((el) => el.classList.toggle("current", el === a));
    });
    const li = document.createElement("li");
    li.appendChild(a);
    ul.appendChild(li);
  }
  ul.querySelector("a").classList.add("current");
}

async function buildCards(languages, initialCategory) {
  const main = $("main");
  let done = 0;
  // Build all cards concurrently (sample fetching is the slow part), but
  // append them to the page only after everything settles, in catalog
  // order: appending inside the async callback would order cards by HTTP
  // completion (a sample is one request when default.txt exists, three
  // when it falls back to a directory listing), scrambling the page
  // across reloads.
  const built = await Promise.all(languages.map(async (lang) => {
    try {
      const cats = new Set(lang.categories && lang.categories.length ? lang.categories : ["misc"]);
      cats.add("all");
      const card = document.createElement("div");
      const classes = [...cats];
      if (!cats.has(initialCategory)) classes.push("hidden");
      card.className = classes.join(" ");

      const heading = document.createElement("h2");
      heading.textContent = lang.prettyName || lang.name;
      card.appendChild(heading);

      const pre = document.createElement("pre");
      const sample = await findSample(lang.name);
      if (sample === null) {
        const msg = document.createElement("p");
        msg.className = "no-sample";
        msg.textContent = "No sample yet.";
        pre.appendChild(msg);
      } else {
        const code = document.createElement("code");
        code.className = `language-${lang.name}`;
        // textContent: the browser escapes sample content for us (the old
        // build-time template injected it RAW with <%-).
        code.textContent = sample;
        pre.appendChild(code);
      }
      card.appendChild(pre);
      return card;
    } catch (err) {
      console.warn(`demo: card build failed for ${lang.name}`, err);
      return null;
    } finally {
      done += 1;
      if (done % 32 === 0) setStatus(`Fetched samples (${done}/${languages.length})…`);
    }
  }));
  for (const card of built) {
    if (card) main.appendChild(card);
  }
}

function wireFilters() {
  $(".categories").addEventListener("click", (event) => {
    const link = event.target.closest("a[data-category]");
    if (!link) return;
    event.preventDefault();
    const current = $(".categories .current");
    const nextCategory = link.dataset.category;
    if (current === link) return;
    if (current) current.classList.remove("current");
    link.classList.add("current");
    $$("main > div").forEach((card) => {
      const show = nextCategory === "all" || card.classList.contains(nextCategory);
      card.classList.toggle("hidden", !show);
    });
    window.scrollTo(0, 0);
  });
}

async function main() {
  try {
    setStatus("Loading catalog…");
    const res = await fetch("../build/esm/languages.json");
    if (!res.ok) throw new Error(`languages.json -> HTTP ${res.status}`);
    const { languages } = await res.json();
    const langsByName = new Map(languages.map((lang) => [lang.name, lang]));

    const themes = await discoverThemes();
    const initialCategory = buildNav(languages);
    buildThemes(themes);

    await buildCards(languages, initialCategory);

    setStatus(`Loading grammars (0/${languages.length})…`);
    const failed = [];
    let cursor = 0;
    await Promise.all(languages.map(async (lang) => {
      try {
        await hljs.loadLanguages(grammarClosure(lang, langsByName));
      } catch (err) {
        failed.push(`${lang.name}: ${err.message}`);
      }
      cursor += 1;
      if (cursor % 24 === 0) setStatus(`Loading grammars (${cursor}/${languages.length})…`);
    }));

    setStatus("Highlighting…");
    // A grammar that failed to load above still has its card in <main>;
    // highlightAll() is Promise.all over every block and highlightElement
    // retries loadLanguage for an unloaded grammar, so one failure rejects
    // the whole call and would skip wireFilters(). Contain it: the failed
    // card simply stays unhighlighted, the rest still highlight, and the
    // category nav still gets wired.
    try {
      await hljs.highlightAll();
    } catch (err) {
      console.warn("demo: highlighting stopped at a grammar that failed to load:", err.message);
    }

    if (failed.length) console.warn("demo: grammar load failures:", failed);
    const note = failed.length ? ` · ${failed.length} failed (see console)` : "";
    setStatus(`${languages.length - failed.length}/${languages.length} grammars loaded${note}`);
    wireFilters();
  } catch (err) {
    const box = $("#bootstrap-error");
    box.hidden = false;
    box.textContent = `Demo could not start: ${err.message}. `
      + "Requires build/esm (npm run build-esm) served over http (npm run devtool), "
      + "then open /demo/index.html — not file://.";
    setStatus("Failed — see the message above.");
  }
}

main();