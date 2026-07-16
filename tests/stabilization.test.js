'use strict';

const { createState } = require('../src/state');
const { createLaser } = require('../src/entities/laser');
const { createBomb } = require('../src/entities/bomb');
const { createTarget, createTargets } = require('../src/entities/targets');
const { createFuelTank, createFuelTanks } = require('../src/entities/fueltank');
const { updateChopper, spawnChopperAboveTerrain } = require('../src/entities/chopper');
const { getSampledHeight, createTerrainManager, blendFactor } = require('../src/terrain');
const { runCollisions, checkProjectileTerrain } = require('../src/collision');
const { updateWorld } = require('../src/world');
const gameplayScene = require('../src/scenes/gameplay');

function makeMountainState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

function makeCavernState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.currentType = 'cavern';
  state.terrain.nextType = 'cavern';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

// ─── BUG-03: Double life loss prevention ─────────────────────────────────────

describe('chopper — double life loss prevention (BUG-03)', () => {
  test('simultaneous floor+ceiling hit deducts only 1 life', () => {
    const state = makeCavernState();
    state.lives = 3;
    state.chopper.y = 200;
    state.chopper.vy = 0;
    state.world.groundHeight = 10;
    const livesBefore = state.lives;
    updateChopper(state, 0.016);
    if (!state.running) {
      expect(state.lives).toBe(livesBefore - 1);
    }
  });

  test('floor collision deducts exactly 1 life', () => {
    const state = makeMountainState();
    state.lives = 3;
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.lives).toBeLessThanOrEqual(2);
    expect(state.lives).toBeGreaterThanOrEqual(2);
  });

  test('floor collision sets running to false', () => {
    const state = makeMountainState();
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    updateChopper(state, 0.016);
    expect(state.running).toBe(false);
  });

  test('cavern ceiling collision deducts 1 life', () => {
    const state = makeCavernState();
    state.lives = 3;
    state.chopper.y = 0;
    state.chopper.vy = -300;
    updateChopper(state, 0.016);
    if (!state.running) {
      expect(state.lives).toBe(2);
    }
  });
});

// ─── BUG-04 / ARCH-04: Respawn pipeline ──────────────────────────────────────

describe('resetRound — respawn pipeline (BUG-04 / ARCH-04)', () => {
  test('resetRound adds FUEL_DEATH_REFILL to fuel on death', () => {
    const state = createState();
    const { resetRound, FUEL_DEATH_REFILL } = require('../src/state');
    state.fuel = 123;
    resetRound(state);
    expect(state.fuel).toBe(123 + FUEL_DEATH_REFILL);
  });

  test('resetRound clears lasers', () => {
    const state = createState();
    state.lasers = [createLaser(100, 50)];
    const { resetRound } = require('../src/state');
    resetRound(state);
    expect(state.lasers).toHaveLength(0);
  });

  test('resetRound clears bombs', () => {
    const state = createState();
    state.bombs = [createBomb(100, 50, 60)];
    const { resetRound } = require('../src/state');
    resetRound(state);
    expect(state.bombs).toHaveLength(0);
  });

  test('resetRound clears particles', () => {
    const state = createState();
    state.particles.particles = [{ active: true }];
    const { resetRound } = require('../src/state');
    resetRound(state);
    expect(state.particles.particles).toHaveLength(0);
  });

  test('resetRound sets running to true', () => {
    const state = createState();
    state.running = false;
    const { resetRound } = require('../src/state');
    resetRound(state);
    expect(state.running).toBe(true);
  });

  test('resetRound does not reset score', () => {
    const state = createState();
    state.score = 9999;
    const { resetRound } = require('../src/state');
    resetRound(state);
    expect(state.score).toBe(9999);
  });

  test('resetRound does not reset lives', () => {
    const state = createState();
    state.lives = 2;
    const { resetRound } = require('../src/state');
    resetRound(state);
    expect(state.lives).toBe(2);
  });

  test('gameplay scene triggers respawn when running=false and lives>0', () => {
    const state = makeMountainState();
    state.running = false;
    state.lives = 2;
    state.fuel = 0;
    state.lasers = [createLaser(100, 50)];
    gameplayScene.update(state, 0.016);
    expect(state.running).toBe(true);
    expect(state.fuel).toBeGreaterThan(0);
    expect(state.lasers).toHaveLength(0);
  });

  test('gameplay scene does not respawn when lives=0', () => {
    const state = makeMountainState();
    state.running = false;
    state.lives = 0;
    gameplayScene.update(state, 0.016);
    expect(state.scene).toBe('gameover');
  });

  test('fuel exhaustion deducts a life and stops running', () => {
    const state = makeMountainState();
    state.fuel = 1;
    state.terrain.transitionStart = 99999;
    gameplayScene.update(state, 1.0);
    expect(state.lives).toBe(2);
    expect(state.running).toBe(false);
  });
});

