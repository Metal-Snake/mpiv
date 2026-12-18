// Own addition of this fork: look through overlays.
//
// Some sites put a transparent element over their pictures, e.g. the poster frame of a video
// player (tagesschau.de) or a link layer. The mouse then hovers that element, not the picture,
// so MPIV found nothing. When the hovered element yields nothing, findBelow() checks the
// pictures underneath at the same point and takes the first one MPIV can show.
//
// To keep big layers (dialogs, cookie banners, page-wide link layers) from opening pictures
// they merely cover, the hovered element may be at most MAX_OVERLAY_RATIO times as large as
// the picture below it.

import {ai} from './app.js';
import * as RuleMatcher from './rule-matcher.js';

/** How much larger than the picture the hovered layer may be (area). */
const MAX_OVERLAY_RATIO = 1.5;
/** How many elements under the cursor are checked at most. */
const MAX_LAYERS = 20;

/**
 * @param {Element} hovered the element under the mouse, which yielded nothing
 * @param {{clientX: number, clientY: number}} pointer the mouse event
 * @returns {?mpiv.RuleMatchInfo}
 */
export function findBelow(hovered, pointer) {
  if (!hovered || !pointer || pointer.clientX == null)
    return null;
  const hoveredArea = area(hovered);
  const layers = document.elementsFromPoint(pointer.clientX, pointer.clientY)
    .slice(0, MAX_LAYERS);
  for (const layer of layers) {
    if (layer.tagName !== 'IMG' || layer === hovered || layer === ai.popup)
      continue;
    const pictureArea = area(layer);
    if (!pictureArea || hoveredArea > pictureArea * MAX_OVERLAY_RATIO)
      continue;
    const info = RuleMatcher.adaptiveFind(layer);
    if (info && info.url)
      return info;
  }
  return null;
}

function area(element) {
  const {width, height} = element.getBoundingClientRect();
  return width * height;
}
