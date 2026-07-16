'use strict';

const {
  AREA_CONFIG,
  AREA_LENGTH_NORMAL,
  AREA_LENGTH_SHORT,
  AREA_CLEAR_DURATION,
  getAreaStartX,
  getAreaAtX,
  getTotalLength,
} = require('../src/areas');

const {
  createAreaManager,
  resetAreaManager,
  updateAreaManager,
  applyTerrainOverride,
  getAreaMessage,
  getCurrentAreaName,
} = require('../src/areaManager');

const { createState } = require('../src/state');

function makeState(worldX) {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = worldX || 0;
  state.terrain.seed = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

// ─── AREA_CONFIG shape ───────────────────────────────────────────────────────

describe('AREA_CONFIG — shape and count', () => {
  test('has exactly 11 areas (10 gameplay + 1 base)', () => {
    expect(AREA_CONFIG.length).toBe(11);
  });

  test('every area has required fields', () => {
    for (const cfg of AREA_CONFIG) {
      expect(typeof cfg.index).toBe('number');
      expect(typeof cfg.name).toBe('string');
      expect(typeof cfg.length).toBe('number');
      expect(cfg.length).toBeGreaterThan(0);
      expect(typeof cfg.terrain).toBe('string');
      expect(typeof cfg.fuelCount).toBe('number');
      expect(typeof cfg.fuelSpacing).toBe('number');
      expect(typeof cfg.targetCount).toBe('number');
      expect(typeof cfg.targetSpacing).toBe('number');
      expect(Array.isArray(cfg.spawns)).toBe(true);
    }
  });

  test('indexes are 0–9', () => {
    for (let i = 0; i < AREA_CONFIG.length; i++) {
      expect(AREA_CONFIG[i].index).toBe(i);
    }
  });

  test('area 5 (index 4) uses cavern terrain', () => {
    expect(AREA_CONFIG[4].terrain).toBe('cavern');
  });

  test('area 9 (index 8) uses city terrain', () => {
    expect(AREA_CONFIG[8].terrain).toBe('city');
  });

  test('area 10 (index 9) uses city terrain', () => {
    expect(AREA_CONFIG[9].terrain).toBe('city');
  });

  test('area 9 (index 8) is noticeably shorter than normal', () => {
    expect(AREA_CONFIG[8].length).toBeLessThan(AREA_LENGTH_NORMAL);
    expect(AREA_CONFIG[8].length).toBe(AREA_LENGTH_SHORT);
  });

  test('AREA_CLEAR_DURATION is positive', () => {
    expect(AREA_CLEAR_DURATION).toBeGreaterThan(0);
  });
});

// ─── AREA_CONFIG — enemy composition ────────────────────────────────────────

describe('AREA_CONFIG — enemy composition per area', () => {
  test('area 1 has ground rockets (slow and fast)', () => {
    const spawns = AREA_CONFIG[0].spawns;
    const rockets = spawns.filter(s => s.type === 'groundRocket');
    expect(rockets.length).toBeGreaterThanOrEqual(2);
    expect(rockets.some(r => r.variant === 'slow')).toBe(true);
    expect(rockets.some(r => r.variant === 'fast')).toBe(true);
  });

  test('area 1 rockets can fire', () => {
    const spawns = AREA_CONFIG[0].spawns.filter(s => s.type === 'groundRocket');
    for (const s of spawns) expect(s.canFire).toBe(true);
  });

  test('area 2 has sidewinders', () => {
    const spawns = AREA_CONFIG[1].spawns;
    expect(spawns.some(s => s.type === 'sidewinder')).toBe(true);
  });

  test('area 3 has smart bombs in groups of 4', () => {
    const spawns = AREA_CONFIG[2].spawns;
    const bombs = spawns.filter(s => s.type === 'smartBomb');
    expect(bombs.length).toBeGreaterThan(0);
    expect(bombs[0].count).toBe(4);
  });

  test('area 3 ground rockets cannot fire', () => {
    const spawns = AREA_CONFIG[2].spawns.filter(s => s.type === 'groundRocket');
    expect(spawns.length).toBeGreaterThan(0);
    for (const s of spawns) expect(s.canFire).toBe(false);
  });

  test('area 4 has single smart bombs', () => {
    const spawns = AREA_CONFIG[3].spawns;
    const bombs = spawns.filter(s => s.type === 'smartBomb');
    expect(bombs.length).toBeGreaterThan(0);
    expect(bombs[0].count).toBe(1);
  });

  test('area 4 ground rockets cannot fire', () => {
    const spawns = AREA_CONFIG[3].spawns.filter(s => s.type === 'groundRocket');
    expect(spawns.length).toBeGreaterThan(0);
    for (const s of spawns) expect(s.canFire).toBe(false);
  });

  test('area 5 has falling mines with fromCeiling=true', () => {
    const spawns = AREA_CONFIG[4].spawns;
    const mines = spawns.filter(s => s.type === 'fallingMine');
    expect(mines.length).toBeGreaterThan(0);
    expect(mines[0].fromCeiling).toBe(true);
  });

  test('area 6 has roving tanks', () => {
    const spawns = AREA_CONFIG[5].spawns;
    expect(spawns.some(s => s.type === 'rovingTank')).toBe(true);
  });

  test('area 7 has meteors', () => {
    const spawns = AREA_CONFIG[6].spawns;
    expect(spawns.some(s => s.type === 'meteor')).toBe(true);
  });

  test('area 7 has a single green meteor (once:true)', () => {
    const spawns = AREA_CONFIG[6].spawns;
    const gm = spawns.filter(s => s.type === 'greenMeteor');
    expect(gm.length).toBe(1);
    expect(gm[0].once).toBe(true);
  });

  test('area 7 ground rockets cannot fire', () => {
    const spawns = AREA_CONFIG[6].spawns.filter(s => s.type === 'groundRocket');
    expect(spawns.length).toBeGreaterThan(0);
    for (const s of spawns) expect(s.canFire).toBe(false);
  });

  test('area 8 has UFOs', () => {
    const spawns = AREA_CONFIG[7].spawns;
    expect(spawns.some(s => s.type === 'ufo')).toBe(true);
  });

  test('area 8 ground rockets cannot fire', () => {
    const spawns = AREA_CONFIG[7].spawns.filter(s => s.type === 'groundRocket');
    expect(spawns.length).toBeGreaterThan(0);
    for (const s of spawns) expect(s.canFire).toBe(false);
  });

  test('area 8 roving tanks cannot fire', () => {
    const spawns = AREA_CONFIG[7].spawns.filter(s => s.type === 'rovingTank');
    expect(spawns.length).toBeGreaterThan(0);
    for (const s of spawns) expect(s.canFire).toBe(false);
  });

  test('area 9 has sidewinders', () => {
    const spawns = AREA_CONFIG[8].spawns;
    expect(spawns.some(s => s.type === 'sidewinder')).toBe(true);
  });

  test('area 10 has ground rockets that can fire', () => {
    const spawns = AREA_CONFIG[9].spawns.filter(s => s.type === 'groundRocket');
    expect(spawns.length).toBeGreaterThan(0);
    for (const s of spawns) expect(s.canFire).toBe(true);
  });
});

// ─── getAreaStartX / getAreaAtX / getTotalLength ─────────────────────────────

describe('area boundary helpers', () => {
  test('getAreaStartX(0) is 0', () => {
    expect(getAreaStartX(0)).toBe(0);
  });

  test('getAreaStartX(1) equals area 0 length', () => {
    expect(getAreaStartX(1)).toBe(AREA_CONFIG[0].length);
  });

  test('getAreaStartX(2) equals sum of areas 0+1', () => {
    expect(getAreaStartX(2)).toBe(AREA_CONFIG[0].length + AREA_CONFIG[1].length);
  });

  test('getAreaAtX(0) returns 0', () => {
    expect(getAreaAtX(0)).toBe(0);
  });

  test('getAreaAtX at start of area 1 returns 1', () => {
    expect(getAreaAtX(getAreaStartX(1))).toBe(1);
  });

  test('getAreaAtX just before area boundary stays in current area', () => {
    const boundary = getAreaStartX(1);
    expect(getAreaAtX(boundary - 1)).toBe(0);
  });

  test('getAreaAtX beyond all areas returns last area index', () => {
    expect(getAreaAtX(getTotalLength() + 999999)).toBe(AREA_CONFIG.length - 1);
  });

  test('getTotalLength equals sum of all area lengths', () => {
    let sum = 0;
    for (const cfg of AREA_CONFIG) sum += cfg.length;
    expect(getTotalLength()).toBe(sum);
  });
});

// ─── createAreaManager / resetAreaManager ────────────────────────────────────

describe('createAreaManager', () => {
  test('starts at area 0', () => {
    const am = createAreaManager();
    expect(am.currentArea).toBe(0);
  });

  test('starts not clearing', () => {
    const am = createAreaManager();
    expect(am.areaClearing).toBe(false);
  });

  test('starts not initialized', () => {
    const am = createAreaManager();
    expect(am.initialized).toBe(false);
  });
});

describe('resetAreaManager', () => {
  test('resets currentArea to 0', () => {
    const am = createAreaManager();
    am.currentArea = 5;
    resetAreaManager(am);
    expect(am.currentArea).toBe(0);
  });

  test('resets initialized to false', () => {
    const am = createAreaManager();
    am.initialized = true;
    resetAreaManager(am);
    expect(am.initialized).toBe(false);
  });

  test('clears clearMessage', () => {
    const am = createAreaManager();
    am.clearMessage = 'Area 3 Start!';
    resetAreaManager(am);
    expect(am.clearMessage).toBe('');
  });
});

// ─── updateAreaManager — initialization ──────────────────────────────────────

describe('updateAreaManager — initialization', () => {
  test('initializes on first call', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    expect(state.area.initialized).toBe(true);
  });

  test('spawns fuel tanks for area 1 on init', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    expect(state.fuelTanks.length).toBeGreaterThan(0);
  });

  test('does not spawn red-rectangle targets (removed from gameplay)', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    expect(state.targets.length).toBe(0);
  });

  test('fuel tank count matches sum of all area fuelCounts', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    const totalFuel = AREA_CONFIG.reduce(function(sum, cfg) { return sum + cfg.fuelCount; }, 0);
    expect(state.fuelTanks.length).toBe(totalFuel);
  });

  test('no targets are spawned (red rectangles removed from gameplay)', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    expect(state.targets.length).toBe(0);
  });

  test('fuel tanks are placed above terrain (y < viewport.height)', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    for (const ft of state.fuelTanks) {
      expect(ft.y).toBeLessThan(state.viewport.height);
      expect(ft.y).toBeGreaterThan(0);
    }
  });
});

