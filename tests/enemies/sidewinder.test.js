'use strict';

const { createState } = require('../../src/state');
const {
  createSidewinder,
  updateSidewinder,
  renderSidewinder,
  SIDEWINDER_WIDTH,
  SIDEWINDER_HEIGHT,
  SIDEWINDER_SCORE,
  SIDEWINDER_SPEED,
  SIDEWINDER_APEX,
} = require('../../src/entities/enemies/sidewinder');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

describe('createSidewinder — shape', () => {
  test('has correct fields', () => {
    const s = createSidewinder(500, 50, 200, 100);
    expect(s.worldX).toBe(500);
    expect(s.y).toBe(50);
    expect(s.width).toBe(SIDEWINDER_WIDTH);
    expect(s.height).toBe(SIDEWINDER_HEIGHT);
    expect(s.health).toBe(1);
    expect(s.maxHealth).toBe(1);
    expect(s.active).toBe(true);
    expect(s.type).toBe('sidewinder');
    expect(s.score).toBe(SIDEWINDER_SCORE);
  });

  test('stores target position', () => {
    const s = createSidewinder(500, 50, 200, 100);
    expect(s.targetWorldX).toBe(200);
    expect(s.targetY).toBe(100);
  });

  test('starts at age 0', () => {
    const s = createSidewinder(500, 50, 200, 100);
    expect(s.age).toBe(0);
  });
});

describe('hit-count system', () => {
  test('1 HP — destroyed after 1 hit', () => {
    const s = createSidewinder(500, 50, 200, 100);
    s.health -= 1;
    expect(s.health).toBe(0);
  });
});

describe('updateSidewinder — movement', () => {
  test('age advances with dt', () => {
    const state = makeState();
    const s = createSidewinder(500, 50, 400, 50);
    const age0 = s.age;
    updateSidewinder(s, state, 0.1);
    expect(s.age).toBeGreaterThan(age0);
  });

  test('worldX moves toward target over time', () => {
    const state = makeState();
    const s = createSidewinder(500, 50, 200, 50);
    const x0 = s.worldX;
    updateSidewinder(s, state, 0.2);
    expect(s.worldX).toBeLessThan(x0);
  });

  test('deactivates when t >= 1 (reaches target time)', () => {
    const state = makeState();
    const s = createSidewinder(500, 50, 200, 50);
    s.age = s.totalTime + 1;
    updateSidewinder(s, state, 0.016);
    expect(s.active).toBe(false);
  });

  test('y follows parabolic arc — rises then falls', () => {
    const state = makeState();
    const s = createSidewinder(500, 100, 200, 100);
    updateSidewinder(s, state, s.totalTime * 0.5);
    expect(s.y).toBeLessThan(100);
  });

  test('deactivates when scrolled off left edge', () => {
    const state = makeState();
    state.world.worldX = 10000;
    const s = createSidewinder(100, 50, 50, 50);
    updateSidewinder(s, state, 0.016);
    expect(s.active).toBe(false);
  });
});

describe('renderSidewinder', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const s = createSidewinder(100, 50, 200, 100);
    renderSidewinder(ctx, s, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const s = createSidewinder(100, 50, 200, 100);
    renderSidewinder(ctx, s, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
