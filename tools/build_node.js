const fs = require("fs").promises;
const fss = require("fs");
const config = require("./build_config.js");
const glob = require("glob");
const { getLanguages } = require("./lib/language.js");
const { install, mkdir, installCleanCSS } = require("./lib/makestuff.js");
const { filter } = require("./lib/dependencies.js");
const { rollupWrite } = require("./lib/bundling.js");
const log = (...args) => console.log(...args);

// https://nodejs.org/api/packages.html#packages_writing_dual_packages_while_avoiding_or_minimizing_hazards
// async function buildESMStub(name) {
//   const code =
//     `// https://nodejs.org/api/packages.html#packages_writing_dual_packages_while_avoiding_or_minimizing_hazards\n`
//     + `import HighlightJS from '../lib/${name}.js';\n`
//     + `export { HighlightJS };\n`
//     + `export default HighlightJS;\n`;
//   await fs.writeFile(`${process.env.BUILD_DIR}/es/${name}.js`, code);
// }

function cleanName(raw_name) {
  let name = raw_name.replace("-","_");
  if (name == "1c") {
    name = "onec";
  }
  if (name == "1c_enterprise") {
    name = "onec_enterprise";
  }
  return name;
}

async function buildESMIndex(name, languages) {
  const header = "import { HighlightJS } from './core.js';\n" +
    "const hljs = new HighlightJS();\n";
  // const footer =
  //   `hljs.HighlightJS = hljs\n`
  //   + `hljs.default = hljs\n`
  //   + `module.exports = hljs;`;
  const footer = "export { HighlightJS, hljs };";

  const registration = languages.map((lang) => {
    const lang_id = cleanName(lang.name);
    const require = `import ${lang_id}  from './languages/${lang.name}.js';`;
    return `${require}\nhljs.registerLanguage('${lang.name}', ${lang_id});\n`;
  });

  const index = `${header}\n\n${registration.join("\n")}\n\n${footer}`;
  await fs.writeFile(`${process.env.BUILD_DIR}/lib/${name}.js`, index);
}

async function buildNodeLanguage(language, _options) { // eslint-disable-line no-unused-vars
  const EMIT = `function emitWarning() {
    if (!emitWarning.warned) {
      emitWarning.warned = true;
      console.log(
        'Deprecation (warning): Using file extension in specifier is deprecated, use "highlight.js/lib/languages/%%%%" instead of "highlight.js/lib/languages/%%%%.js"'
      );
    }
  }
  emitWarning();`;
  // const CJS_STUB = `${EMIT}
  //   module.exports = require('./%%%%.js');`;
  const ES_STUB = `${EMIT}
    import lang from './%%%%.js';
    export default lang;`;
  const input = { ...config.rollup.core.input, input: language.path };
  const output = { ...config.rollup.node.output, file: `${process.env.BUILD_DIR}/lib/languages/${language.name}.js` };
  // await rollupWrite(input, output);
  // await fs.writeFile(`${process.env.BUILD_DIR}/lib/languages/${language.name}.js.js`,
    // CJS_STUB.replace(/%%%%/g, language.name));
  // if (options.esm) {
    await fs.writeFile(`${process.env.BUILD_DIR}/lib/languages/${language.name}.js.js`,
      ES_STUB.replace(/%%%%/g, language.name));
    await rollupWrite(input, {
      ...output,
      format: "es",
      file: output.file
    });
  // }
}

const EXCLUDE = ["join"];

async function buildESMUtils() {
  const input = { ...config.rollup.core.input, input: `src/lib/regex.js` };
  input.plugins = [...input.plugins, {
    transform: (code) => {
      EXCLUDE.forEach((fn) => {
        code = code.replace(`export function ${fn}(`, `function ${fn}(`);
      });
      return code;
    }
  }];
  await rollupWrite(input, {
    ...config.rollup.node.output,
    format: "es",
    file: `${process.env.BUILD_DIR}/lib/util/regex.js`
  });
}