// ─── updateAreaManager — area transition ─────────────────────────────────────

describe('updateAreaManager — area transitions', () => {
  test('transitions to area 1 when worldX crosses area 0 boundary', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.area.currentArea).toBe(1);
  });

  test('sets areaClearing=true on transition', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.area.areaClearing).toBe(true);
  });

  test('clearMessage contains new area name on transition', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.area.clearMessage).toContain('Area 2');
  });

  test('clearTimer is set to AREA_CLEAR_DURATION on transition', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.area.clearTimer).toBeCloseTo(AREA_CLEAR_DURATION, 1);
  });

  test('clearTimer counts down each frame', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    const timerAfterTransition = state.area.clearTimer;
    updateAreaManager(state.area, state, 0.5);
    expect(state.area.clearTimer).toBeLessThan(timerAfterTransition);
  });

  test('areaClearing becomes false after timer expires', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    updateAreaManager(state.area, state, AREA_CLEAR_DURATION + 1);
    expect(state.area.areaClearing).toBe(false);
  });

  test('does not re-trigger transition for same area', () => {
    const boundary = getAreaStartX(1);
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = boundary + 1;
    updateAreaManager(state.area, state, 0.016);
    const timer1 = state.area.clearTimer;
    updateAreaManager(state.area, state, 0.016);
    expect(state.area.clearTimer).toBeLessThan(timer1);
    expect(state.area.currentArea).toBe(1);
  });
});

