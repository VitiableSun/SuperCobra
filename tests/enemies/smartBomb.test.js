'use strict';

const { createState } = require('../../src/state');
const {
  createSmartBomb,
  updateSmartBomb,
  renderSmartBomb,
  SMART_BOMB_WIDTH,
  SMART_BOMB_HEIGHT,
  SMART_BOMB_SCORE,
  SMART_BOMB_HP,
  SMART_BOMB_SPEED,
} = require('../../src/entities/enemies/smartBomb');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.running = true;
  return state;
}

describe('createSmartBomb — shape', () => {
  test('has correct fields', () => {
    const sb = createSmartBomb(500, 100);
    expect(sb.worldX).toBe(500);
    expect(sb.y).toBe(100);
    expect(sb.width).toBe(SMART_BOMB_WIDTH);
    expect(sb.height).toBe(SMART_BOMB_HEIGHT);
    expect(sb.health).toBe(SMART_BOMB_HP);
    expect(sb.maxHealth).toBe(SMART_BOMB_HP);
    expect(sb.active).toBe(true);
    expect(sb.type).toBe('smartBomb');
    expect(sb.score).toBe(SMART_BOMB_SCORE);
  });
});

describe('hit-count system', () => {
  test('SMART_BOMB_HP is 1', () => {
    expect(SMART_BOMB_HP).toBe(1);
  });

  test('destroyed after 1 hit', () => {
    const sb = createSmartBomb(500, 100);
    sb.health -= 1;
    expect(sb.health).toBe(0);
  });
});

describe('updateSmartBomb — movement', () => {
  test('moves left over time (worldX decreases)', () => {
    const state = makeState();
    const sb = createSmartBomb(500, 100);
    const x0 = sb.worldX;
    updateSmartBomb(sb, state, 0.5);
    expect(sb.worldX).toBeLessThan(x0);
    expect(sb.worldX).toBeCloseTo(x0 - SMART_BOMB_SPEED * 0.5, 3);
  });

  test('deactivates when scrolled off left edge', () => {
    const state = makeState();
    const sb = createSmartBomb(10, 100);
    updateSmartBomb(sb, state, 100);
    expect(sb.active).toBe(false);
  });

  test('y position does not change', () => {
    const state = makeState();
    const sb = createSmartBomb(500, 100);
    updateSmartBomb(sb, state, 0.5);
    expect(sb.y).toBe(100);
  });
});

describe('renderSmartBomb', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const sb = createSmartBomb(100, 100);
    renderSmartBomb(ctx, sb, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const sb = createSmartBomb(100, 100);
    renderSmartBomb(ctx, sb, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
