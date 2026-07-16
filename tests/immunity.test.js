'use strict';

const { createState, resetRound, INITIAL_FUEL } = require('../src/state');
const {
  createChopper, updateChopper, renderChopper, spawnChopperAboveTerrain,
  IMMUNE_DURATION, AREA_TRANSITION_IMMUNE, BLINK_RATE, CHOPPER_WIDTH, CHOPPER_HEIGHT,
} = require('../src/entities/chopper');
const { checkEnemyContactChopper, runCollisions } = require('../src/collision');
const { createEnemyProjectile, updateEnemyProjectiles } = require('../src/entities/enemyProjectile');
const { updateAreaManager } = require('../src/areaManager');
const { PARTICLE_CONFIGS } = require('../src/particles');
const gameplayScene = require('../src/scenes/gameplay');

// ─── helpers ─────────────────────────────────────────────────────────────────

function makeMountainState() {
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

function makeCtx() {
  const calls = [];
  return {
    calls,
    fillStyle: '',
    font: '',
    textAlign: '',
    canvas: { width: 800, height: 300 },
    fillRect(x, y, w, h) { calls.push({ fn: 'fillRect', x, y, w, h }); },
    fillText(text, x, y) { calls.push({ fn: 'fillText', text, x, y }); },
    clearRect() {},
    globalAlpha: 1,
  };
}

// ─── constants ───────────────────────────────────────────────────────────────

describe('immunity constants', () => {
  test('IMMUNE_DURATION is 2.0 seconds', () => {
    expect(IMMUNE_DURATION).toBe(2.0);
  });

  test('AREA_TRANSITION_IMMUNE is 0.5 seconds', () => {
    expect(AREA_TRANSITION_IMMUNE).toBe(0.5);
  });

  test('BLINK_RATE is 0.1 seconds', () => {
    expect(BLINK_RATE).toBe(0.1);
  });
});

// ─── createChopper includes immuneTimer ──────────────────────────────────────

describe('createChopper — immuneTimer', () => {
  test('immuneTimer defaults to 0', () => {
    const c = createChopper();
    expect(c.immuneTimer).toBe(0);
  });

  test('immuneTimer can be overridden', () => {
    const c = createChopper({ immuneTimer: 1.5 });
    expect(c.immuneTimer).toBe(1.5);
  });
});

// ─── immuneTimer countdown ───────────────────────────────────────────────────

describe('updateChopper — immuneTimer countdown', () => {
  test('immuneTimer decreases each tick', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 1.0;
    updateChopper(state, 0.1);
    expect(state.chopper.immuneTimer).toBeCloseTo(0.9);
  });

  test('immuneTimer clamps to 0, never goes negative', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0.05;
    updateChopper(state, 0.2);
    expect(state.chopper.immuneTimer).toBe(0);
  });

  test('immuneTimer stays at 0 when already 0', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0;
    updateChopper(state, 0.1);
    expect(state.chopper.immuneTimer).toBe(0);
  });
});

// ─── terrain death + immunity ─────────────────────────────────────────────────

describe('updateChopper — terrain death guarded by immunity', () => {
  test('floor collision kills chopper when immuneTimer is 0', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0;
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.lives).toBe(2);
    expect(state.running).toBe(false);
  });

  test('floor collision does NOT kill chopper when immuneTimer > 0', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 1.0;
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.lives).toBe(3);
    expect(state.running).toBe(true);
  });

  test('floor collision during immunity does NOT set chopperDied', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 1.0;
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.chopperDied).toBeNull();
  });

  test('floor collision without immunity sets chopperDied', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0;
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.chopperDied).not.toBeNull();
    expect(typeof state.chopperDied.x).toBe('number');
    expect(typeof state.chopperDied.y).toBe('number');
  });

  test('position is still clamped to bottom even during immunity', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 1.0;
    state.chopper.y = state.viewport.height + 100;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.chopper.y).toBeLessThan(state.viewport.height);
  });
});

// ─── spawnChopperAboveTerrain sets immuneTimer ────────────────────────────────

describe('spawnChopperAboveTerrain — sets immunity', () => {
  test('sets immuneTimer to IMMUNE_DURATION', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0;
    spawnChopperAboveTerrain(state);
    expect(state.chopper.immuneTimer).toBe(IMMUNE_DURATION);
  });

  test('overwrites any existing immuneTimer value', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0.1;
    spawnChopperAboveTerrain(state);
    expect(state.chopper.immuneTimer).toBe(IMMUNE_DURATION);
  });
});