async function buildNodeHighlightJS(_options) { // eslint-disable-line no-unused-vars
  const input = { ...config.rollup.core.input, input: `src/highlight.js` };
  const output = { ...config.rollup.node.output, format: "es", file: `${process.env.BUILD_DIR}/lib/core.js` };
  // output.footer = "highlight.HighlightJS = highlight;\nhighlight.default = highlight;";
  await rollupWrite(input, output);
  // if (options.esm) {
  //   buildESMStub("core");
  // }
}

// function dual(file) {
//   return {
//     require: file,
//     import: file.replace("/lib/", "/es/")
//   };
// }

const generatePackageExports = () => ({
  ".": {
    "types": "./types/index.d.ts",
    "import": "./lib/index.js",
  },
  "./package.json": "./package.json",
  "./lib/all": "./lib/all.js",
  "./lib/common": "./lib/common.js",
  "./lib/core": "./lib/core.js",
  "./lib/languages/*": "./lib/languages/*.js",
  "./themes/*": "./themes/*",
  "./types/*": "./types/*"
});
function buildPackageJSON(options) {
  // The CDN target edits its copy before the Node target runs in --target all.
  const packageJson = { ...require("../package.json") };

  if (options.esm) packageJson.exports = generatePackageExports();

  return packageJson;
}
function writePackageJSON(packageJson) {
  return fs.writeFile(`${process.env.BUILD_DIR}/package.json`, JSON.stringify(packageJson, null, 2));
}

async function buildLanguages(languages, options) {
  log("Writing languages.");
  await Promise.all(
    languages.map(async(lang) => {
      await buildNodeLanguage(lang, options);
      process.stdout.write(".");
    })
  );
  log("");
}

const CORE_FILES = [
  "LICENSE",
  "README.md",
  "VERSION_11_UPGRADE.md",
  "VERSION_12_UPGRADE.md",
  "SUPPORTED_LANGUAGES.md",
  "SECURITY.md",
  "CHANGES.md",
  "types/index.d.ts"
];

async function buildNode(options) {
  mkdir("lib/languages");
  mkdir("themes/base16");
  mkdir("types");

  CORE_FILES.forEach(file => {
    install(`./${file}`, file);
  });
  install("./src/core.d.ts", "lib/core.d.ts");
  install("./src/core.d.ts", "lib/common.d.ts");
  install("./src/core.d.ts", "lib/all.d.ts");

  log("Writing themes.");
  glob.sync("**", { cwd: "./src/themes" }).forEach((file) => {
    const stat = fss.statSync(`./src/themes/${file}`);
    if (stat.isDirectory()) return;

    if (file.endsWith(".css")) {
      installCleanCSS(`./src/themes/${file}`, `themes/${file}`, { minify: false });
      installCleanCSS(`./src/themes/${file}`, `themes/${file.replace(".css", ".min.css")}`, { minify: true });
    } else {
      // images, etc.
      install(`./src/themes/${file}`, `themes/${file}`);
    }
  });

  let languages = await getLanguages();
  // filter languages for inclusion in the highlight.js bundle
  languages = filter(languages, options.languages);
  const common = languages.filter(l => l.categories.includes("common"));

  log("Writing package.json.");
  await writePackageJSON(buildPackageJSON(options));

  // if (options.esm) {
  //   // await fs.writeFile(`${process.env.BUILD_DIR}/es/package.json`, `{ "type": "module" }`);
  //   await buildESMStub("index");
  //   await buildESMStub("common");
    
  // }
  await buildESMIndex("all", languages);
  await buildESMIndex("common", common);
  await buildESMIndex("index", []);
  await buildESMUtils();
  await buildLanguages(languages, options);

  log("Writing highlight.js");
  await buildNodeHighlightJS(options);
}

module.exports.build = buildNode;
module.exports.buildPackageJSON = buildPackageJSON;
module.exports.writePackageJSON = writePackageJSON;
