'use strict';

const { 
  createTerrainManager, 
  getSampledHeight,
  getSampledCeilingHeight,
  TERRAIN_TYPES, 
  TERRAIN_PARAMS,
  SECTOR_SIZE,
  BLEND_SIZE,
  updateTerrainManager 
} = require('../src/terrain');
const { createState } = require('../src/state');
const { updateChopper, spawnChopperAboveTerrain, SPAWN_CLEARANCE } = require('../src/entities/chopper');

describe('Terrain System', () => {
  test('getSampledHeight returns a value', () => {
    const tm = createTerrainManager();
    const h = getSampledHeight(tm, 100);
    expect(typeof h).toBe('number');
    expect(h).toBeGreaterThan(0);
  });

  test('transitions blend smoothly', () => {
    const tm = createTerrainManager(0);
    tm.currentType = TERRAIN_TYPES.MOUNTAIN;
    tm.nextType = TERRAIN_TYPES.CITY;
    tm.transitionStart = 100;
    tm.transitionEnd = 200;

    const hStart = getSampledHeight(tm, 100);
    const hMid = getSampledHeight(tm, 150);
    const hEnd = getSampledHeight(tm, 200);

    expect(typeof hStart).toBe('number');
    expect(typeof hMid).toBe('number');
    expect(typeof hEnd).toBe('number');
    expect(hStart).toBeGreaterThan(0);
    expect(hMid).toBeGreaterThan(0);
    expect(hEnd).toBeGreaterThan(0);
    expect(hStart).not.toBeCloseTo(hEnd, 0);
  });

  test('updateTerrainManager advances sector and updates transition bounds', () => {
    const tm = createTerrainManager(0);
    // Advance to sector 1 (worldX >= SECTOR_SIZE)
    updateTerrainManager(tm, SECTOR_SIZE);
    expect(tm.lastSector).toBe(1);
    expect(tm.transitionStart).toBe(2 * SECTOR_SIZE - BLEND_SIZE);
    expect(tm.transitionEnd).toBe(2 * SECTOR_SIZE);
  });

  test('updateTerrainManager does not re-trigger within same sector', () => {
    const tm = createTerrainManager(0);
    updateTerrainManager(tm, SECTOR_SIZE);
    const typeAfterFirst = tm.currentType;
    updateTerrainManager(tm, SECTOR_SIZE + 100);
    expect(tm.currentType).toBe(typeAfterFirst);
    expect(tm.lastSector).toBe(1);
  });

  test('seeded terrain produces consistent types across sectors', () => {
    const tm1 = createTerrainManager(42);
    const tm2 = createTerrainManager(42);
    updateTerrainManager(tm1, SECTOR_SIZE);
    updateTerrainManager(tm2, SECTOR_SIZE);
    expect(tm1.currentType).toBe(tm2.currentType);
    expect(tm1.nextType).toBe(tm2.nextType);
  });

  test('different seeds produce different terrain sequences', () => {
    const types = Object.values(TERRAIN_TYPES);
    let differs = false;
    for (let sector = 0; sector < 10; sector++) {
      const tm1 = createTerrainManager(0);
      const tm2 = createTerrainManager(99);
      updateTerrainManager(tm1, sector * SECTOR_SIZE + 1);
      updateTerrainManager(tm2, sector * SECTOR_SIZE + 1);
      if (tm1.currentType !== tm2.currentType || tm1.nextType !== tm2.nextType) {
        differs = true;
        break;
      }
    }
    expect(differs).toBe(true);
  });
});

function mountainState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.terrain.currentType = TERRAIN_TYPES.MOUNTAIN;
  state.terrain.nextType = TERRAIN_TYPES.MOUNTAIN;
  state.world.worldX = 0;
  return state;
}

describe('spawnChopperAboveTerrain', () => {
  test('places chopper above the terrain surface with clearance (non-cavern)', () => {
    const state = mountainState();
    spawnChopperAboveTerrain(state);

    const worldX = state.chopper.x + state.world.worldX + state.chopper.width / 2;
    const h = getSampledHeight(state.terrain, worldX);
    const groundY = state.viewport.height - h;

    expect(state.chopper.y + state.chopper.height).toBeLessThanOrEqual(groundY);
  });

  test('chopper does not immediately collide after spawn (non-cavern)', () => {
    const state = mountainState();
    state.running = true;
    spawnChopperAboveTerrain(state);
    const livesBefore = state.lives;

    updateChopper(state, 1 / 60);

    expect(state.lives).toBe(livesBefore);
    expect(state.running).toBe(true);
  });

  test('spawn in cavern places chopper below ceiling', () => {
    const state = createState();
    state.viewport = { width: 800, height: 300 };
    state.terrain.currentType = TERRAIN_TYPES.CAVERN;
    state.terrain.nextType = TERRAIN_TYPES.CAVERN;
    state.world.worldX = 0;
    spawnChopperAboveTerrain(state);

    const sampleX = state.chopper.x + state.world.worldX + state.chopper.width / 2;
    const ceilH = getSampledCeilingHeight(state.terrain, sampleX);
    const ceilY = state.viewport.height - ceilH;

    expect(state.chopper.y).toBeGreaterThanOrEqual(ceilY);
  });
});

describe('Terrain Collision', () => {
  test('chopper dies when hitting terrain', () => {
    const state = mountainState();

    const h = getSampledHeight(state.terrain, state.chopper.x + state.world.worldX + state.chopper.width / 2);
    const groundY = state.viewport.height - h;

    state.chopper.y = groundY - 2;
    state.chopper.vy = 100;

    updateChopper(state, 0.1);

    expect(state.lives).toBe(createState().lives - 1);
    expect(state.running).toBe(false);
  });

  test('chopper survives when above terrain', () => {
    const state = mountainState();
    state.running = true;

    const h = getSampledHeight(state.terrain, state.chopper.x + state.world.worldX + state.chopper.width / 2);
    const groundY = state.viewport.height - h;

    state.chopper.y = groundY - 100;
    updateChopper(state, 0.1);

    expect(state.lives).toBe(createState().lives);
    expect(state.running).toBe(true);
  });

  test('chopper dies when hitting cavern ceiling', () => {
    const state = createState();
    state.viewport = { width: 800, height: 300 };
    state.terrain.currentType = TERRAIN_TYPES.CAVERN;
    state.terrain.nextType = TERRAIN_TYPES.CAVERN;
    state.world.worldX = 0;
    state.running = true;

    const sampleX = state.chopper.x + state.world.worldX + state.chopper.width / 2;
    const ceilH = getSampledCeilingHeight(state.terrain, sampleX);
    const ceilY = state.viewport.height - ceilH;

    state.chopper.y = ceilY - 5;
    state.chopper.vy = -80;

    updateChopper(state, 0.1);

    expect(state.lives).toBe(createState().lives - 1);
    expect(state.running).toBe(false);
  });
});
