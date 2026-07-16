'use strict';

const { rectOverlap, checkProjectileTerrain, runCollisions } = require('../src/collision');
const { createState, INITIAL_FUEL } = require('../src/state');
const { createLaser } = require('../src/entities/laser');
const { createBomb } = require('../src/entities/bomb');
const { createTarget, TARGET_SCORE } = require('../src/entities/targets');
const { createFuelTank, FUEL_TANK_REFUEL, FUEL_TANK_SCORE } = require('../src/entities/fueltank');

describe('rectOverlap', () => {
  test('overlapping rects return true', () => {
    expect(rectOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 5, y: 5, width: 10, height: 10 }
    )).toBe(true);
  });

  test('non-overlapping rects return false', () => {
    expect(rectOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 20, y: 0, width: 10, height: 10 }
    )).toBe(false);
  });

  test('adjacent rects (touching edges) do not overlap', () => {
    expect(rectOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 10, y: 0, width: 10, height: 10 }
    )).toBe(false);
  });

  test('one rect fully inside another returns true', () => {
    expect(rectOverlap(
      { x: 0, y: 0, width: 100, height: 100 },
      { x: 10, y: 10, width: 10, height: 10 }
    )).toBe(true);
  });

  test('rects separated vertically do not overlap', () => {
    expect(rectOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 0, y: 20, width: 10, height: 10 }
    )).toBe(false);
  });

  test('partial horizontal overlap + vertical overlap = true', () => {
    expect(rectOverlap(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 5, y: 0, width: 10, height: 10 }
    )).toBe(true);
  });
});

function makeMountainState() {
  const state = createState();
  state.viewport = { width: 800, height: 400 };
  state.world.worldX = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.running = true;
  return state;
}

describe('checkProjectileTerrain', () => {
  test('returns hit:false when laser is well above terrain', () => {
    const state = makeMountainState();
    const laser = createLaser(100, 50);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(false);
  });

  test('returns hit:true when laser y is below terrain floor', () => {
    const state = makeMountainState();
    const laser = createLaser(100, state.viewport.height - 10);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(true);
  });

  test('hit result includes x and y coordinates', () => {
    const state = makeMountainState();
    const laser = createLaser(100, state.viewport.height - 5);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(true);
    expect(typeof result.x).toBe('number');
    expect(typeof result.y).toBe('number');
  });

  test('returns hit:false when projectile is off right edge', () => {
    const state = makeMountainState();
    const laser = createLaser(state.world.worldX + state.viewport.width + 200, 380);
    const result = checkProjectileTerrain(laser, state.terrain, state.world, state.viewport);
    expect(result.hit).toBe(false);
  });
});

describe('runCollisions — laser vs terrain', () => {
  test('laser hitting terrain is deactivated', () => {
    const state = makeMountainState();
    const laser = createLaser(state.world.worldX + 100, state.viewport.height - 5);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(laser.active).toBe(false);
  });

  test('particle spawn callback called on laser-terrain hit', () => {
    const state = makeMountainState();
    const laser = createLaser(state.world.worldX + 100, state.viewport.height - 5);
    state.lasers = [laser];
    const spawned = [];
    runCollisions(state, function(x, y, type) { spawned.push({ x, y, type }); });
    expect(spawned.length).toBeGreaterThan(0);
    expect(spawned[0].type).toBe('laser');
  });

  test('laser above terrain stays active', () => {
    const state = makeMountainState();
    const laser = createLaser(state.world.worldX + 100, 50);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(laser.active).toBe(true);
  });
});

describe('runCollisions — bomb vs terrain', () => {
  test('bomb hitting terrain floor is deactivated', () => {
    const state = makeMountainState();
    const bomb = createBomb(state.world.worldX + 100, state.viewport.height - 5, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(bomb.active).toBe(false);
  });

  test('particle spawn callback called with type "bomb" on bomb-terrain hit', () => {
    const state = makeMountainState();
    const bomb = createBomb(state.world.worldX + 100, state.viewport.height - 5, 60);
    state.bombs = [bomb];
    const spawned = [];
    runCollisions(state, function(x, y, type) { spawned.push(type); });
    expect(spawned).toContain('bomb');
  });
});

describe('runCollisions — laser vs target', () => {
  test('laser hitting target decrements target health', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    target.health = 1;
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(target.health).toBe(0);
  });

  test('laser hitting target with health > 1 does not destroy it', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    target.health = 2;
    target.maxHealth = 2;
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(target.active).toBe(true);
    expect(target.health).toBe(1);
  });

  test('laser destroying target sets target.active = false', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(target.active).toBe(false);
  });

  test('destroying a target awards TARGET_SCORE points', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(state.score).toBe(TARGET_SCORE);
  });

  test('laser deactivated after hitting target', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(laser.active).toBe(false);
  });

  test('destroy particle spawned when target is destroyed', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    const types = [];
    runCollisions(state, function(x, y, type) { types.push(type); });
    expect(types).toContain('destroy');
  });

  test('laser missing target leaves target intact', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 500, 100);
    state.targets = [target];
    const laser = createLaser(state.world.worldX + 100, 50);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(target.active).toBe(true);
    expect(target.health).toBe(1);
  });
});

