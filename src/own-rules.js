// Own addition of this fork: built-in rules for sites upstream does not cover.
// ruler.js calls addOwnRules() after upstream's site rules; custom host rules still come
// first, so the user can override these.

import {dotDomain} from './vars.js';

/** @param {mpiv.HostRule[]} rules */
export function addOwnRules(rules) {
  // mactechnews.de: gallery links (sidebar, gallery pages) lead to an HTML page whose
  // picture links to the original on data.mactechnews.de
  if (dotDomain.endsWith('.mactechnews.de'))
    rules.push({
      r: /mactechnews\.de\/gallery\/picture\//,
      q: '#ContentPlaceHolder1_PictureAnchor',
    });
}
