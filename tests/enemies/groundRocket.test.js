'use strict';

const { createState } = require('../../src/state');
const {
  createGroundRocket,
  updateGroundRocket,
  renderGroundRocket,
  GROUND_ROCKET_WIDTH,
  GROUND_ROCKET_HEIGHT,
  GROUND_ROCKET_SCORE_SLOW,
  GROUND_ROCKET_SCORE_FAST,
  GROUND_ROCKET_PROJ_SPEED,
  SLOW_RELOAD,
  FAST_RELOAD,
  FIRE_RANGE_X,
} = require('../../src/entities/enemies/groundRocket');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.chopper.x = 100;
  state.chopper.y = 100;
  state.running = true;
  return state;
}

describe('createGroundRocket — shape', () => {
  test('slow variant has correct fields', () => {
    const r = createGroundRocket(1000, 200, 'slow');
    expect(r.worldX).toBe(1000);
    expect(r.y).toBe(200);
    expect(r.width).toBe(GROUND_ROCKET_WIDTH);
    expect(r.height).toBe(GROUND_ROCKET_HEIGHT);
    expect(r.health).toBe(1);
    expect(r.maxHealth).toBe(1);
    expect(r.active).toBe(true);
    expect(r.type).toBe('groundRocket');
    expect(r.variant).toBe('slow');
    expect(r.score).toBe(GROUND_ROCKET_SCORE_SLOW);
    expect(r.reload).toBe(SLOW_RELOAD);
  });

  test('fast variant has correct score and reload', () => {
    const r = createGroundRocket(1000, 200, 'fast');
    expect(r.variant).toBe('fast');
    expect(r.score).toBe(GROUND_ROCKET_SCORE_FAST);
    expect(r.reload).toBe(FAST_RELOAD);
  });

  test('defaults to slow when no variant specified', () => {
    const r = createGroundRocket(1000, 200);
    expect(r.variant).toBe('slow');
  });

  test('starts with cooldown 0', () => {
    const r = createGroundRocket(1000, 200, 'slow');
    expect(r.cooldown).toBe(0);
  });
});

describe('hit-count system', () => {
  test('1 HP — destroyed after 1 hit', () => {
    const r = createGroundRocket(1000, 200, 'slow');
    r.health -= 1;
    expect(r.health).toBe(0);
  });

  test('maxHealth is 1', () => {
    expect(createGroundRocket(0, 0, 'slow').maxHealth).toBe(1);
    expect(createGroundRocket(0, 0, 'fast').maxHealth).toBe(1);
  });
});

describe('updateGroundRocket — firing', () => {
  test('fires when chopper is within range and cooldown is 0', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'slow');
    r.cooldown = 0;
    updateGroundRocket(r, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(1);
  });

  test('does not fire when chopper is out of range', () => {
    const state = makeState();
    const r = createGroundRocket(500, 200, 'slow');
    updateGroundRocket(r, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('does not fire when cooldown > 0', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'slow');
    r.cooldown = 1.0;
    updateGroundRocket(r, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('fired projectile travels upward (vy < 0)', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'slow');
    updateGroundRocket(r, state, 0.016);
    expect(state.enemyProjectiles[0].vy).toBe(-GROUND_ROCKET_PROJ_SPEED);
  });

  test('fired projectile has no horizontal velocity', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'slow');
    updateGroundRocket(r, state, 0.016);
    expect(state.enemyProjectiles[0].vx).toBe(0);
  });

  test('sets cooldown to reload value after firing', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'slow');
    updateGroundRocket(r, state, 0.016);
    expect(r.cooldown).toBeCloseTo(SLOW_RELOAD, 3);
  });

  test('slow reload is longer than fast reload', () => {
    expect(SLOW_RELOAD).toBeGreaterThan(FAST_RELOAD);
  });

  test('cooldown decrements over time', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'fast');
    r.cooldown = 1.0;
    updateGroundRocket(r, state, 0.5);
    expect(r.cooldown).toBeCloseTo(0.5, 3);
  });

  test('does not fire when running=false', () => {
    const state = makeState();
    state.running = false;
    const r = createGroundRocket(state.chopper.x, 200, 'fast');
    updateGroundRocket(r, state, 0.016);
    expect(state.enemyProjectiles.length).toBe(0);
  });

  test('fast variant uses FAST_RELOAD cooldown after firing', () => {
    const state = makeState();
    const r = createGroundRocket(state.chopper.x, 200, 'fast');
    updateGroundRocket(r, state, 0.016);
    expect(r.cooldown).toBeCloseTo(FAST_RELOAD, 3);
  });
});

describe('renderGroundRocket', () => {
  test('calls fillRect for on-screen rocket', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const enemy = createGroundRocket(100, 100, 'slow');
    renderGroundRocket(ctx, enemy, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw off-screen rocket', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const enemy = createGroundRocket(100, 100, 'slow');
    renderGroundRocket(ctx, enemy, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