describe('runCollisions — bomb vs target', () => {
  test('bomb hitting target destroys it', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    state.targets = [target];
    const bomb = createBomb(state.world.worldX + 100, 100, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(target.active).toBe(false);
    expect(bomb.active).toBe(false);
  });

  test('bomb destroying target awards score', () => {
    const state = makeMountainState();
    const target = createTarget(state.world.worldX + 100, 100);
    state.targets = [target];
    const bomb = createBomb(state.world.worldX + 100, 100, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(state.score).toBe(TARGET_SCORE);
  });
});

describe('runCollisions — multiple projectiles and targets', () => {
  test('each laser independently hits its own target', () => {
    const state = makeMountainState();
    const t1 = createTarget(state.world.worldX + 100, 100);
    const t2 = createTarget(state.world.worldX + 300, 100);
    state.targets = [t1, t2];
    const l1 = createLaser(state.world.worldX + 100, 100);
    const l2 = createLaser(state.world.worldX + 300, 100);
    state.lasers = [l1, l2];
    runCollisions(state, function() {});
    expect(t1.active).toBe(false);
    expect(t2.active).toBe(false);
  });

  test('score accumulates for each destroyed target', () => {
    const state = makeMountainState();
    const t1 = createTarget(state.world.worldX + 100, 100);
    const t2 = createTarget(state.world.worldX + 300, 100);
    state.targets = [t1, t2];
    const l1 = createLaser(state.world.worldX + 100, 100);
    const l2 = createLaser(state.world.worldX + 300, 100);
    state.lasers = [l1, l2];
    runCollisions(state, function() {});
    expect(state.score).toBe(TARGET_SCORE * 2);
  });
});

describe('runCollisions — laser vs fuel tank', () => {
  test('laser hitting fuel tank deactivates tank', () => {
    const state = makeMountainState();
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(tank.active).toBe(false);
  });

  test('laser hitting fuel tank deactivates laser', () => {
    const state = makeMountainState();
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(laser.active).toBe(false);
  });

  test('laser hitting fuel tank restores FUEL_TANK_REFUEL fuel', () => {
    const state = makeMountainState();
    state.fuel = 1000;
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(state.fuel).toBe(1000 + FUEL_TANK_REFUEL);
  });

  test('fuel is capped at INITIAL_FUEL when near full', () => {
    const state = makeMountainState();
    state.fuel = INITIAL_FUEL - 100;
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(state.fuel).toBe(INITIAL_FUEL);
  });

  test('laser hitting fuel tank awards FUEL_TANK_SCORE points', () => {
    const state = makeMountainState();
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(state.score).toBe(FUEL_TANK_SCORE);
  });

  test('laser missing fuel tank leaves tank and fuel unchanged', () => {
    const state = makeMountainState();
    state.fuel = 5000;
    const tank = createFuelTank(state.world.worldX + 500, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 50);
    state.lasers = [laser];
    runCollisions(state, function() {});
    expect(tank.active).toBe(true);
    expect(state.fuel).toBe(5000);
  });

  test('destroy particle spawned when fuel tank is hit', () => {
    const state = makeMountainState();
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const laser = createLaser(state.world.worldX + 100, 100);
    state.lasers = [laser];
    const types = [];
    runCollisions(state, function(x, y, type) { types.push(type); });
    expect(types).toContain('destroy');
  });
});

describe('runCollisions — bomb vs fuel tank', () => {
  test('bomb hitting fuel tank deactivates tank and bomb', () => {
    const state = makeMountainState();
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const bomb = createBomb(state.world.worldX + 100, 100, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(tank.active).toBe(false);
    expect(bomb.active).toBe(false);
  });

  test('bomb hitting fuel tank restores fuel', () => {
    const state = makeMountainState();
    state.fuel = 2000;
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const bomb = createBomb(state.world.worldX + 100, 100, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(state.fuel).toBe(2000 + FUEL_TANK_REFUEL);
  });

  test('bomb hitting fuel tank awards score', () => {
    const state = makeMountainState();
    const tank = createFuelTank(state.world.worldX + 100, 100);
    state.fuelTanks = [tank];
    const bomb = createBomb(state.world.worldX + 100, 100, 60);
    state.bombs = [bomb];
    runCollisions(state, function() {});
    expect(state.score).toBe(FUEL_TANK_SCORE);
  });
});
