'use strict';

const { createState } = require('../src/state');
const {
  dropBomb,
  updateBombs,
  BOMB_MAX_ONSCREEN,
  BOMB_GRAVITY,
  BOMB_LIFETIME,
  BOMB_WIDTH,
  BOMB_HEIGHT,
} = require('../src/entities/bomb');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 400 };
  state.running = true;
  state.world.worldX = 0;
  state.world.scrollSpeed = 60;
  state.chopper.x = 60;
  state.chopper.y = 100;
  state.chopper.width = 24;
  state.chopper.height = 12;
  state.chopper.vx = 0;
  return state;
}

describe('dropBomb', () => {
  test('adds a bomb to state.bombs', () => {
    const state = makeState();
    dropBomb(state);
    expect(state.bombs.length).toBe(1);
  });

  test('bomb starts active', () => {
    const state = makeState();
    dropBomb(state);
    expect(state.bombs[0].active).toBe(true);
  });

  test('bomb worldX starts at chopper center', () => {
    const state = makeState();
    dropBomb(state);
    const expected = state.world.worldX + state.chopper.x + Math.floor(state.chopper.width / 2);
    expect(state.bombs[0].worldX).toBe(expected);
  });

  test('bomb y starts at chopper bottom', () => {
    const state = makeState();
    dropBomb(state);
    const expected = state.chopper.y + state.chopper.height;
    expect(state.bombs[0].y).toBe(expected);
  });

  test('bomb has correct width and height', () => {
    const state = makeState();
    dropBomb(state);
    expect(state.bombs[0].width).toBe(BOMB_WIDTH);
    expect(state.bombs[0].height).toBe(BOMB_HEIGHT);
  });

  test('bomb vx is world scrollSpeed + chopper vx', () => {
    const state = makeState();
    state.chopper.vx = 40;
    dropBomb(state);
    expect(state.bombs[0].vx).toBe(state.world.scrollSpeed + 40);
  });

  test('cannot drop more than BOMB_MAX_ONSCREEN bombs', () => {
    const state = makeState();
    for (let i = 0; i < BOMB_MAX_ONSCREEN + 5; i++) {
      dropBomb(state);
    }
    expect(state.bombs.length).toBe(BOMB_MAX_ONSCREEN);
  });

  test('can drop another bomb after one goes inactive', () => {
    const state = makeState();
    for (let i = 0; i < BOMB_MAX_ONSCREEN; i++) dropBomb(state);
    state.bombs[0].active = false;
    state.bombs = state.bombs.filter(b => b.active);
    dropBomb(state);
    expect(state.bombs.length).toBe(BOMB_MAX_ONSCREEN);
  });
});

describe('updateBombs', () => {
  test('bomb vy increases each frame (gravity)', () => {
    const state = makeState();
    dropBomb(state);
    const vy0 = state.bombs[0].vy;
    updateBombs(state, 0.1);
    expect(state.bombs[0].vy).toBeGreaterThan(vy0);
  });

  test('bomb y increases each frame (falls down)', () => {
    const state = makeState();
    dropBomb(state);
    updateBombs(state, 0.1);
    const y0 = state.bombs[0].y;
    updateBombs(state, 0.1);
    expect(state.bombs[0].y).toBeGreaterThan(y0);
  });

  test('bomb worldX advances with vx', () => {
    const state = makeState();
    dropBomb(state);
    const x0 = state.bombs[0].worldX;
    const vx = state.bombs[0].vx;
    updateBombs(state, 0.1);
    expect(state.bombs[0].worldX).toBeCloseTo(x0 + vx * 0.1, 3);
  });

  test('bomb deactivated after BOMB_LIFETIME seconds', () => {
    const state = makeState();
    dropBomb(state);
    updateBombs(state, BOMB_LIFETIME + 0.01);
    expect(state.bombs.length).toBe(0);
  });

  test('bomb removed when it goes off right edge', () => {
    const state = makeState();
    dropBomb(state);
    state.bombs[0].worldX = state.world.worldX + state.viewport.width + 100;
    updateBombs(state, 0.016);
    expect(state.bombs.length).toBe(0);
  });

  test('inactive bombs cleaned from array', () => {
    const state = makeState();
    dropBomb(state);
    state.bombs[0].active = false;
    updateBombs(state, 0.016);
    expect(state.bombs.length).toBe(0);
  });

  test('KeyX just-pressed drops a bomb', () => {
    const state = makeState();
    state.bombKeyWasDown = false;
    state.keys['KeyX'] = true;
    updateBombs(state, 0.016);
    expect(state.bombs.length).toBe(1);
  });

  test('holding KeyX does not drop multiple bombs on successive frames', () => {
    const state = makeState();
    state.bombKeyWasDown = false;
    state.keys['KeyX'] = true;
    updateBombs(state, 0.016);
    updateBombs(state, 0.016);
    updateBombs(state, 0.016);
    expect(state.bombs.length).toBe(1);
  });

  test('KeyX held then released then pressed again drops a second bomb', () => {
    const state = makeState();
    state.keys['KeyX'] = true;
    updateBombs(state, 0.016);
    state.keys['KeyX'] = false;
    updateBombs(state, 0.016);
    state.keys['KeyX'] = true;
    updateBombs(state, 0.016);
    expect(state.bombs.length).toBe(2);
  });

  test('bombKeyWasDown updated to reflect current key state', () => {
    const state = makeState();
    state.keys['KeyX'] = true;
    updateBombs(state, 0.016);
    expect(state.bombKeyWasDown).toBe(true);
    state.keys['KeyX'] = false;
    updateBombs(state, 0.016);
    expect(state.bombKeyWasDown).toBe(false);
  });
});
