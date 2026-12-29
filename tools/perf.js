#!/usr/bin/env node
const execSync = require('child_process').execSync;
const fs = require('fs');
const { performance } = require('perf_hooks');

const build = () => {
  console.log(`Starting perf tests, building hljs ... `);
  // build the ESM library the tests and benchmarks consume
  execSync('npm run build', {
    cwd: '.',
    env: Object.assign(
      process.env
    )
  });
};

const timeTest = async (name, func) => {
  process.stdout.write(` running ${name}...`);
  const t0 = performance.now();
  await func();
  const t1 = performance.now();
  console.log(` done! [${((t1 - t0) / 1000).toFixed(2)}s elapsed]`);
};

const oneLanguageMarkupTests = (lang) => {
  for (let i = 0; i < 50; i++) {
    execSync('npx mocha ./test/markup', {
      cwd: '.',
      env: Object.assign(
        process.env,
        { ONLY_LANGUAGES: lang }
      )
    });
  }
};

const highlightFile = async (lang) => {
  const source = fs.readFileSync(`./tools/sample_files/${lang}.txt`, { encoding: 'utf8' });
  const { hljs } = await import('../build/esm/all.js');
  for (let i = 0; i < 2000; i++) {
    hljs.highlight(source, { language: lang });
  }
};

const main = async (lang) => {
  build();
  await timeTest(`${lang}-only markup tests`, () => oneLanguageMarkupTests(lang));
  await timeTest(`highlight large file`, () => highlightFile(lang));
};

main('python').catch((err) => {
  console.error(err);
  process.exit(1);
});