'use strict';

const { createState } = require('../../src/state');
const {
  createFallingMine,
  updateFallingMine,
  renderFallingMine,
  MINE_WIDTH,
  MINE_HEIGHT,
  MINE_SCORE,
  MINE_SPEED,
} = require('../../src/entities/enemies/fallingMine');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.seed = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

describe('createFallingMine — shape', () => {
  test('has correct fields', () => {
    const m = createFallingMine(500, 40);
    expect(m.worldX).toBe(500);
    expect(m.y).toBe(40);
    expect(m.width).toBe(MINE_WIDTH);
    expect(m.height).toBe(MINE_HEIGHT);
    expect(m.health).toBe(1);
    expect(m.maxHealth).toBe(1);
    expect(m.active).toBe(true);
    expect(m.type).toBe('fallingMine');
    expect(m.score).toBe(MINE_SCORE);
  });
});

describe('updateFallingMine — movement', () => {
  test('falls at constant speed (y increases)', () => {
    const state = makeState();
    const m = createFallingMine(500, 40);
    const y0 = m.y;
    updateFallingMine(m, state, 0.5);
    expect(m.y).toBeGreaterThan(y0);
    expect(m.y).toBeCloseTo(y0 + MINE_SPEED * 0.5, 3);
  });

  test('deactivates when hitting terrain floor', () => {
    const state = makeState();
    // Terrain height 60 -> groundY = 300 - 60 = 240
    const m = createFallingMine(500, 235);
    updateFallingMine(m, state, 0.1);
    expect(m.active).toBe(false);
  });

  test('deactivates when off left edge', () => {
    const state = makeState();
    const m = createFallingMine(10, 40);
    updateFallingMine(m, state, 100);
    expect(m.active).toBe(false);
  });

  test('deactivates when falling past bottom of screen', () => {
    const state = makeState();
    const m = createFallingMine(500, 295);
    updateFallingMine(m, state, 1.0);
    expect(m.active).toBe(false);
  });
});

describe('renderFallingMine', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const m = createFallingMine(100, 40);
    renderFallingMine(ctx, m, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const m = createFallingMine(100, 40);
    renderFallingMine(ctx, m, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
