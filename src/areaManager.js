'use strict';

const { AREA_CONFIG, getAreaStartX, getAreaAtX, AREA_CLEAR_DURATION, BASE_AREA_INDEX, getTotalLength } = require('./areas');
const { AREA_TRANSITION_IMMUNE } = require('./entities/chopper');
const { getTerrainHeightAt, getSampledCeilingHeight, TERRAIN_TYPES } = require('./terrain');
const { createGroundRocket } = require('./entities/enemies/groundRocket');
const { createSidewinder } = require('./entities/enemies/sidewinder');
const { createUfo } = require('./entities/enemies/ufo');
const { createFallingMine } = require('./entities/enemies/fallingMine');
const { createRovingTank } = require('./entities/enemies/rovingTank');
const { createGunBattery } = require('./entities/enemies/gunBattery');
const { createGreenMeteor } = require('./entities/enemies/greenMeteor');
const { createSmartBomb } = require('./entities/enemies/smartBomb');
const { createMeteor } = require('./entities/enemies/meteor');
const { createFuelTank, FUEL_TANK_HEIGHT } = require('./entities/fueltank');
const { createBooty, BOOTY_HEIGHT } = require('./entities/booty');
const sound = require('./sound');
const { GROUND_ROCKET_HEIGHT } = require('./entities/enemies/groundRocket');
const { TANK_HEIGHT } = require('./entities/enemies/rovingTank');
const { GUN_HEIGHT } = require('./entities/enemies/gunBattery');

const BOOTY_OFFSET_FROM_START = 2000;
const LOOP_RESET_DELAY = 2.5;

function createAreaManager() {
  return {
    currentArea: 0,
    areaClearing: false,
    clearTimer: 0,
    clearMessage: '',
    spawnCursors: [],
    fuelCursors: [],
    targetCursors: [],
    onceDone: [],
    initialized: false,
  };
}

function resetAreaManager(am) {
  am.currentArea = 0;
  am.areaClearing = false;
  am.clearTimer = 0;
  am.clearMessage = '';
  am.spawnCursors = [];
  am.fuelCursors = [];
  am.targetCursors = [];
  am.onceDone = [];
  am.initialized = false;
}

function _groundY(terrain, worldX, vh) {
  const h = getTerrainHeightAt(terrain, worldX, vh);
  return vh - h;
}

function _ceilingY(terrain, worldX, vh) {
  const c = getSampledCeilingHeight(terrain, worldX, vh);
  return c !== null ? vh - c : 0;
}

function _initArea(am, areaIdx, state) {
  const cfg = AREA_CONFIG[areaIdx];
  const startX = getAreaStartX(areaIdx);
  const vp = state.viewport;
  const vh = vp.height;
  const terrain = state.terrain;

  am.spawnCursors[areaIdx] = cfg.spawns.map(function(sp) {
    return {
      nextX: startX + sp.offset,
      done: false,
    };
  });
  am.fuelCursors[areaIdx] = { nextX: startX + Math.floor(cfg.fuelSpacing * 0.4) };
  am.onceDone[areaIdx] = {};

  if (!cfg.isBase && cfg.fuelCount > 0) {
    const fuelStartX = startX + Math.floor(cfg.fuelSpacing * 0.4);
    for (let i = 0; i < cfg.fuelCount; i++) {
      const wx = fuelStartX + i * cfg.fuelSpacing;
      const gy = _groundY(terrain, wx, vh);
      state.fuelTanks.push(createFuelTank(wx, gy - FUEL_TANK_HEIGHT));
    }
  }

  if (cfg.isBase) {
    const bootyWorldX = startX + BOOTY_OFFSET_FROM_START;
    const gy = _groundY(terrain, bootyWorldX, vh);
    state.booty = createBooty(bootyWorldX, gy - BOOTY_HEIGHT);
  }
}

