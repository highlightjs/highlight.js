'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const should = require('should');
const ts = require('typescript');

const BUILD_DIR = path.resolve(__dirname, '../../build');

const CONSUMER_SOURCE = `
import hljs, { HighlightJS, type HLJSApi } from "highlight.js";
import core, { HighlightJS as CoreHighlightJS } from "highlight.js/lib/core";
import common, { HighlightJS as CommonHighlightJS } from "highlight.js/lib/common";

const api: HLJSApi = HighlightJS;
const rootAlias: typeof hljs = HighlightJS;
const coreAlias: typeof core = CoreHighlightJS;
const commonAlias: typeof common = CommonHighlightJS;

api.highlight("const n = 1;", { language: "javascript" });
hljs.highlight("const n = 1;", { language: "javascript" });
rootAlias.highlight("const n = 1;", { language: "javascript" });
CoreHighlightJS.highlight("const n = 1;", { language: "javascript" });
coreAlias.highlight("const n = 1;", { language: "javascript" });
core.highlight("const n = 1;", { language: "javascript" });
CommonHighlightJS.highlight("const n = 1;", { language: "javascript" });
commonAlias.highlight("const n = 1;", { language: "javascript" });
common.highlight("const n = 1;", { language: "javascript" });
`;

const MODES = [
  {
    name: "Node16 (.mts)",
    file: "consumer.mts",
    module: ts.ModuleKind.Node16,
    moduleResolution: ts.ModuleResolutionKind.Node16
  },
  {
    name: "Node16 (.cts)",
    file: "consumer.cts",
    module: ts.ModuleKind.Node16,
    moduleResolution: ts.ModuleResolutionKind.Node16
  },
  {
    name: "NodeNext (.mts)",
    file: "consumer.mts",
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext
  },
  {
    name: "NodeNext (.cts)",
    file: "consumer.cts",
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext
  },
  {
    name: "Bundler (.ts)",
    file: "consumer.ts",
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler
  }
];

function formatDiagnostic(diagnostic) {
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
  if (!diagnostic.file || typeof diagnostic.start !== 'number') return message;

  const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
  return `${diagnostic.file.fileName}:${line + 1}:${character + 1}: ${message}`;
}

describe('TypeScript declarations', function() {
  this.timeout(30000);

  it('exports HighlightJS from the root, core, and common entry points', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'highlightjs-types-'));
    try {
      fs.mkdirSync(path.join(tempDir, 'node_modules'));
      fs.symlinkSync(
        BUILD_DIR,
        path.join(tempDir, 'node_modules', 'highlight.js'),
        process.platform === 'win32' ? 'junction' : 'dir'
      );

      const fixtureFiles = new Set(MODES.map((mode) => mode.file));
      fixtureFiles.forEach((file) => {
        fs.writeFileSync(path.join(tempDir, file), CONSUMER_SOURCE);
      });

      const failures = [];
      MODES.forEach((mode) => {
        const program = ts.createProgram([path.join(tempDir, mode.file)], {
          strict: true,
          noEmit: true,
          target: ts.ScriptTarget.ES2020,
          module: mode.module,
          moduleResolution: mode.moduleResolution,
          types: []
        });
        ts.getPreEmitDiagnostics(program).forEach((diagnostic) => {
          failures.push(`[${mode.name}] ${formatDiagnostic(diagnostic)}`);
        });
      });

      should(failures).eql([]);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