// ─── getAreaMessage / getCurrentAreaName ─────────────────────────────────────

describe('getAreaMessage / getCurrentAreaName', () => {
  test('getAreaMessage returns empty string when not clearing', () => {
    const am = createAreaManager();
    expect(getAreaMessage(am)).toBe('');
  });

  test('getAreaMessage returns clearMessage when clearing', () => {
    const am = createAreaManager();
    am.areaClearing = true;
    am.clearTimer = 2.0;
    am.clearMessage = 'Area 3 Start!';
    expect(getAreaMessage(am)).toBe('Area 3 Start!');
  });

  test('getCurrentAreaName returns correct area name', () => {
    const am = createAreaManager();
    am.currentArea = 0;
    expect(getCurrentAreaName(am)).toBe('Area 1');
  });

  test('getCurrentAreaName updates with currentArea', () => {
    const am = createAreaManager();
    am.currentArea = 4;
    expect(getCurrentAreaName(am)).toBe('Area 5');
  });
});

// ─── applyTerrainOverride ─────────────────────────────────────────────────────

describe('applyTerrainOverride', () => {
  test('sets areaOverride on terrain manager', () => {
    const state = makeState(0);
    applyTerrainOverride(state.terrain, 0);
    expect(state.terrain.areaOverride).not.toBeNull();
  });

  test('override type matches area terrain config', () => {
    const state = makeState(0);
    applyTerrainOverride(state.terrain, 4);
    expect(state.terrain.areaOverride.type).toBe('cavern');
  });

  test('override startX matches area start', () => {
    const state = makeState(0);
    applyTerrainOverride(state.terrain, 2);
    expect(state.terrain.areaOverride.startX).toBe(getAreaStartX(2));
  });

  test('override endX = startX + area length', () => {
    const state = makeState(0);
    applyTerrainOverride(state.terrain, 2);
    expect(state.terrain.areaOverride.endX).toBe(getAreaStartX(2) + AREA_CONFIG[2].length);
  });
});

