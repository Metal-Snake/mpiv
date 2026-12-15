// Own addition of this fork: configurable hotkeys in the popup.
//
// A key is written the way util.describeKey() describes a keydown event: modifier prefixes
// (! Alt, ^ Ctrl, # Meta, + Shift) followed by `event.key` for named keys (Escape, ArrowLeft)
// or `event.code` for the others (KeyA, Digit1, Minus).
//
// events.onKeyDown() keeps upstream's `switch` over the default keys untouched: translate()
// turns a key the user bound to an action into that action's first default key, and turns a
// default key that is no longer bound to its action into '' (no action, like an unknown key).
// This keeps the change to upstream's code to one line, so upstream merges stay easy.
//
// "Open popup" has no default key and no case in upstream's switch: its keys are translated
// into OPEN_POPUP, which events.onKeyDown() handles before the switch while no popup is shown.
//
// This file has no imports, so tests can load it in Node.

/** What translate() returns for the keys of the "Open popup" action. */
export const OPEN_POPUP = 'mpiv:openPopup';

/** Actions in the order the settings dialog shows them; the first key (or `token`) is the
 * one events.onKeyDown() handles. */
export const ACTIONS = [
  {id: 'open', label: 'Open popup (on hover)', keys: [], token: OPEN_POPUP},
  {id: 'next', label: 'Next (in album)', keys: ['ArrowRight', 'KeyJ']},
  {id: 'prev', label: 'Previous (in album)', keys: ['ArrowLeft', 'KeyK']},
  {id: 'zoomIn', label: 'Zoom in', keys: ['Equal', 'NumpadAdd']},
  {id: 'zoomOut', label: 'Zoom out', keys: ['Minus', 'NumpadSubtract']},
  {id: 'rotateLeft', label: 'Rotate left', keys: ['KeyL']},
  {id: 'rotateRight', label: 'Rotate right', keys: ['KeyR']},
  {id: 'flipH', label: 'Flip horizontally', keys: ['KeyH']},
  {id: 'flipV', label: 'Flip vertically', keys: ['KeyV']},
  {id: 'antialias', label: 'Antialiasing', keys: ['KeyA']},
  {id: 'caption', label: 'Caption in info', keys: ['KeyC']},
  {id: 'info', label: 'Info', keys: ['KeyI']},
  {id: 'download', label: 'Download', keys: ['KeyD']},
  {id: 'fullscreen', label: 'Fullscreen', keys: ['KeyF']},
  {id: 'mute', label: 'Mute', keys: ['KeyM']},
  {id: 'night', label: 'Night mode', keys: ['KeyN']},
  {id: 'openTab', label: 'Open in tab', keys: ['KeyT']},
  {id: 'close', label: 'Close', keys: ['Escape']},
];

/** Keys that only modify others; they cannot be bound alone. */
const MODIFIER_KEYS = ['Alt', 'AltGraph', 'Control', 'Meta', 'Shift', 'OS', 'CapsLock'];

/** @param {string} key as described by util.describeKey() */
export const isModifierOnly = key => MODIFIER_KEYS.includes(key.replace(/^[!^#+]+/, ''));

/**
 * The keys of each action: the user's own list where there is one, else the defaults.
 * @param {Object<string, string[]>} [keysConfig] cfg.keys: only the actions the user changed
 * @return {Object<string, string[]>}
 */
export function effectiveKeys(keysConfig) {
  const result = {};
  for (const {id, keys} of ACTIONS) {
    const own = keysConfig && keysConfig[id];
    result[id] = Array.isArray(own) ? own.filter(k => typeof k === 'string' && k) : keys;
  }
  return result;
}

/**
 * Only the actions whose keys differ from the defaults, for storing in cfg.keys.
 * @param {Object<string, string[]>} keysByAction
 */
export function changedKeys(keysByAction) {
  const result = {};
  for (const {id, keys} of ACTIONS) {
    const own = keysByAction[id];
    if (own && own.join(' ') !== keys.join(' '))
      result[id] = own;
  }
  return result;
}

/**
 * Keys bound to more than one action, mapped to the labels of those actions.
 * @param {Object<string, string[]>} keysByAction
 * @return {Map<string, string[]>}
 */
export function findConflicts(keysByAction) {
  const actionsOfKey = new Map();
  for (const {id, label} of ACTIONS)
    for (const key of keysByAction[id] || [])
      actionsOfKey.set(key, [...actionsOfKey.get(key) || [], label]);
  for (const [key, labels] of actionsOfKey)
    if (labels.length < 2)
      actionsOfKey.delete(key);
  return actionsOfKey;
}

let cachedConfig, cachedTranslation;

/** @param {Object<string, string[]>} [keysConfig] */
function buildTranslation(keysConfig) {
  const translation = new Map();
  const keysByAction = effectiveKeys(keysConfig);
  // Default keys first: those the user took away from their action do nothing...
  for (const {keys} of ACTIONS)
    for (const key of keys)
      translation.set(key, '');
  // ...then the actual bindings, which also win over a default key of another action.
  // If a key is bound twice, the first action in ACTIONS wins.
  for (const {id, keys, token} of [...ACTIONS].reverse())
    for (const key of keysByAction[id])
      translation.set(key, token || keys[0]);
  return translation;
}

/**
 * Turns a pressed key into the default key events.onKeyDown() handles for its action.
 * Keys no action uses come back unchanged, so upstream's handling of them stays.
 * @param {string} key as described by util.describeKey()
 * @param {Object<string, string[]>} [keysConfig] cfg.keys
 * @return {string}
 */
export function translate(key, keysConfig) {
  if (!keysConfig || !Object.keys(keysConfig).length)
    return key;
  if (cachedConfig !== keysConfig) {
    cachedConfig = keysConfig;
    cachedTranslation = buildTranslation(keysConfig);
  }
  const translated = cachedTranslation.get(key);
  return translated === undefined ? key : translated;
}

const KEY_NAMES = {
  ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
  Equal: '=', Minus: '-', Space: 'Space', Escape: 'Esc',
  BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'",
  Comma: ',', Period: '.', Slash: '/', Backquote: '`',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *',
  NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter',
};
const MODIFIER_NAMES = {'!': 'Alt+', '^': 'Ctrl+', '#': 'Meta+', '+': 'Shift+'};

/** A key for people: "Ctrl+d" instead of "^KeyD". */
export function displayKey(key) {
  const [, modifiers, name] = key.match(/^([!^#+]*)(.*)$/);
  const readable = KEY_NAMES[name] ||
    name.replace(/^Key([A-Z])$/, (_, letter) => letter.toLowerCase())
      .replace(/^Digit(\d)$/, '$1')
      .replace(/^Numpad(\d)$/, 'Num $1');
  return [...modifiers].map(m => MODIFIER_NAMES[m]).join('') + readable;
}