// ─── renderChopper blinking ───────────────────────────────────────────────────

describe('renderChopper — blinking during immunity', () => {
  test('renders normally when immuneTimer is 0', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = 0;
    const ctx = makeCtx();
    renderChopper(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect');
    expect(rects.length).toBeGreaterThan(0);
  });

  test('renders when blink phase is "on" (even step)', () => {
    const state = makeMountainState();
    const steps = Math.floor(IMMUNE_DURATION / BLINK_RATE);
    state.chopper.immuneTimer = steps % 2 === 0
      ? BLINK_RATE * 2
      : BLINK_RATE * 3;
    const ctx = makeCtx();
    renderChopper(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect');
    expect(rects.length).toBeGreaterThan(0);
  });

  test('skips rendering when blink phase is "off" (odd step)', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = BLINK_RATE * 1.5;
    const ctx = makeCtx();
    renderChopper(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect');
    expect(rects.length).toBe(0);
  });

  test('renders at exact IMMUNE_DURATION (fresh spawn = on)', () => {
    const state = makeMountainState();
    state.chopper.immuneTimer = IMMUNE_DURATION;
    const ctx = makeCtx();
    renderChopper(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect');
    expect(rects.length).toBeGreaterThan(0);
  });
});

// ─── checkEnemyContactChopper — immunity guard ───────────────────────────────

describe('checkEnemyContactChopper — immunity guard', () => {
  function makeContactState(immuneTimer) {
    const state = makeMountainState();
    state.chopper.x = 100;
    state.chopper.y = 100;
    state.chopper.immuneTimer = immuneTimer;
    state.enemies = [{
      type: 'fallingMine',
      worldX: 100,
      y: 100,
      width: 10,
      height: 10,
      active: true,
      health: 1,
      score: 0,
    }];
    return state;
  }

  test('contact enemy kills chopper when immuneTimer is 0', () => {
    const state = makeContactState(0);
    checkEnemyContactChopper(state);
    expect(state.lives).toBe(2);
    expect(state.running).toBe(false);
  });

  test('contact enemy does NOT kill chopper when immuneTimer > 0', () => {
    const state = makeContactState(1.0);
    checkEnemyContactChopper(state);
    expect(state.lives).toBe(3);
    expect(state.running).toBe(true);
  });

  test('contact during immunity does NOT set chopperDied', () => {
    const state = makeContactState(1.0);
    checkEnemyContactChopper(state);
    expect(state.chopperDied).toBeNull();
  });

  test('contact without immunity sets chopperDied', () => {
    const state = makeContactState(0);
    checkEnemyContactChopper(state);
    expect(state.chopperDied).not.toBeNull();
  });
});

// ─── enemy projectile — immunity guard ───────────────────────────────────────

describe('updateEnemyProjectiles — immunity guard', () => {
  function makeProjectileState(immuneTimer) {
    const state = makeMountainState();
    state.chopper.x = 100;
    state.chopper.y = 100;
    state.chopper.immuneTimer = immuneTimer;
    state.enemyProjectiles = [createEnemyProjectile(
      state.world.worldX + 100,
      100,
      0,
      0
    )];
    return state;
  }

  test('projectile kills chopper when immuneTimer is 0', () => {
    const state = makeProjectileState(0);
    updateEnemyProjectiles(state, 0.016);
    expect(state.lives).toBe(2);
    expect(state.running).toBe(false);
  });

  test('projectile does NOT kill chopper when immuneTimer > 0', () => {
    const state = makeProjectileState(1.0);
    updateEnemyProjectiles(state, 0.016);
    expect(state.lives).toBe(3);
    expect(state.running).toBe(true);
  });

  test('projectile hit during immunity does NOT set chopperDied', () => {
    const state = makeProjectileState(1.0);
    updateEnemyProjectiles(state, 0.016);
    expect(state.chopperDied).toBeNull();
  });

  test('projectile hit without immunity sets chopperDied', () => {
    const state = makeProjectileState(0);
    updateEnemyProjectiles(state, 0.016);
    expect(state.chopperDied).not.toBeNull();
  });
});

// ─── crash explosion — 'crash' particle config ───────────────────────────────

describe("'crash' particle config", () => {
  test("PARTICLE_CONFIGS has 'crash' entry", () => {
    expect(PARTICLE_CONFIGS.crash).toBeDefined();
  });

  test("'crash' has more particles than 'bomb'", () => {
    expect(PARTICLE_CONFIGS.crash.count).toBeGreaterThan(PARTICLE_CONFIGS.bomb.count);
  });

  test("'crash' life is at least 0.5s", () => {
    expect(PARTICLE_CONFIGS.crash.life).toBeGreaterThanOrEqual(0.5);
  });

  test("'crash' size is larger than laser", () => {
    expect(PARTICLE_CONFIGS.crash.size).toBeGreaterThan(PARTICLE_CONFIGS.laser.size);
  });
});

// ─── chopperDied → explosion dispatch in gameplay ────────────────────────────

describe('gameplay — chopperDied explosion dispatch', () => {
  test('chopperDied is cleared after one gameplay update tick', () => {
    const state = makeMountainState();
    state.chopperDied = { x: 100, y: 100 };
    state.fuel = INITIAL_FUEL;
    gameplayScene.update(state, 0.016);
    expect(state.chopperDied).toBeNull();
  });

  test('crash particles spawned when chopperDied is set', () => {
    const state = makeMountainState();
    state.chopperDied = { x: 100, y: 100 };
    state.fuel = INITIAL_FUEL;
    gameplayScene.update(state, 0.016);
    expect(state.particles.particles.length).toBeGreaterThan(0);
  });

  test('crash particles count matches PARTICLE_CONFIGS.crash.count', () => {
    const state = makeMountainState();
    state.chopperDied = { x: 100, y: 100 };
    state.fuel = INITIAL_FUEL;
    gameplayScene.update(state, 0.016);
    expect(state.particles.particles.length).toBe(PARTICLE_CONFIGS.crash.count);
  });

  test('chopperDied starts as null in fresh state', () => {
    const state = makeMountainState();
    expect(state.chopperDied).toBeNull();
  });

  test('chopperDied is cleared by resetRound', () => {
    const state = makeMountainState();
    state.chopperDied = { x: 50, y: 50 };
    resetRound(state);
    expect(state.chopperDied).toBeNull();
  });
});

// ─── area transition immunity ─────────────────────────────────────────────────

describe('areaManager — area transition sets immunity', () => {
  function makeStateAtAreaBoundary() {
    const state = createState();
    state.viewport = { width: 800, height: 300 };
    state.terrain.currentType = 'mountain';
    state.terrain.nextType = 'mountain';
    state.terrain.transitionStart = 99999;
    state.running = true;
    state.chopper.immuneTimer = 0;

    updateAreaManager(state.area, state, 0.016);
    return state;
  }

  test('immuneTimer is 0 before any area change', () => {
    const state = makeStateAtAreaBoundary();
    expect(state.chopper.immuneTimer).toBe(0);
  });

  test('area change sets immuneTimer to at least AREA_TRANSITION_IMMUNE', () => {
    const state = makeStateAtAreaBoundary();
    const { getAreaStartX } = require('../src/areas');
    state.world.worldX = getAreaStartX(1) + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.chopper.immuneTimer).toBeGreaterThanOrEqual(AREA_TRANSITION_IMMUNE);
  });

  test('area change does not shrink an existing larger immuneTimer', () => {
    const state = makeStateAtAreaBoundary();
    const { getAreaStartX } = require('../src/areas');
    state.chopper.immuneTimer = IMMUNE_DURATION;
    state.world.worldX = getAreaStartX(1) + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.chopper.immuneTimer).toBeGreaterThanOrEqual(IMMUNE_DURATION - 0.016);
  });
});

// ─── fuel drain — no transition pause ────────────────────────────────────────

describe('fuel drain — always active (no blend-zone pause)', () => {
  test('fuel drains even at worldX=0 (start of session)', () => {
    const state = makeMountainState();
    state.fuel = INITIAL_FUEL;
    state.world.worldX = 0;
    gameplayScene.update(state, 1.0);
    expect(state.fuel).toBeLessThan(INITIAL_FUEL);
  });

  test('fuel drains at same rate regardless of terrain transition state', () => {
    const stateA = makeMountainState();
    stateA.fuel = INITIAL_FUEL;
    stateA.terrain.transitionStart = 0;
    stateA.terrain.transitionEnd = 600;
    stateA.world.worldX = 300;

    const stateB = makeMountainState();
    stateB.fuel = INITIAL_FUEL;
    stateB.terrain.transitionStart = 99999;
    stateB.world.worldX = 300;

    gameplayScene.update(stateA, 1.0);
    gameplayScene.update(stateB, 1.0);

    expect(stateA.fuel).toBeCloseTo(stateB.fuel, 0);
  });
});