function _spawnFromSpec(spec, spawnWorldX, state) {
  const vp = state.viewport;
  const vh = vp.height;
  const terrain = state.terrain;
  const chopper = state.chopper;
  const world = state.world;

  const gy = _groundY(terrain, spawnWorldX, vh);

  switch (spec.type) {
    case 'groundRocket': {
      const rocket = createGroundRocket(spawnWorldX, gy - GROUND_ROCKET_HEIGHT, spec.variant || 'slow');
      if (spec.canFire === false) rocket.canFire = false;
      state.enemies.push(rocket);
      break;
    }
    case 'sidewinder': {
      const targetWX = world.worldX + chopper.x;
      const targetY = chopper.y + Math.floor(chopper.height / 2);
      state.enemies.push(createSidewinder(spawnWorldX, gy - 6, targetWX, targetY));
      break;
    }
    case 'ufo': {
      const ufoY = Math.floor(vh * 0.15) + Math.floor(Math.abs(Math.sin(spawnWorldX * 0.001)) * vh * 0.2);
      state.enemies.push(createUfo(spawnWorldX, ufoY));
      sound.play('airborneFire');
      break;
    }
    case 'fallingMine': {
      let spawnY;
      if (spec.fromCeiling) {
        const cy = _ceilingY(terrain, spawnWorldX, vh);
        spawnY = cy + 2;
      } else {
        spawnY = 2;
      }
      state.enemies.push(createFallingMine(spawnWorldX, spawnY));
      break;
    }
    case 'rovingTank': {
      const tank = createRovingTank(spawnWorldX, gy - TANK_HEIGHT);
      if (spec.canFire === false) tank.canFire = false;
      state.enemies.push(tank);
      break;
    }
    case 'gunBattery': {
      state.enemies.push(createGunBattery(spawnWorldX, gy - GUN_HEIGHT));
      break;
    }
    case 'greenMeteor': {
      const gmY = chopper.y + Math.floor(chopper.height / 2) - 7;
      state.enemies.push(createGreenMeteor(spawnWorldX, gmY));
      break;
    }
    case 'smartBomb': {
      const count = spec.count || 1;
      const groupSpacing = spec.groupSpacing || 80;
      const bombY = Math.floor(vh * 0.3) + Math.floor(Math.abs(Math.sin(spawnWorldX * 0.002)) * vh * 0.2);
      for (let g = 0; g < count; g++) {
        state.enemies.push(createSmartBomb(spawnWorldX + g * groupSpacing, bombY));
      }
      sound.play('arcFire');
      break;
    }
    case 'meteor': {
      const meteorY = Math.floor(vh * 0.05) + Math.floor(Math.abs(Math.sin(spawnWorldX * 0.003)) * vh * 0.1);
      state.enemies.push(createMeteor(spawnWorldX, meteorY));
      break;
    }
    default:
      break;
  }
}

function applyTerrainOverride(terrain, areaIdx) {
  const cfg = AREA_CONFIG[areaIdx];
  if (!cfg) return;
  const terrainType = cfg.terrain;
  const startX = getAreaStartX(areaIdx);
  const endX = startX + cfg.length;

  terrain.areaOverride = {
    startX: startX,
    endX: endX,
    type: terrainType,
  };
}

