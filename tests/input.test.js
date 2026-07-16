'use strict';

const { initInput, destroyInput, isKeyDown } = require('../src/input');
const { createState } = require('../src/state');

function fireKey(target, type, code) {
  const event = new KeyboardEvent(type, { code, bubbles: true });
  target.dispatchEvent(event);
}

describe('initInput', () => {
  test('keydown sets state.keys[code] to true', () => {
    const state = createState();
    initInput(state, document);
    fireKey(document, 'keydown', 'ArrowUp');
    expect(state.keys['ArrowUp']).toBe(true);
    destroyInput(state, document);
  });

  test('keyup sets state.keys[code] to false', () => {
    const state = createState();
    initInput(state, document);
    fireKey(document, 'keydown', 'ArrowLeft');
    fireKey(document, 'keyup', 'ArrowLeft');
    expect(state.keys['ArrowLeft']).toBe(false);
    destroyInput(state, document);
  });

  test('multiple keys tracked independently', () => {
    const state = createState();
    initInput(state, document);
    fireKey(document, 'keydown', 'ArrowUp');
    fireKey(document, 'keydown', 'Space');
    expect(state.keys['ArrowUp']).toBe(true);
    expect(state.keys['Space']).toBe(true);
    fireKey(document, 'keyup', 'ArrowUp');
    expect(state.keys['ArrowUp']).toBe(false);
    expect(state.keys['Space']).toBe(true);
    destroyInput(state, document);
  });

  test('untracked key starts as undefined', () => {
    const state = createState();
    expect(state.keys['KeyZ']).toBeUndefined();
  });
});

describe('destroyInput', () => {
  test('removes keydown listener so keys no longer update', () => {
    const state = createState();
    initInput(state, document);
    destroyInput(state, document);
    fireKey(document, 'keydown', 'ArrowDown');
    expect(state.keys['ArrowDown']).toBeUndefined();
  });

  test('removes keyup listener so keys no longer update', () => {
    const state = createState();
    initInput(state, document);
    fireKey(document, 'keydown', 'Enter');
    destroyInput(state, document);
    fireKey(document, 'keyup', 'Enter');
    expect(state.keys['Enter']).toBe(true);
  });

  test('cleans up _onKeyDown and _onKeyUp from state', () => {
    const state = createState();
    initInput(state, document);
    destroyInput(state, document);
    expect(state._onKeyDown).toBeUndefined();
    expect(state._onKeyUp).toBeUndefined();
  });
});

describe('isKeyDown', () => {
  test('returns true when key is pressed', () => {
    const state = createState();
    initInput(state, document);
    fireKey(document, 'keydown', 'Space');
    expect(isKeyDown(state, 'Space')).toBe(true);
    destroyInput(state, document);
  });

  test('returns false when key is released', () => {
    const state = createState();
    initInput(state, document);
    fireKey(document, 'keydown', 'Space');
    fireKey(document, 'keyup', 'Space');
    expect(isKeyDown(state, 'Space')).toBe(false);
    destroyInput(state, document);
  });

  test('returns false for key never pressed', () => {
    const state = createState();
    expect(isKeyDown(state, 'KeyQ')).toBe(false);
  });
});
