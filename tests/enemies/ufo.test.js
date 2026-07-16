'use strict';

const { createState } = require('../../src/state');
const {
  createUfo,
  updateUfo,
  renderUfo,
  UFO_WIDTH,
  UFO_HEIGHT,
  UFO_SCORE,
  UFO_HP,
  UFO_SPEED,
} = require('../../src/entities/enemies/ufo');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.running = true;
  return state;
}

describe('createUfo — shape', () => {
  test('has correct fields', () => {
    const u = createUfo(500, 40);
    expect(u.worldX).toBe(500);
    expect(u.y).toBe(40);
    expect(u.width).toBe(UFO_WIDTH);
    expect(u.height).toBe(UFO_HEIGHT);
    expect(u.health).toBe(UFO_HP);
    expect(u.maxHealth).toBe(UFO_HP);
    expect(u.active).toBe(true);
    expect(u.type).toBe('ufo');
    expect(u.score).toBe(UFO_SCORE);
  });
});

describe('hit-count system', () => {
  test('UFO_HP is 2', () => {
    expect(UFO_HP).toBe(2);
  });

  test('survives first hit, dies on second', () => {
    const u = createUfo(500, 40);
    u.health -= 1;
    expect(u.health).toBe(1);
    expect(u.active).toBe(true);
    u.health -= 1;
    expect(u.health).toBe(0);
  });
});

describe('updateUfo — movement', () => {
  test('moves left over time (worldX decreases)', () => {
    const state = makeState();
    const u = createUfo(500, 40);
    const x0 = u.worldX;
    updateUfo(u, state, 0.5);
    expect(u.worldX).toBeLessThan(x0);
    expect(u.worldX).toBeCloseTo(x0 - UFO_SPEED * 0.5, 3);
  });

  test('deactivates when scrolled off left edge', () => {
    const state = makeState();
    const u = createUfo(10, 40);
    updateUfo(u, state, 100);
    expect(u.active).toBe(false);
  });

  test('y position does not change', () => {
    const state = makeState();
    const u = createUfo(500, 40);
    updateUfo(u, state, 0.5);
    expect(u.y).toBe(40);
  });
});

describe('renderUfo', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const u = createUfo(100, 40);
    renderUfo(ctx, u, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const u = createUfo(100, 40);
    renderUfo(ctx, u, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
