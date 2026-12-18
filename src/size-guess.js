// Own addition of this fork: guess the full-size URL from a typical thumbnail URL, for all
// sites (used by the generic size rule in own-rules.js). The patterns follow what maxurl
// (github.com/qsniyg/maxurl) does for many sites; the code is written anew here.
// No imports, so tests/size-guess.test.cjs can load it in Node.

const IMAGE_EXT = '(\\.(?:jpe?g|png|gif|webp|avif))(?=$|[?#])';
/** Quick filter: only URLs that one of the steps in guessFullSize() can change. */
export const RX_GENERIC_SIZE = new RegExp([
  /-\d{2,4}x\d{2,4}\./,
  /[_-](?:thumb|thumbnail|small|medium)\./,
  /\.cloudimg\.io\//,
  /\/image\/upload\//,
  /\/\d{1,4}x\d{1,4}(?:-[a-z]+)?\/[^/?#]+(?:[?#]|$)/,
  /[?&](?:w|width|h|height|resize|fit|crop|size)=/,
].map(rx => rx.source).join('|'), 'i');
/** A folder named after a size or aspect ratio right before the file: /16x7/, /16x9-small/ */
const RX_SIZE_FOLDER = /\/\d{1,4}x\d{1,4}(?:-[a-z]+)?(\/[^/?#]+)(?:[?#].*)?$/i;
const RX_WORDPRESS_SIZE = new RegExp('-\\d{2,4}x\\d{2,4}' + IMAGE_EXT, 'i');
const RX_NAME_SUFFIX = new RegExp('[_-](?:thumb|thumbnail|small|medium)' + IMAGE_EXT, 'i');
const RX_CLOUDIMG = new RegExp('^https?://[^/]+\\.cloudimg\\.io/' +
  '(?:v7|(?:width|height|bound|crop|fit|cover)/[^/]+/[^/]+)/(.+?)(?:[?#].*)?$', 'i');
const RX_CLOUDINARY = /(\/image\/upload\/)(?:[a-z]{1,2}_[^/]+\/)+/;
const RX_SIZE_PARAMS = /\?(?:[^#]*&)?(?:w|width|h|height|resize|fit|crop|size)=[^#]*/i;

/**
 * Returns the guesses, best first, and the original URL last. MPIV tries them in order: one
 * that fails to load, or loads smaller than the picture on the page (app.js), is skipped.
 * @param {string} url
 * @returns {?string[]} null when nothing could be changed, so other rules get their turn
 */
export function guessFullSize(url) {
  const guesses = [];
  // e.g. tagesschau.de: .../16x7/name.webp?width=1280 -> .../original/name.webp
  if (RX_SIZE_FOLDER.test(url))
    guesses.push(url.replace(RX_SIZE_FOLDER, '/original$1'), url.replace(RX_SIZE_FOLDER, '$1'));
  const big = url
    // WordPress: photo-300x200.jpg -> photo.jpg
    .replace(RX_WORDPRESS_SIZE, '$1')
    // photo_thumb.png, photo-small.jpg -> photo.png, photo.jpg
    .replace(RX_NAME_SUFFIX, '$1')
    // cloudimg: host.cloudimg.io/v7/_www-heise-de_/imgs/a.jpg?width=1200
    //   -> https://www.heise.de/imgs/a.jpg (the _alias_ names the original host)
    .replace(RX_CLOUDIMG, (all, rest) => rest
      .replace(/^_([a-z0-9-]+)_\//i, (alias, host) => `https://${host.replace(/-/g, '.')}/`)
      .replace(/^(?!https?:)/, 'https://'))
    // Cloudinary: /image/upload/w_300,c_fill/v1712/a.jpg -> /image/upload/v1712/a.jpg
    .replace(RX_CLOUDINARY, '$1')
    // size parameters (imgix and others): a.jpg?w=400&h=300 -> a.jpg
    .replace(RX_SIZE_PARAMS, '');
  if (big !== url)
    guesses.push(big);
  return guesses.length ? [...new Set([...guesses, url])] : null;
}
