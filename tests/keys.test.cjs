'use strict';

// Own addition of this fork: tests for the configurable hotkeys (src/keys.js).

const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {test} = require('node:test');

const loadKeys = () => import(pathToFileURL(path.resolve(__dirname, '../src/keys.js')).href);

test('without own keys every key stays as it is', async () => {
  const {translate} = await loadKeys();
  for (const config of [undefined, {}])
    for (const key of ['KeyD', 'KeyS', 'ArrowRight', '^Control', '+Shift'])
      assert.equal(translate(key, config), key);
});

test('an own key acts like the default key of its action', async () => {
  const {translate} = await loadKeys();
  const config = {download: ['KeyS', '^KeyD'], next: ['Space']};
  assert.equal(translate('KeyS', config), 'KeyD');
  assert.equal(translate('^KeyD', config), 'KeyD');
  assert.equal(translate('Space', config), 'ArrowRight');
});

test('a default key taken away from its action does nothing', async () => {
  const {translate} = await loadKeys();
  const config = {download: ['KeyS'], next: ['Space']};
  assert.equal(translate('KeyD', config), '');
  assert.equal(translate('ArrowRight', config), '');
  assert.equal(translate('KeyJ', config), '');
});

test('keys no action uses keep upstream handling', async () => {
  const {translate} = await loadKeys();
  const config = {download: ['KeyS']};
  for (const key of ['^Control', '^ContextMenu', '+Shift', '!Alt', 'KeyX', 'KeyM'])
    assert.equal(translate(key, config), key);
});

test('a default key moved to another action goes to that action', async () => {
  const {translate} = await loadKeys();
  // "d" now opens in a tab; download moves to "s"
  const config = {download: ['KeyS'], openTab: ['KeyD']};
  assert.equal(translate('KeyD', config), 'KeyT');
  assert.equal(translate('KeyT', config), '');
  assert.equal(translate('KeyS', config), 'KeyD');
});

test('a key bound twice goes to the action listed first', async () => {
  const {translate, findConflicts} = await loadKeys();
  const config = {next: ['KeyX'], download: ['KeyX']};
  assert.equal(translate('KeyX', config), 'ArrowRight');
  assert.deepEqual([...findConflicts({next: ['KeyX'], download: ['KeyX']})],
    [['KeyX', ['Next (in album)', 'Download']]]);
});

test('keys of "Open popup" become OPEN_POPUP, other keys stay', async () => {
  const {translate, OPEN_POPUP} = await loadKeys();
  const config = {open: ['^ArrowDown']};
  assert.equal(translate('^ArrowDown', config), OPEN_POPUP);
  assert.equal(translate('ArrowDown', config), 'ArrowDown');
  assert.equal(translate('ArrowRight', config), 'ArrowRight');
  // without own keys nothing opens the popup
  assert.notEqual(translate('^ArrowDown', {}), OPEN_POPUP);
});

test('only changed actions are stored', async () => {
  const {changedKeys, effectiveKeys} = await loadKeys();
  const keys = effectiveKeys({});
  assert.deepEqual(changedKeys(keys), {});
  keys.download = ['KeyS'];
  keys.mute = [];
  assert.deepEqual(changedKeys(keys), {download: ['KeyS'], mute: []});
  // broken stored values fall back to the defaults
  assert.deepEqual(effectiveKeys({download: 'KeyS'}).download, ['KeyD']);
});

test('keys are shown readable', async () => {
  const {displayKey, isModifierOnly} = await loadKeys();
  assert.equal(displayKey('KeyD'), 'd');
  assert.equal(displayKey('^+KeyD'), 'Ctrl+Shift+d');
  assert.equal(displayKey('ArrowLeft'), '←');
  assert.equal(displayKey('Digit1'), '1');
  assert.equal(displayKey('Numpad1'), 'Num 1');
  assert.equal(displayKey('Escape'), 'Esc');
  assert.equal(isModifierOnly('^Control'), true);
  assert.equal(isModifierOnly('+KeyA'), false);
});