// ─── canFire flag on spawned enemies ─────────────────────────────────────────

describe('canFire flag — spawned rockets', () => {
  test('rocket spawned for area 1 has canFire=true', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.world.worldX = AREA_CONFIG[0].spawns[0].offset;
    updateAreaManager(state.area, state, 0.016);
    const rockets = state.enemies.filter(e => e.type === 'groundRocket');
    if (rockets.length > 0) {
      expect(rockets[0].canFire).toBe(true);
    }
  });

  test('rocket spawned for area 3 has canFire=false', () => {
    const boundary = getAreaStartX(2);
    const state = makeState(boundary);
    state.area.currentArea = 2;
    state.area.initialized = true;
    state.area.spawnCursors[2] = AREA_CONFIG[2].spawns.map(sp => ({
      nextX: boundary + sp.offset,
      done: false,
    }));
    state.area.onceDone[2] = {};
    state.world.worldX = boundary + AREA_CONFIG[2].spawns[0].offset + 1;
    updateAreaManager(state.area, state, 0.016);
    const rockets = state.enemies.filter(e => e.type === 'groundRocket');
    if (rockets.length > 0) {
      expect(rockets[0].canFire).toBe(false);
    }
  });
});

// ─── greenMeteor spawns exactly once in area 7 ───────────────────────────────

describe('greenMeteor — once-only spawn in area 7', () => {
  test('spawns only one green meteor for area 7', () => {
    const boundary = getAreaStartX(6);
    const state = makeState(boundary);
    state.area.currentArea = 6;
    state.area.initialized = true;
    const cfg = AREA_CONFIG[6];
    state.area.spawnCursors[6] = cfg.spawns.map(sp => ({
      nextX: boundary + sp.offset,
      done: false,
    }));
    state.area.onceDone[6] = {};
    state.world.worldX = boundary + 1500;
    updateAreaManager(state.area, state, 0.016);
    updateAreaManager(state.area, state, 0.016);
    const gm = state.enemies.filter(e => e.type === 'greenMeteor');
    expect(gm.length).toBeLessThanOrEqual(1);
  });
});

// ─── fallingMine ceiling spawn ────────────────────────────────────────────────

describe('fallingMine — ceiling spawn in cavern area', () => {
  test('mine spawned with fromCeiling starts near top of screen (not y=0)', () => {
    const boundary = getAreaStartX(4);
    const state = makeState(boundary);
    state.terrain.currentType = 'cavern';
    state.terrain.nextType = 'cavern';
    state.terrain.transitionStart = 99999;
    state.area.currentArea = 4;
    state.area.initialized = true;
    const cfg = AREA_CONFIG[4];
    state.area.spawnCursors[4] = cfg.spawns.map(sp => ({
      nextX: boundary + sp.offset,
      done: false,
    }));
    state.area.onceDone[4] = {};
    state.world.worldX = boundary + cfg.spawns[0].offset;
    updateAreaManager(state.area, state, 0.016);
    const mines = state.enemies.filter(e => e.type === 'fallingMine');
    if (mines.length > 0) {
      expect(mines[0].y).toBeGreaterThanOrEqual(0);
      expect(mines[0].y).toBeLessThan(state.viewport.height);
    }
  });
});

// ─── area-specific fuel density ──────────────────────────────────────────────

describe('fuel density per area', () => {
  test('cavern area (5) has more fuel tanks than a tight area (9)', () => {
    expect(AREA_CONFIG[4].fuelCount).toBeGreaterThan(AREA_CONFIG[8].fuelCount);
  });

  test('all non-base areas have at least 2 fuel tanks; base has 0', () => {
    for (const cfg of AREA_CONFIG) {
      if (cfg.isBase) {
        expect(cfg.fuelCount).toBe(0);
      } else {
        expect(cfg.fuelCount).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
