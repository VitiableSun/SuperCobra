'use strict';

const { createState } = require('../../src/state');
const {
  createMeteor,
  updateMeteor,
  renderMeteor,
  METEOR_WIDTH,
  METEOR_HEIGHT,
  METEOR_SCORE,
  METEOR_VX,
  METEOR_VY,
} = require('../../src/entities/enemies/meteor');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.running = true;
  return state;
}

describe('createMeteor — shape', () => {
  test('has correct fields', () => {
    const m = createMeteor(500, 100);
    expect(m.worldX).toBe(500);
    expect(m.y).toBe(100);
    expect(m.width).toBe(METEOR_WIDTH);
    expect(m.height).toBe(METEOR_HEIGHT);
    expect(m.health).toBe(1);
    expect(m.maxHealth).toBe(1);
    expect(m.active).toBe(true);
    expect(m.type).toBe('meteor');
    expect(m.score).toBe(METEOR_SCORE);
  });
});

describe('hit-count system', () => {
  test('destroyed after 1 hit', () => {
    const m = createMeteor(500, 100);
    m.health -= 1;
    expect(m.health).toBe(0);
  });
});

describe('updateMeteor — movement', () => {
  test('moves diagonally (worldX decreases, y increases)', () => {
    const state = makeState();
    const m = createMeteor(500, 100);
    const x0 = m.worldX;
    const y0 = m.y;
    updateMeteor(m, state, 0.5);
    expect(m.worldX).toBeLessThan(x0);
    expect(m.worldX).toBeCloseTo(x0 + METEOR_VX * 0.5, 3);
    expect(m.y).toBeGreaterThan(y0);
    expect(m.y).toBeCloseTo(y0 + METEOR_VY * 0.5, 3);
  });

  test('deactivates when scrolled off left edge', () => {
    const state = makeState();
    const m = createMeteor(10, 100);
    updateMeteor(m, state, 100);
    expect(m.active).toBe(false);
  });

  test('deactivates when falling past bottom of screen', () => {
    const state = makeState();
    const m = createMeteor(500, 295);
    updateMeteor(m, state, 1.0);
    expect(m.active).toBe(false);
  });
});

describe('renderMeteor', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const m = createMeteor(100, 100);
    renderMeteor(ctx, m, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const m = createMeteor(100, 100);
    renderMeteor(ctx, m, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
