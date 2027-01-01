'use strict';

import lookAheadEndMatchers from './look-ahead-end-matchers.mjs';
import endMatchContext from "./end-match-context.mjs";
import resumeScan from './resume-scan.mjs';
import reuseEndsWithParent from './reuse-endsWithParent.mjs';
import shouldNotDestroyData from './should-not-destroyData.mjs';
import privContext from './priv-context.mjs';
import compilerExtensions from './compiler-extensions.mjs';
import functionDeclarationBacktracking from './function-declaration-backtracking.mjs';
import beginEndScope from './beginEndScope.mjs';
import namedGroupBackref from './named-group-backreference.mjs';
import markdownLinks from './markdown-links.mjs';
import stylusDescriptors from './stylus-descriptors.mjs';
import blankLinesBacktracking from './blank-lines-backtracking.mjs';
import csharpTypeParametersBacktracking from './csharp-type-parameters-backtracking.mjs';
import csharpNestedTypesBacktracking from './csharp-nested-types-backtracking.mjs';
import yamlAnchorLookback from './yaml-anchor-lookback.mjs';
import oxygeneRawStringBacktracking from './oxygene-raw-string-backtracking.mjs';
import redos4529Backtracking from './redos-4529-backtracking.mjs';
import yamlKeyBacktracking from './yaml-key-backtracking.mjs';
import cssNumberBacktracking from './css-number-backtracking.mjs';
import javaAnnotationLiterals from './java-annotation-literals.mjs';
import httpContentType from './http.mjs';

describe('hljs', function() {
  describe('look-ahead end matchers', lookAheadEndMatchers.bind(this));
  describe("end match context", endMatchContext.bind(this));
  describe('Java annotation literals', javaAnnotationLiterals.bind(this));
  describe('resume scanning', resumeScan.bind(this));
  describe('ends with parent', reuseEndsWithParent.bind(this));
  describe('should not destroy data', shouldNotDestroyData.bind(this));
  describe('experimental parse context', privContext.bind(this));
  // not quite ready to become a plugin yet, so these hooks
  // have been removed and we're skipping this test for now
  describe.skip('compiler extensions', compilerExtensions.bind(this));
  describe('function declaration backtracking', functionDeclarationBacktracking.bind(this));
  describe('beginScope and endScope', beginEndScope.bind(this));
  describe('named capture group backreference', namedGroupBackref.bind(this));
  describe('Markdown links', markdownLinks.bind(this));
  describe('Stylus braced descriptors', stylusDescriptors.bind(this));
  describe('blank lines backtracking', blankLinesBacktracking.bind(this));
  describe('csharp type parameters backtracking', csharpTypeParametersBacktracking.bind(this));
  describe('csharp nested return types backtracking', csharpNestedTypesBacktracking.bind(this));
  describe('yaml anchor lookback', yamlAnchorLookback.bind(this));
  describe('Oxygene raw string backtracking', oxygeneRawStringBacktracking.bind(this));
  describe('redos #4529 backtracking', redos4529Backtracking.bind(this));
  describe('yaml key backtracking', yamlKeyBacktracking.bind(this));
  describe('css number backtracking', cssNumberBacktracking.bind(this));
  describe('http Content-Type bodies', httpContentType.bind(this));
});
