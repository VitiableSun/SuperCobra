'use strict';

const { createState } = require('../../src/state');
const {
  createGunBattery,
  updateGunBattery,
  renderGunBattery,
  GUN_WIDTH,
  GUN_HEIGHT,
  GUN_HP,
  GUN_FIRE_COOLDOWN,
  GUN_FIRE_RANGE_X,
  pickMysteryScore,
  MYSTERY_SCORES,
} = require('../../src/entities/enemies/gunBattery');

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

describe('createGunBattery — shape', () => {
  test('has correct fields', () => {
    const g = createGunBattery(500, 200);
    expect(g.worldX).toBe(500);
    expect(g.y).toBe(200);
    expect(g.width).toBe(GUN_WIDTH);
    expect(g.height).toBe(GUN_HEIGHT);
    expect(g.health).toBe(GUN_HP);
    expect(g.maxHealth).toBe(GUN_HP);
    expect(g.active).toBe(true);
    expect(g.type).toBe('gunBattery');
    expect(g.score).toBeNull();
  });
});

describe('hit-count system', () => {
  test('GUN_HP is 4', () => {
    expect(GUN_HP).toBe(4);
  });

  test('survives 3 hits, dies on 4th', () => {
    const g = createGunBattery(500, 200);
    g.health -= 1;
    expect(g.health).toBe(3);
    expect(g.active).toBe(true);
    g.health -= 1;
    expect(g.health).toBe(2);
    expect(g.active).toBe(true);
    g.health -= 1;
    expect(g.health).toBe(1);
    expect(g.active).toBe(true);
    g.health -= 1;
    expect(g.health).toBe(0);
  });
});

describe('Mystery Scoring', () => {
  test('pickMysteryScore returns a value from MYSTERY_SCORES', () => {
    const score = pickMysteryScore();
    expect(MYSTERY_SCORES).toContain(score);
  });

  test('pickMysteryScore is random', () => {
    const results = [];
    for (let i = 0; i < 100; i++) {
      results.push(pickMysteryScore());
    }
    const unique = new Set(results);
    expect(unique.size).toBeGreaterThan(1);
  });
});

describe('updateGunBattery — firing', () => {
  test('fires when chopper is in range and cooldown is 0', () => {
    const state = makeState();
    const g = createGunBattery(state.chopper.x, 200);
    g.cooldown = 0;
    updateGunBattery(g, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(1);
  });

  test('does not fire when chopper is out of range', () => {
    const state = makeState();
    const g = createGunBattery(500, 200);
    updateGunBattery(g, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('does not fire when cooldown > 0', () => {
    const state = makeState();
    const g = createGunBattery(state.chopper.x, 200);
    g.cooldown = 1.0;
    updateGunBattery(g, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('sets cooldown to GUN_FIRE_COOLDOWN after firing', () => {
    const state = makeState();
    const g = createGunBattery(state.chopper.x, 200);
    updateGunBattery(g, state, 0.016);
    expect(g.cooldown).toBeCloseTo(GUN_FIRE_COOLDOWN, 3);
  });

  test('cooldown decrements over time', () => {
    const state = makeState();
    const g = createGunBattery(state.chopper.x, 200);
    g.cooldown = 1.0;
    updateGunBattery(g, state, 0.5);
    expect(g.cooldown).toBeCloseTo(0.5, 3);
  });

  test('does not fire when running=false', () => {
    const state = makeState();
    state.running = false;
    const g = createGunBattery(state.chopper.x, 200);
    updateGunBattery(g, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });
});

describe('renderGunBattery', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const g = createGunBattery(100, 200);
    renderGunBattery(ctx, g, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const g = createGunBattery(100, 200);
    renderGunBattery(ctx, g, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
