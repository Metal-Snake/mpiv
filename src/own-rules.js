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
  // golem.de: article galleries (div.go-gallery) show resized copies from
  // scr*.golem.de/screenshots/<folder>/thumb620/<file>; the original lies in <folder> itself.
  // Hovering one picture opens the whole gallery as an album.
  if (dotDomain.endsWith('.golem.de'))
    rules.push({
      r: /\/\/scr\d*\.golem\.de\/screenshots\/.+?\/thumb\d+\/[^/?#]+$/,
      s: 'gallery',
      g: golemGallery,
    });
}

const RX_GOLEM_THUMB = /\/thumb\d+(\/[^/?#]+)$/;

/** Gallery parser for golem.de: all pictures of the hovered gallery, else just the hovered one. */
function golemGallery(text, doc, docUrl, match, rule, node) {
  const original = url => url.replace(RX_GOLEM_THUMB, '$1');
  const gallery = node.closest('.go-gallery');
  const images = gallery ? [...gallery.querySelectorAll('img')] : [node];
  const items = images.map(img => ({
    url: original(img.currentSrc || img.src),
    desc: img.alt, // the caption without the "Bild 3/30:" counter
  }));
  items.index = Math.max(0, images.indexOf(node));
  return items;
}
