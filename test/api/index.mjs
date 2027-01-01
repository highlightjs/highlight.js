'use strict';

import beginKeywords from './beginKeywords.mjs'
import binaryNumber from './binaryNumber.mjs'
import bomMarkdown from './bomMarkdown.mjs'
import cNumber from './cNumber.mjs'
import getLanguage from './getLanguage.mjs'
import highlight from './highlight.mjs'
import ident from './ident.mjs'
import number from './number.mjs'
import registerAlias from './registerAlias.mjs'
import registerLanguage from './registerLanguage.mjs'
import unregisterLanguage from './unregisterLanguage.mjs'
import starters from './starters.mjs'
import underscoreIdent from './underscoreIdent.mjs'
import multiClassMatch from './multiClassMatch.mjs'
import normalizeLineEncoding from './normalizeLineEncoding.mjs'
import newInstance from './newInstance.mjs'
import loadLanguage from './loadLanguage.mjs'
import aliasMapGuard from './aliasMapGuard.mjs'
import modes from './modes.mjs'
import exportsManifest from './exportsManifest.mjs'

describe('api', function() {
  beginKeywords.apply(this);
  binaryNumber.apply(this);
  bomMarkdown.apply(this);
  cNumber.apply(this);
  getLanguage.apply(this);
  highlight.apply(this);
  ident.apply(this);
  number.apply(this);
  registerAlias.apply(this);
  registerLanguage.apply(this);
  unregisterLanguage.apply(this);
  starters.apply(this);
  underscoreIdent.apply(this);
  multiClassMatch.apply(this);
  normalizeLineEncoding.apply(this);
  newInstance.apply(this);
  loadLanguage.apply(this);
  aliasMapGuard.apply(this);
  modes.apply(this);
  exportsManifest.apply(this);
});