function updateAreaManager(am, state, dt) {
  const worldX = state.world.worldX;
  const vp = state.viewport;
  const lookahead = vp.width + 64;

  if (!am.initialized) {
    am.initialized = true;
    state.terrain.areaConfigs = AREA_CONFIG;
    for (let i = 0; i < AREA_CONFIG.length; i++) {
      applyTerrainOverride(state.terrain, i);
      _initArea(am, i, state);
    }
    applyTerrainOverride(state.terrain, 0);
  }

  if (state.pendingLoopReset) {
    state.loopResetTimer -= dt;
    if (state.loopResetTimer <= 0) {
      state.pendingLoopReset = false;
      state.loopResetTimer = 0;
      _doLoopReset(state, am);
    }
    return;
  }

  const newArea = getAreaAtX(worldX);
  if (newArea !== am.currentArea) {
    am.currentArea = newArea;
    am.areaClearing = true;
    am.clearTimer = AREA_CLEAR_DURATION;
    am.clearMessage = AREA_CONFIG[newArea].name + ' Start!';
    sound.play('areaStart');
    applyTerrainOverride(state.terrain, newArea);
    if (state.chopper && typeof state.chopper.immuneTimer === 'number') {
      state.chopper.immuneTimer = Math.max(state.chopper.immuneTimer, AREA_TRANSITION_IMMUNE);
    }
  }

  if (am.areaClearing) {
    am.clearTimer -= dt;
    if (am.clearTimer <= 0) {
      am.clearTimer = 0;
      am.areaClearing = false;
      am.clearMessage = '';
    }
  }

  const areaIdx = am.currentArea;
  const cfg = AREA_CONFIG[areaIdx];
  if (!cfg) return;

  const startX = getAreaStartX(areaIdx);
  const endX = startX + cfg.length;
  const spawnHorizon = worldX + lookahead;

  if (am.spawnCursors[areaIdx]) {
    for (let si = 0; si < cfg.spawns.length; si++) {
      const spec = cfg.spawns[si];
      const cursor = am.spawnCursors[areaIdx][si];
      if (!cursor || cursor.done) continue;

      if (spec.once) {
        if (!am.onceDone[areaIdx]) am.onceDone[areaIdx] = {};
        if (!am.onceDone[areaIdx][si] && cursor.nextX <= spawnHorizon && cursor.nextX < endX) {
          _spawnFromSpec(spec, cursor.nextX, state);
          am.onceDone[areaIdx][si] = true;
          cursor.done = true;
        }
        continue;
      }

      while (cursor.nextX <= spawnHorizon && cursor.nextX < endX) {
        _spawnFromSpec(spec, cursor.nextX, state);
        cursor.nextX += spec.interval;
      }
      if (cursor.nextX >= endX) cursor.done = true;
    }
  }

  if (cfg.isBase && state.booty && state.booty.collected && !state.booty.extracted) {
    if (worldX >= endX) {
      state.booty.extracted = true;
      state.milestone.message = 'MISSION COMPLETE!';
      state.milestone.messageTimer = LOOP_RESET_DELAY;
      state.pendingLoopReset = true;
      state.loopResetTimer = LOOP_RESET_DELAY;
      sound.play('booty');
    }
  }
}

function _doLoopReset(state, am) {
  const { createWorld } = require('./world');
  const { createChopper, spawnChopperAboveTerrain } = require('./entities/chopper');

  const score = state.score;
  const highScore = state.highScore;
  const bonusLifeAwarded = state.bonusLifeAwarded;
  const newLevel = state.level + 1;
  const newLives = state.lives + 1;

  state.level = newLevel;
  state.lives = newLives;
  state.fuel = require('./state').INITIAL_FUEL;
  state.world = createWorld();
  state.terrain = require('./terrain').createTerrainManager();
  state.terrain.areaConfigs = AREA_CONFIG;
  state.chopper = createChopper();
  state.lasers = [];
  state.laserCooldown = 0;
  state.bombs = [];
  state.bombKeyWasDown = false;
  state.targets = [];
  state.fuelTanks = [];
  state.enemies = [];
  state.enemyProjectiles = [];
  state.particles = { particles: [] };
  state.milestone = { lastMileage: 0, message: '', messageTimer: 0 };
  state.booty = null;
  state.pendingLoopReset = false;
  state.loopResetTimer = 0;
  state.score = score;
  state.highScore = highScore;
  state.bonusLifeAwarded = bonusLifeAwarded;
  state.running = true;

  resetAreaManager(am);

  for (let i = 0; i < AREA_CONFIG.length; i++) {
    applyTerrainOverride(state.terrain, i);
    _initArea(am, i, state);
  }
  applyTerrainOverride(state.terrain, 0);
  am.initialized = true;

  spawnChopperAboveTerrain(state);
}

function getAreaMessage(am) {
  return am.areaClearing && am.clearTimer > 0 ? am.clearMessage : '';
}

function getCurrentAreaName(am) {
  const cfg = AREA_CONFIG[am.currentArea];
  return cfg ? cfg.name : '';
}

module.exports = {
  createAreaManager,
  resetAreaManager,
  updateAreaManager,
  applyTerrainOverride,
  getAreaMessage,
  getCurrentAreaName,
  BOOTY_OFFSET_FROM_START,
  LOOP_RESET_DELAY,
};
