'use strict';

// Own addition of this fork: tests for the generic size rule (src/size-guess.js).

const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {test} = require('node:test');

const load = () => import(pathToFileURL(path.resolve(__dirname, '../src/size-guess.js')).href);

const cases = [
  ['WordPress size suffix',
    'https://blog.example/wp-content/uploads/2024/05/photo-300x200.jpg',
    ['https://blog.example/wp-content/uploads/2024/05/photo.jpg']],
  ['name suffix, query kept',
    'https://site.example/img/photo_thumb.png?v=2',
    ['https://site.example/img/photo.png?v=2']],
  ['cloudimg with host alias',
    'https://heise.cloudimg.io/v7/_www-heise-de_/imgs/18/1/a.jpeg?org_if_sml=1&q=30&width=1200',
    ['https://www.heise.de/imgs/18/1/a.jpeg']],
  ['Cloudinary transformations',
    'https://res.cloudinary.com/demo/image/upload/w_300,c_fill/v1712/sample.jpg',
    ['https://res.cloudinary.com/demo/image/upload/v1712/sample.jpg']],
  ['size parameters',
    'https://x.imgix.net/p/a.jpg?w=400&h=300&fit=crop',
    ['https://x.imgix.net/p/a.jpg']],
  ['size folder with parameter (tagesschau)',
    'https://images.tagesschau.de/image/17cc/AAAB/AAAC/16x7/bundesrat-506.webp?width=1280',
    ['https://images.tagesschau.de/image/17cc/AAAB/AAAC/original/bundesrat-506.webp',
      'https://images.tagesschau.de/image/17cc/AAAB/AAAC/bundesrat-506.webp',
      'https://images.tagesschau.de/image/17cc/AAAB/AAAC/16x7/bundesrat-506.webp']],
  ['size folder with suffix',
    'https://images.tagesschau.de/image/17cc/AAAB/AAAC/16x9-small/afd-774.webp?width=384',
    ['https://images.tagesschau.de/image/17cc/AAAB/AAAC/original/afd-774.webp',
      'https://images.tagesschau.de/image/17cc/AAAB/AAAC/afd-774.webp',
      'https://images.tagesschau.de/image/17cc/AAAB/AAAC/16x9-small/afd-774.webp']],
];

for (const [name, url, guesses] of cases)
  test(`${name}: guesses first, original URL last`, async () => {
    const {guessFullSize, RX_GENERIC_SIZE} = await load();
    assert.ok(RX_GENERIC_SIZE.test(url), 'the quick filter lets it through');
    assert.deepEqual(guessFullSize(url), [...guesses, url]);
  });

test('nothing to change: no match, so other rules get their turn', async () => {
  const {guessFullSize, RX_GENERIC_SIZE} = await load();
  const url = 'https://example.com/plain.jpg';
  assert.ok(!RX_GENERIC_SIZE.test(url));
  assert.equal(guessFullSize(url), null);
});
