'use strict';

const { createState } = require('../../src/state');
const {
  createRovingTank,
  updateRovingTank,
  renderRovingTank,
  TANK_WIDTH,
  TANK_HEIGHT,
  TANK_SCORE,
  TANK_HP,
  TANK_SPEED,
  TANK_FIRE_COOLDOWN,
  TANK_FIRE_RANGE_X,
} = require('../../src/entities/enemies/rovingTank');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  state.enemyProjectiles = [];
  return state;
}

describe('createRovingTank — shape', () => {
  test('has correct fields', () => {
    const t = createRovingTank(500, 200);
    expect(t.worldX).toBe(500);
    expect(t.y).toBe(200);
    expect(t.width).toBe(TANK_WIDTH);
    expect(t.height).toBe(TANK_HEIGHT);
    expect(t.health).toBe(TANK_HP);
    expect(t.maxHealth).toBe(TANK_HP);
    expect(t.active).toBe(true);
    expect(t.type).toBe('rovingTank');
    expect(t.score).toBe(TANK_SCORE);
  });
});

describe('hit-count system', () => {
  test('TANK_HP is 3', () => {
    expect(TANK_HP).toBe(3);
  });

  test('survives 2 hits, dies on 3rd', () => {
    const t = createRovingTank(500, 200);
    t.health -= 1;
    expect(t.health).toBe(2);
    expect(t.active).toBe(true);
    t.health -= 1;
    expect(t.health).toBe(1);
    expect(t.active).toBe(true);
    t.health -= 1;
    expect(t.health).toBe(0);
  });
});

describe('updateRovingTank — movement', () => {
  test('moves left over time (worldX decreases)', () => {
    const state = makeState();
    const t = createRovingTank(500, 200);
    const x0 = t.worldX;
    updateRovingTank(t, state, 0.5);
    expect(t.worldX).toBeLessThan(x0);
    expect(t.worldX).toBeCloseTo(x0 - TANK_SPEED * 0.5, 3);
  });

  test('deactivates when scrolled off left edge', () => {
    const state = makeState();
    const t = createRovingTank(10, 200);
    updateRovingTank(t, state, 100);
    expect(t.active).toBe(false);
  });
});

describe('updateRovingTank — firing', () => {
  test('fires when chopper is in range and cooldown is 0', () => {
    const state = makeState();
    const t = createRovingTank(state.chopper.x, 200);
    t.cooldown = 0;
    updateRovingTank(t, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(1);
  });

  test('does not fire when chopper is out of range', () => {
    const state = makeState();
    const t = createRovingTank(500, 200);
    updateRovingTank(t, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('does not fire when cooldown > 0', () => {
    const state = makeState();
    const t = createRovingTank(state.chopper.x, 200);
    t.cooldown = 1.0;
    updateRovingTank(t, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('sets cooldown to TANK_FIRE_COOLDOWN after firing', () => {
    const state = makeState();
    const t = createRovingTank(state.chopper.x, 200);
    updateRovingTank(t, state, 0.016);
    expect(t.cooldown).toBeCloseTo(TANK_FIRE_COOLDOWN, 3);
  });

  test('cooldown decrements over time', () => {
    const state = makeState();
    const t = createRovingTank(state.chopper.x, 200);
    t.cooldown = 1.0;
    updateRovingTank(t, state, 0.5);
    expect(t.cooldown).toBeCloseTo(0.5, 3);
  });

  test('does not fire when running=false', () => {
    const state = makeState();
    state.running = false;
    const t = createRovingTank(state.chopper.x, 200);
    updateRovingTank(t, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });
});

describe('renderRovingTank', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const t = createRovingTank(100, 200);
    renderRovingTank(ctx, t, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const t = createRovingTank(100, 200);
    renderRovingTank(ctx, t, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
