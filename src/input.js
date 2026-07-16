'use strict';

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'KeyZ', 'KeyX', 'KeyM',
  'Space', 'Enter',
]);

function onKeyDown(state, event) {
  if (GAME_KEYS.has(event.code)) event.preventDefault();
  state.keys[event.code] = true;
}

function onKeyUp(state, event) {
  if (GAME_KEYS.has(event.code)) event.preventDefault();
  state.keys[event.code] = false;
}

function initInput(state, target) {
  const t = target || document;
  state._onKeyDown = onKeyDown.bind(null, state);
  state._onKeyUp = onKeyUp.bind(null, state);
  t.addEventListener('keydown', state._onKeyDown);
  t.addEventListener('keyup', state._onKeyUp);
}

function destroyInput(state, target) {
  const t = target || document;
  if (state._onKeyDown) {
    t.removeEventListener('keydown', state._onKeyDown);
    delete state._onKeyDown;
  }
  if (state._onKeyUp) {
    t.removeEventListener('keyup', state._onKeyUp);
    delete state._onKeyUp;
  }
}

function isKeyDown(state, code) {
  return state.keys[code] === true;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initInput, destroyInput, isKeyDown };
}