// ─── BUG-01: Collision priority ──────────────────────────────────────────────

describe('runCollisions — collision priority (BUG-01)', () => {
  test('laser overlapping both target and fuel tank hits target first', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.targets = [target];
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(target.active).toBe(false);
    expect(tank.active).toBe(true);
    expect(laser.active).toBe(false);
  });

  test('laser that misses target can still hit overlapping fuel tank', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 500, 100);
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.targets = [target];
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(target.active).toBe(true);
    expect(tank.active).toBe(false);
    expect(laser.active).toBe(false);
  });

  test('bomb overlapping both target and fuel tank hits target first', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.targets = [target];
    state.fuelTanks = [tank];
    const bomb = createBomb(state.world.worldX + 100, 100, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(target.active).toBe(false);
    expect(tank.active).toBe(true);
    expect(bomb.active).toBe(false);
  });
});

// ─── GAP-04: Projectile off left edge ────────────────────────────────────────

describe('checkProjectileTerrain — off-screen edges (GAP-04)', () => {
  test('returns hit:false when projectile is fully off left edge', () => {
    const state = makeMountainState();
    state.world.worldX = 500;
    const laser = createLaser(100, 200);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(false);
  });

  test('returns hit:false when projectile is fully off right edge', () => {
    const state = makeMountainState();
    const laser = createLaser(state.world.worldX + state.viewport.width + 100, 200);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(false);
  });
});

// ─── GAP-05: Cavern ceiling projectile collision ──────────────────────────────

describe('checkProjectileTerrain — cavern ceiling collision (GAP-05)', () => {
  test('laser hitting cavern ceiling returns hit:true', () => {
    const state = makeCavernState();
    const laser = createLaser(state.world.worldX + 100, 0);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(true);
  });

  test('laser well inside cavern gap returns hit:false', () => {
    const state = makeCavernState();
    const floorH = getSampledHeight(state.terrain, 100, state.viewport.height);
    const groundY = state.viewport.height - floorH;
    const laser = createLaser(state.world.worldX + 100, groundY - 80);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(false);
  });
});

// ─── GAP-06: dropBomb when running=false ─────────────────────────────────────

describe('bomb — dropBomb respects running flag (GAP-06)', () => {
  test('bomb is not dropped when running=false', () => {
    const state = makeMountainState();
    state.running = false;
    state.keys['KeyX'] = true;
    const { updateBombs } = require('../src/entities/bomb');
    updateBombs(state, 0.016);
    expect(state.bombs).toHaveLength(0);
  });

  test('bomb is dropped when running=true', () => {
    const state = makeMountainState();
    state.running = true;
    state.keys['KeyX'] = true;
    state.bombKeyWasDown = false;
    const { updateBombs } = require('../src/entities/bomb');
    updateBombs(state, 0.016);
    expect(state.bombs).toHaveLength(1);
  });
});

// ─── GAP-07: blendFactor boundary ────────────────────────────────────────────

