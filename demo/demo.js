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

// Fixture-folder divergences from canonical grammar names (sample fetch
// only; runtime resolution itself goes through the loader catalog, which
// knows the aliases). The rocq markup fixtures predate the Coq->Rocq
// rename and still live under the old folder name.
const SAMPLE_DIR_FALLBACK = { rocq: "coq" };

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
// (never *.expect.txt) -> "No sample yet." card.
async function findSample(name) {
  const dirs = SAMPLE_DIR_FALLBACK[name] ? [name, SAMPLE_DIR_FALLBACK[name]] : [name];
  for (const dir of dirs) {
    const direct = await probeText(`../test/markup/${dir}/default.txt`);
    if (direct !== null) return direct;
    // Directory probe: first plain .txt (never *.expect.txt) in the folder.
    const listing = await probeText(`../test/markup/${dir}/`);
    if (listing === null) continue;
    const candidates = listedEntries(listing)
      .filter((f) => f.endsWith(".txt") && !f.endsWith(".expect.txt")
        && !f.includes("/") && !f.includes(".."))
      .sort();
    if (candidates.length) {
      const body = await probeText(`../test/markup/${dir}/${candidates[0]}`);
      if (body !== null) return body;
    }
  }
  return null;
}

// Grammar provisioning mirrors the catalog contract: pull dependencies
// first-class alongside the language itself. loadLanguage dedupes
// concurrent requests, so shared deps (xml everywhere) load once.
function ensureGrammar(entry) {
  const needed = entry.requires && entry.requires.length
    ? [...entry.requires, entry.name]
    : [entry.name];
  return hljs.loadLanguages(needed);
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
}

function buildThemes(themes) {
  const ul = $(".themes");
  if (!themes.length) {
    ul.parentElement.hidden = true;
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

async function buildCards(languages) {
  const main = $("main");
  let done = 0;
  await Promise.all(languages.map(async (lang) => {
    try {
      const cats = new Set(lang.categories && lang.categories.length ? lang.categories : ["misc"]);
      cats.add("all");
      const card = document.createElement("div");
      const classes = [...cats];
      if (!cats.has("common")) classes.push("hidden");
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
      main.appendChild(card);
    } catch (err) {
      console.warn(`demo: card build failed for ${lang.name}`, err);
    }
    done += 1;
    if (done % 32 === 0) setStatus(`Fetched samples (${done}/${languages.length})…`);
  }));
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

    const themes = await discoverThemes();
    buildNav(languages);
    buildThemes(themes);

    await buildCards(languages);

    setStatus(`Loading grammars (0/${languages.length})…`);
    const failed = [];
    let cursor = 0;
    await Promise.all(languages.map(async (lang) => {
      try {
        await ensureGrammar(lang);
      } catch (err) {
        failed.push(`${lang.name}: ${err.message}`);
      }
      cursor += 1;
      if (cursor % 24 === 0) setStatus(`Loading grammars (${cursor}/${languages.length})…`);
    }));

    setStatus("Highlighting…");
    await hljs.highlightAll();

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