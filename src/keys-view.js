// Own addition of this fork: the "Hotkeys" section of the settings dialog (see keys.js).
// setup-view.js adds createSection(), setup.js calls render() and collect().

import {$$, $new} from './dom.js';
import {ACTIONS, changedKeys, displayKey, effectiveKeys, findConflicts, isModifierOnly} from './keys.js';
import {describeKey, eventModifiers} from './util.js';

const CSS = `
  #_keys .grid {
    display: grid;
    grid-template-columns: repeat(2, max-content minmax(8em, 1fr) max-content);
    gap: .2em .5em;
    align-items: center;
    max-height: 30vh;
    overflow-y: auto;
  }
  #_keys input {
    font: inherit;
    min-width: 0;
    cursor: pointer;
  }
  #_keys input:focus {
    outline: 2px solid Highlight;
  }
  #_keys input.conflict {
    background-color: #f888;
  }
  #_keys button {
    margin: 0 1em 0 0;
    padding: 0 .4em;
  }
  #_keys p {
    margin: .3em 0;
  }
`;

export function createSection() {
  return $new('details#_keys', {style: 'order:1; padding-top: .5em;'}, [
    $new('style', CSS),
    $new('summary', {style: 'cursor: pointer'}, $new('b', 'Hotkeys in the popup...')),
    $new('p', [
      'Click a field and press keys to add them (also with Ctrl or Alt; not with Shift, ',
      'which zooms or closes the popup when released). ',
      $new('kbd', 'Backspace'), ' removes the last key, ', $new('kbd', 'Del'),
      ' all of them, ↺ restores the default. The help above shows the default keys.',
    ]),
    $new('div.grid', ACTIONS.flatMap(({id, label}) => [
      $new('span', label),
      $new('input', {readOnly: true, 'data-action': id}),
      $new('button', {'data-reset': id, title: 'Restore the default keys'}, '↺'),
    ])),
  ]);
}

/**
 * @param {ShadowRoot} root of the settings dialog
 * @param {Object<string, string[]>} [keysConfig] cfg.keys
 */
export function render(root, keysConfig) {
  const keysByAction = effectiveKeys(keysConfig);
  for (const input of $$('#_keys input[data-action]', root))
    setKeys(input, keysByAction[input.dataset.action]);
  markConflicts(root);
  if (root.keysViewReady)
    return;
  root.keysViewReady = true;
  // In capture phase on the root: setup.js stops the propagation of keydown there, so a
  // listener on the inputs themselves would never run.
  root.addEventListener('keydown', e => onKeyDown(e, root), true);
  root.addEventListener('click', e => {
    const action = e.target.dataset && e.target.dataset.reset;
    if (!action)
      return;
    e.preventDefault();
    const {keys} = ACTIONS.find(a => a.id === action);
    setKeys(root.querySelector(`#_keys input[data-action="${action}"]`), keys);
    markConflicts(root);
  });
}

/** @param {ShadowRoot} root of the settings dialog */
export function collect(root) {
  const keysByAction = {};
  for (const input of $$('#_keys input[data-action]', root))
    keysByAction[input.dataset.action] = getKeys(input);
  return changedKeys(keysByAction);
}

function onKeyDown(e, root) {
  const input = e.target;
  if (!input.dataset || !input.dataset.action)
    return;
  const key = describeKey(e);
  const modifiers = eventModifiers(e);
  // Tab and Shift+Tab keep moving the focus, so they cannot be bound.
  if (e.key === 'Tab' && (!modifiers || modifiers === '+'))
    return;
  e.preventDefault();
  // Shift has a meaning of its own in the popup (events.onKeyUp zooms or closes on release).
  if (isModifierOnly(key) || e.shiftKey)
    return;
  let keys = getKeys(input);
  if (key === 'Backspace')
    keys = keys.slice(0, -1);
  else if (key === 'Delete')
    keys = [];
  else if (!keys.includes(key))
    keys = [...keys, key];
  setKeys(input, keys);
  markConflicts(root);
}

const getKeys = input => JSON.parse(input.dataset.keys || '[]');

function setKeys(input, keys) {
  input.dataset.keys = JSON.stringify(keys);
  input.value = keys.map(displayKey).join(', ');
  input.placeholder = keys.length ? '' : 'none';
}

/** Marks keys used by several actions: only the first of them would get the key. */
function markConflicts(root) {
  const inputs = [...$$('#_keys input[data-action]', root)];
  const keysByAction = {};
  for (const input of inputs)
    keysByAction[input.dataset.action] = getKeys(input);
  const conflicts = findConflicts(keysByAction);
  for (const input of inputs) {
    const clashes = getKeys(input).filter(key => conflicts.has(key));
    input.classList.toggle('conflict', clashes.length > 0);
    input.title = clashes
      .map(key => `${displayKey(key)} is also used by: ${conflicts.get(key).join(', ')}`)
      .join('\n');
  }
}
