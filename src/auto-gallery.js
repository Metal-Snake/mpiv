// Own addition of this fork: albums without a site rule.
//
// Upstream knows albums only from rules with a "g" (gallery) part. This file turns a hovered
// link that points straight to an image or video file into an album of the page's other such
// links, in two steps:
//   1. lightbox groups: links that share the group attribute of a lightbox script
//      (rel="lightbox[x]" / rel="gallery-x", data-lightbox, data-fancybox, data-gallery, ...)
//   2. neighbours (option cfg.galleryNearby): without a group, the nearest ancestor that holds
//      at least one more link to an image file; all its image links form the album
// detect() runs on the result of RuleMatcher.adaptiveFind(), so every rule keeps priority: only
// links whose found URL is the link target itself (no rule rewrote it) are turned into albums.

import {cfg} from './app.js';
import {$$} from './dom.js';
import {rel2abs} from './util.js';
import {RX_MEDIA_URL} from './vars.js';

/** Attributes lightbox scripts use to group their links. */
const GROUP_ATTRS = ['data-lightbox', 'data-fancybox', 'data-gallery', 'data-fslightbox', 'rel'];
/** rel values that name a group, e.g. lightbox[holiday], gallery-all, prettyPhoto[pp]. */
const RX_REL_GROUP = /lightbox|gallery|fancybox|colorbox|shadowbox|prettyphoto|slimbox|thickbox/i;
/** How many ancestors step 2 climbs at most looking for neighbours. */
const MAX_NEIGHBOUR_LEVELS = 6;

/**
 * @param {?mpiv.RuleMatchInfo} info what RuleMatcher.adaptiveFind() found
 * @return {?mpiv.RuleMatchInfo} the same info, or one that opens an album
 */
export function detect(info) {
  const link = info && info.node;
  if (!link || link.tagName !== 'A' || info.gallery || !info.url ||
      info.url !== linkUrl(link) || !RX_MEDIA_URL.test(info.url))
    return info;
  const links = groupLinks(link) || cfg.galleryNearby && neighbourLinks(link);
  if (!links)
    return info;
  const items = toItems(links);
  if (items.length < 2)
    return info;
  items.index = Math.max(0, items.findIndex(item => item.url === info.url));
  return Object.assign({}, info, {
    // s: 'gallery' makes startGallery() read the current page instead of fetching the URL
    rule: Object.assign({}, info.rule, {s: 'gallery'}),
    gallery: () => items,
  });
}

/** The URL MPIV takes from a link (see adaptiveFind), made absolute. */
function linkUrl(link) {
  const ds = link.dataset;
  const url = ds.expandedUrl || ds.fullUrl || ds.url || link.href || '';
  return url && !url.startsWith('data:') ? rel2abs(url) : '';
}

/** Step 1: links of the same lightbox group, or null if the link has no group. */
function groupLinks(link) {
  for (const attr of GROUP_ATTRS) {
    const value = link.getAttribute(attr);
    if (!value || attr === 'rel' && !RX_REL_GROUP.test(value))
      continue;
    // fancybox and lightbox2 also accept the attribute without a value: one album per page
    const sameGroup = [...$$(`a[${attr}]`, link.ownerDocument)]
      .filter(a => a.getAttribute(attr) === value);
    return sameGroup.length > 1 ? sameGroup : null;
  }
  return null;
}

/** Step 2: the image links of the nearest ancestor that has more than this one. */
function neighbourLinks(link) {
  let container = link.parentElement;
  for (let level = 0; container && level < MAX_NEIGHBOUR_LEVELS; level++) {
    const imageLinks = [...$$('a[href]', container)].filter(a => isMediaLink(a));
    if (imageLinks.length > 1)
      return imageLinks;
    if (container === link.ownerDocument.body)
      break;
    container = container.parentElement;
  }
  return null;
}

const isMediaLink = a => RX_MEDIA_URL.test(linkUrl(a));

/** Album items in page order, each image once, with a caption from the link or its image. */
function toItems(links) {
  const seen = new Set();
  const items = [];
  for (const a of links) {
    const url = linkUrl(a);
    if (!url || seen.has(url) || !RX_MEDIA_URL.test(url))
      continue;
    seen.add(url);
    const img = a.querySelector('img');
    const desc = [a.title, img && (img.alt || img.title)]
      .map(text => (text || '').trim())
      .find(text => text && !/^https?:\/\//.test(text));
    items.push({url, desc: desc || ''});
  }
  return items;
}