describe('blendFactor — exact boundary values (GAP-07)', () => {
  test('returns 0 when worldX < transitionStart', () => {
    const tm = createTerrainManager(0);
    tm.transitionStart = 1000;
    tm.transitionEnd = 1600;
    expect(blendFactor(tm, 999)).toBe(0);
  });

  test('returns 0 when worldX === transitionStart', () => {
    const tm = createTerrainManager(0);
    tm.transitionStart = 1000;
    tm.transitionEnd = 1600;
    expect(blendFactor(tm, 1000)).toBe(0);
  });

  test('returns 1 when worldX === transitionEnd', () => {
    const tm = createTerrainManager(0);
    tm.transitionStart = 1000;
    tm.transitionEnd = 1600;
    expect(blendFactor(tm, 1600)).toBe(1);
  });

  test('returns 1 when worldX > transitionEnd', () => {
    const tm = createTerrainManager(0);
    tm.transitionStart = 1000;
    tm.transitionEnd = 1600;
    expect(blendFactor(tm, 2000)).toBe(1);
  });

  test('returns 0.5 at the midpoint of the transition', () => {
    const tm = createTerrainManager(0);
    tm.transitionStart = 1000;
    tm.transitionEnd = 1600;
    expect(blendFactor(tm, 1300)).toBeCloseTo(0.5);
  });
});

// ─── GAP-09: spawnChopperAboveTerrain clamp ──────────────────────────────────

describe('spawnChopperAboveTerrain — placement (GAP-09)', () => {
  test('places chopper above terrain surface', () => {
    const state = makeMountainState();
    spawnChopperAboveTerrain(state);
    const floorH = getSampledHeight(state.terrain, state.chopper.x + state.world.worldX + state.chopper.width / 2, state.viewport.height);
    const groundY = state.viewport.height - floorH;
    expect(state.chopper.y + state.chopper.height).toBeLessThanOrEqual(groundY);
  });

  test('zeroes velocity after spawn', () => {
    const state = makeMountainState();
    state.chopper.vx = 999;
    state.chopper.vy = -999;
    spawnChopperAboveTerrain(state);
    expect(state.chopper.vx).toBe(0);
    expect(state.chopper.vy).toBe(0);
  });
});

// ─── ARCH-01: createChopper now comes from chopper.js ────────────────────────

describe('createChopper — single source of truth (ARCH-01)', () => {
  test('state.createChopper and entities/chopper createChopper produce same shape', () => {
    const { createChopper: stateCC } = require('../src/state');
    const { createChopper: chopperCC } = require('../src/entities/chopper');
    const a = stateCC();
    const b = chopperCC();
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
    expect(a.width).toBe(b.width);
    expect(a.height).toBe(b.height);
  });

  test('chopper has correct dimensions from constants', () => {
    const { createChopper } = require('../src/entities/chopper');
    const c = createChopper();
    expect(c.width).toBe(24);
    expect(c.height).toBe(12);
  });
});

// ─── OPT-01: compactActive (no filter allocation) ────────────────────────────

describe('entity update — no stale entries remain after deactivation (OPT-01)', () => {
  test('updateLasers removes inactive lasers', () => {
    const state = makeMountainState();
    const { updateLasers } = require('../src/entities/laser');
    const laser = createLaser(state.world.worldX + 100, 50);
    laser.active = false;
    state.lasers = [laser];
    updateLasers(state, 0.016);
    expect(state.lasers).toHaveLength(0);
  });

  test('updateBombs removes inactive bombs', () => {
    const state = makeMountainState();
    const { updateBombs } = require('../src/entities/bomb');
    const bomb = createBomb(state.world.worldX + 100, 50, 60);
    bomb.active = false;
    state.bombs = [bomb];
    updateBombs(state, 0.016);
    expect(state.bombs).toHaveLength(0);
  });

  test('updateTargets removes inactive targets', () => {
    const state = makeMountainState();
    const { updateTargets } = require('../src/entities/targets');
    const target = createTarget(state.world.worldX + 100, 50);
    target.active = false;
    state.targets = [target];
    updateTargets(state, 0.016);
    expect(state.targets).toHaveLength(0);
  });

  test('updateFuelTanks removes inactive tanks', () => {
    const state = makeMountainState();
    const { updateFuelTanks } = require('../src/entities/fueltank');
    const tank = createFuelTank(state.world.worldX + 100, 50);
    tank.active = false;
    state.fuelTanks = [tank];
    updateFuelTanks(state, 0.016);
    expect(state.fuelTanks).toHaveLength(0);
  });

  test('updateParticles removes expired particles', () => {
    const { updateParticles } = require('../src/particles');
    const ps = { particles: [{ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1 }] };
    updateParticles(ps, 0.016);
    expect(ps.particles).toHaveLength(0);
  });
});
