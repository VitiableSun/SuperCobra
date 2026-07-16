(function(){function r(e,n,t){function o(i,f){if(!n[i]){if(!e[i]){var c="function"==typeof require&&require;if(!f&&c)return c(i,!0);if(u)return u(i,!0);var a=new Error("Cannot find module '"+i+"'");throw a.code="MODULE_NOT_FOUND",a}var p=n[i]={exports:{}};e[i][0].call(p.exports,function(r){var n=e[i][1][r];return o(n||r)},p,p.exports,r,e,n,t)}return n[i].exports}for(var u="function"==typeof require&&require,i=0;i<t.length;i++)o(t[i]);return o}return r})()({1:[function(require,module,exports){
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

},{"./areas":2,"./entities/booty":6,"./entities/chopper":7,"./entities/enemies/fallingMine":8,"./entities/enemies/greenMeteor":9,"./entities/enemies/groundRocket":10,"./entities/enemies/gunBattery":11,"./entities/enemies/meteor":13,"./entities/enemies/rovingTank":14,"./entities/enemies/sidewinder":15,"./entities/enemies/smartBomb":16,"./entities/enemies/ufo":17,"./entities/fueltank":19,"./sound":35,"./state":36,"./terrain":37,"./world":38}],2:[function(require,module,exports){
'use strict';

const AREA_LENGTH_NORMAL  = 6000;
const AREA_LENGTH_SHORT   = 3000;
const AREA_CLEAR_DURATION = 3.0;

const AREA_CONFIG = [
  {
    index: 0,
    name: 'Area 1',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 6,
    targetSpacing: 900,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 900, offset: 400, canFire: true },
      { type: 'groundRocket', variant: 'fast', interval: 1400, offset: 800, canFire: true },
    ],
  },
  {
    index: 1,
    name: 'Area 2',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1200, offset: 300, canFire: true },
      { type: 'sidewinder',   interval: 800,  offset: 500 },
    ],
  },
  {
    index: 2,
    name: 'Area 3',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 2,
    fuelSpacing: 2500,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1000, offset: 300, canFire: false },
      { type: 'smartBomb',    count: 4, groupSpacing: 80, interval: 1200, offset: 600 },
    ],
  },
  {
    index: 3,
    name: 'Area 4',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 2,
    fuelSpacing: 2500,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'fast', interval: 1000, offset: 200, canFire: false },
      { type: 'smartBomb',    count: 1, interval: 700,  offset: 400 },
    ],
  },
  {
    index: 4,
    name: 'Area 5',
    length: AREA_LENGTH_NORMAL,
    terrain: 'cavern',
    fuelCount: 4,
    fuelSpacing: 1200,
    targetCount: 4,
    targetSpacing: 1400,
    spawns: [
      { type: 'fallingMine',  interval: 500,  offset: 250, fromCeiling: true },
    ],
  },
  {
    index: 5,
    name: 'Area 6',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'rovingTank',   interval: 900,  offset: 500 },
      { type: 'groundRocket', variant: 'slow', interval: 1800, offset: 200, canFire: true },
    ],
  },
  {
    index: 6,
    name: 'Area 7',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1000, offset: 300, canFire: false },
      { type: 'meteor',       interval: 600,  offset: 200 },
      { type: 'greenMeteor',  once: true,     offset: 1000 },
    ],
  },
  {
    index: 7,
    name: 'Area 8',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 6,
    targetSpacing: 900,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1200, offset: 400, canFire: false },
      { type: 'rovingTank',   interval: 2000, offset: 800, canFire: false },
      { type: 'ufo',          interval: 1400, offset: 600 },
    ],
  },
  {
    index: 8,
    name: 'Area 9',
    length: AREA_LENGTH_SHORT,
    terrain: 'city',
    fuelCount: 2,
    fuelSpacing: 1200,
    targetCount: 4,
    targetSpacing: 700,
    spawns: [
      { type: 'sidewinder',   interval: 600,  offset: 300 },
    ],
  },
  {
    index: 9,
    name: 'Area 10',
    length: AREA_LENGTH_NORMAL,
    terrain: 'city',
    fuelCount: 2,
    fuelSpacing: 2000,
    targetCount: 8,
    targetSpacing: 700,
    spawns: [
      { type: 'groundRocket', variant: 'fast', interval: 500, offset: 200, canFire: true },
    ],
  },
  {
    index: 10,
    name: 'Base',
    length: 4000,
    terrain: 'city',
    fuelCount: 0,
    fuelSpacing: 1,
    targetCount: 0,
    targetSpacing: 1,
    isBase: true,
    spawns: [
      { type: 'smartBomb', count: 2, groupSpacing: 80, interval: 600, offset: 400 },
      { type: 'rovingTank', interval: 500, offset: 200, canFire: true },
    ],
  },
];

function getAreaStartX(areaIndex) {
  let x = 0;
  for (let i = 0; i < areaIndex && i < AREA_CONFIG.length; i++) {
    x += AREA_CONFIG[i].length;
  }
  return x;
}

function getAreaAtX(worldX) {
  let x = 0;
  for (let i = 0; i < AREA_CONFIG.length; i++) {
    const end = x + AREA_CONFIG[i].length;
    if (worldX < end) return i;
    x = end;
  }
  return AREA_CONFIG.length - 1;
}

function getTotalLength() {
  let total = 0;
  for (let i = 0; i < AREA_CONFIG.length; i++) total += AREA_CONFIG[i].length;
  return total;
}

var BASE_AREA_INDEX = 10;

module.exports = {
  AREA_CONFIG,
  AREA_LENGTH_NORMAL,
  AREA_LENGTH_SHORT,
  AREA_CLEAR_DURATION,
  BASE_AREA_INDEX,
  getAreaStartX,
  getAreaAtX,
  getTotalLength,
};

},{}],3:[function(require,module,exports){
'use strict';

var _ctx = null;
var _master = null;

function _getCtxClass() {
  if (typeof AudioContext !== 'undefined') return AudioContext;
  if (typeof webkitAudioContext !== 'undefined') return webkitAudioContext;
  return null;
}

function getAudioContext() {
  if (_ctx) return _ctx;
  var Cls = _getCtxClass();
  if (!Cls) return null;
  try {
    _ctx = new Cls();
  } catch (e) {
    return null;
  }
  return _ctx;
}

function getMasterGain() {
  if (_master) return _master;
  var ctx = getAudioContext();
  if (!ctx) return null;
  _master = ctx.createGain();
  _master.gain.value = 0.5;
  _master.connect(ctx.destination);
  return _master;
}

function resumeAudio() {
  var ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume();
  }
}

function pauseAudio() {
  var ctx = getAudioContext();
  if (ctx && ctx.state === 'running') {
    ctx.suspend();
  }
}

function _reset() {
  _ctx = null;
  _master = null;
}

module.exports = {
  getAudioContext: getAudioContext,
  getMasterGain: getMasterGain,
  resumeAudio: resumeAudio,
  pauseAudio: pauseAudio,
  _reset: _reset,
};

},{}],4:[function(require,module,exports){
'use strict';

const sound = require('./sound');
const { getSampledHeight, getSampledCeilingHeight } = require('./terrain');
const { INITIAL_FUEL } = require('./state');
const { TARGET_SCORE } = require('./entities/targets');
const { FUEL_TANK_REFUEL, FUEL_TANK_SCORE } = require('./entities/fueltank');
const { pickMysteryScore } = require('./entities/enemies/gunBattery');

function rectOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function getProjectileScreenRect(proj, worldX) {
  return {
    x: proj.worldX - worldX,
    y: proj.y,
    width: proj.width,
    height: proj.height,
  };
}

function getEntityScreenRect(entity, worldX) {
  return {
    x: entity.worldX - worldX,
    y: entity.y,
    width: entity.width,
    height: entity.height,
  };
}

function checkProjectileTerrain(proj, terrain, world, viewport) {
  const vh = viewport.height;
  const sampleWorldX = proj.worldX + proj.width / 2;
  const terrainH = getSampledHeight(terrain, sampleWorldX, vh);
  const screenX = proj.worldX - world.worldX;

  if (screenX + proj.width < 0 || screenX > viewport.width) {
    return { hit: false };
  }

  const floorY = vh - terrainH;
  if (proj.y + proj.height >= floorY) {
    return { hit: true, x: screenX + proj.width / 2, y: floorY };
  }

  const ceilH = getSampledCeilingHeight(terrain, sampleWorldX, vh);
  if (ceilH !== null) {
    const ceilY = vh - ceilH;
    if (proj.y <= ceilY) {
      return { hit: true, x: screenX + proj.width / 2, y: ceilY };
    }
  }

  return { hit: false };
}

function resolveEnemyScore(enemy) {
  if (enemy.type === 'gunBattery') return pickMysteryScore();
  return enemy.score || 0;
}

function handleProjectileHit(proj, projRect, state, spawn, particleType) {
  const targets = state.targets;
  const fuelTanks = state.fuelTanks || [];
  const enemies = state.enemies || [];
  const worldX = state.world.worldX;

  if (state.booty && state.booty.active && !state.booty.collected) {
    const bootyRect = getEntityScreenRect(state.booty, worldX);
    if (rectOverlap(projRect, bootyRect)) {
      proj.active = false;
      state.booty.active = false;
      spawn(bootyRect.x + state.booty.width / 2, bootyRect.y + state.booty.height / 2, 'destroy');
      state.booty.active = true;
      return;
    }
  }

  for (let j = 0; j < targets.length; j++) {
    const target = targets[j];
    if (!target.active) continue;
    const targetRect = getEntityScreenRect(target, worldX);
    if (rectOverlap(projRect, targetRect)) {
      proj.active = false;
      target.health -= 1;
      if (target.health <= 0) {
        target.active = false;
        state.score += TARGET_SCORE;
        spawn(targetRect.x + target.width / 2, targetRect.y + target.height / 2, 'destroy');
      } else {
        spawn(targetRect.x + target.width / 2, targetRect.y + target.height / 2, particleType);
      }
      return;
    }
  }

  for (let j = 0; j < fuelTanks.length; j++) {
    const tank = fuelTanks[j];
    if (!tank.active) continue;
    const tankRect = getEntityScreenRect(tank, worldX);
    if (rectOverlap(projRect, tankRect)) {
      proj.active = false;
      tank.active = false;
      state.fuel = Math.min(INITIAL_FUEL, state.fuel + FUEL_TANK_REFUEL);
      state.score += FUEL_TANK_SCORE;
      spawn(tankRect.x + tank.width / 2, tank.y + tank.height / 2, 'destroy');
      sound.play('fuelPickup');
      return;
    }
  }

  for (let j = 0; j < enemies.length; j++) {
    const enemy = enemies[j];
    if (!enemy.active) continue;
    const enemyRect = getEntityScreenRect(enemy, worldX);
    if (rectOverlap(projRect, enemyRect)) {
      proj.active = false;
      enemy.health -= 1;
      if (enemy.health <= 0) {
        enemy.active = false;
        state.score += resolveEnemyScore(enemy);
        spawn(enemyRect.x + enemy.width / 2, enemyRect.y + enemy.height / 2, 'destroy');
        sound.play('enemyExplosion');
      } else {
        spawn(enemyRect.x + enemy.width / 2, enemyRect.y + enemy.height / 2, particleType);
        sound.play('multiHit');
      }
      return;
    }
  }
}

function checkEnemyContactChopper(state) {
  if (!state.running) return;
  const chopper = state.chopper;
  if (chopper.immuneTimer > 0) return;
  const worldX = state.world.worldX;
  const chopRect = {
    x: chopper.x,
    y: chopper.y,
    width: chopper.width,
    height: chopper.height,
  };

  const CONTACT_TYPES = { fallingMine: true, greenMeteor: true, smartBomb: true };

  const enemies = state.enemies || [];
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy.active) continue;
    if (!CONTACT_TYPES[enemy.type]) continue;
    const enemyRect = getEntityScreenRect(enemy, worldX);
    if (rectOverlap(chopRect, enemyRect)) {
      if (enemy.type !== 'greenMeteor') {
        enemy.active = false;
      }
      sound.stopRotor();
      sound.play('chopperDeath');
      state.chopperDied = { x: chopper.x + chopper.width / 2, y: chopper.y + chopper.height / 2 };
      state.lives--;
      state.running = false;
      return;
    }
  }
}

function checkChopperBooty(state) {
  if (!state.running) return;
  const booty = state.booty;
  if (!booty || !booty.active || booty.collected || booty.extracted) return;

  const chopper = state.chopper;
  const worldX = state.world.worldX;
  const chopRect = {
    x: chopper.x,
    y: chopper.y,
    width: chopper.width,
    height: chopper.height,
  };
  const bootyRect = getEntityScreenRect(booty, worldX);
  if (rectOverlap(chopRect, bootyRect)) {
    booty.collected = true;
    sound.play('booty');
  }
}

function runCollisions(state, onParticle) {
  const world = state.world;
  const terrain = state.terrain;
  const vp = state.viewport;
  const spawn = onParticle || function() {};

  for (let i = 0; i < state.lasers.length; i++) {
    const laser = state.lasers[i];
    if (!laser.active) continue;

    const result = checkProjectileTerrain(laser, terrain, world, vp);
    if (result.hit) {
      laser.active = false;
      spawn(result.x, result.y, 'laser');
      continue;
    }

    const projRect = getProjectileScreenRect(laser, world.worldX);
    handleProjectileHit(laser, projRect, state, spawn, 'laser');
  }

  for (let i = 0; i < state.bombs.length; i++) {
    const bomb = state.bombs[i];
    if (!bomb.active) continue;

    const result = checkProjectileTerrain(bomb, terrain, world, vp);
    if (result.hit) {
      bomb.active = false;
      spawn(result.x, result.y, 'bomb');
      continue;
    }

    const projRect = getProjectileScreenRect(bomb, world.worldX);
    handleProjectileHit(bomb, projRect, state, spawn, 'bomb');
  }

  checkEnemyContactChopper(state);
  checkChopperBooty(state);
}

module.exports = {
  rectOverlap,
  checkProjectileTerrain,
  runCollisions,
  checkEnemyContactChopper,
  checkChopperBooty,
  resolveEnemyScore,
};

},{"./entities/enemies/gunBattery":11,"./entities/fueltank":19,"./entities/targets":21,"./sound":35,"./state":36,"./terrain":37}],5:[function(require,module,exports){
'use strict';

const sound = require('../sound');

const BOMB_MAX_ONSCREEN = 2;
const BOMB_GRAVITY = 300;
const BOMB_WIDTH = 6;
const BOMB_HEIGHT = 8;
const BOMB_LIFETIME = 4.0;
const BOMB_COLOR = '#888888';

function createBomb(worldX, y, vx) {
  return {
    worldX: worldX,
    y: y,
    vx: vx,
    vy: 0,
    width: BOMB_WIDTH,
    height: BOMB_HEIGHT,
    age: 0,
    active: true,
  };
}

function dropBomb(state) {
  let activeCount = 0;
  for (let k = 0; k < state.bombs.length; k++) {
    if (state.bombs[k].active) activeCount++;
  }
  if (activeCount >= BOMB_MAX_ONSCREEN) return;
  const chopper = state.chopper;
  const world = state.world;
  const bombWorldX = world.worldX + chopper.x + Math.floor(chopper.width / 2);
  const bombY = chopper.y + chopper.height;
  const vx = world.scrollSpeed + chopper.vx;
  state.bombs.push(createBomb(bombWorldX, bombY, vx));
  sound.play('bomb');
}

function updateBombs(state, dt) {
  const keyDown = state.keys['KeyX'] === true;
  if (keyDown && !state.bombKeyWasDown && state.running) {
    dropBomb(state);
  }
  state.bombKeyWasDown = keyDown;

  const vp = state.viewport;
  for (let i = 0; i < state.bombs.length; i++) {
    const bomb = state.bombs[i];
    if (!bomb.active) continue;
    bomb.vy += BOMB_GRAVITY * dt;
    bomb.worldX += bomb.vx * dt;
    bomb.y += bomb.vy * dt;
    bomb.age += dt;
    const screenX = bomb.worldX - state.world.worldX;
    if (bomb.age > BOMB_LIFETIME || screenX > vp.width || screenX + bomb.width < 0) {
      bomb.active = false;
    }
  }

  let w = 0;
  for (let r = 0; r < state.bombs.length; r++) {
    if (state.bombs[r].active) state.bombs[w++] = state.bombs[r];
  }
  state.bombs.length = w;
}

function renderBombs(ctx, state) {
  const world = state.world;
  for (let i = 0; i < state.bombs.length; i++) {
    const bomb = state.bombs[i];
    if (!bomb.active) continue;
    const sx = Math.floor(bomb.worldX - world.worldX);
    const sy = Math.floor(bomb.y);

    ctx.fillStyle = '#aaaaaa';
    ctx.fillRect(sx + 1, sy, 4, 2);

    ctx.fillStyle = '#888888';
    ctx.fillRect(sx, sy + 2, 6, 4);

    ctx.fillStyle = '#555555';
    ctx.fillRect(sx + 1, sy + 6, 4, 2);
  }
}

module.exports = {
  createBomb,
  dropBomb,
  updateBombs,
  renderBombs,
  BOMB_MAX_ONSCREEN,
  BOMB_GRAVITY,
  BOMB_WIDTH,
  BOMB_HEIGHT,
  BOMB_LIFETIME,
  BOMB_COLOR,
};

},{"../sound":35}],6:[function(require,module,exports){
'use strict';

var BOOTY_WIDTH = 20;
var BOOTY_HEIGHT = 12;
var BOOTY_COLOR = '#ffd700';

var BUILDING_WIDTH = 28;
var BUILDING_HEIGHT = 48;
var BUILDING_COLOR = '#555566';
var SIGN_HEIGHT = 6;
var SIGN_COLOR = '#ffaa00';

function createBooty(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: BOOTY_WIDTH,
    height: BOOTY_HEIGHT,
    active: true,
    collected: false,
    extracted: false,
    type: 'booty',
    originWorldX: worldX,
    originY: y,
  };
}

function renderBooty(ctx, state) {
  var booty = state.booty;
  if (!booty) return;

  var worldX = state.world.worldX;
  var vp = state.viewport;

  var bldWorldX = booty.originWorldX - BUILDING_WIDTH - 8;
  var bldScreenX = bldWorldX - worldX;

  if (bldScreenX + BUILDING_WIDTH >= 0 && bldScreenX <= vp.width) {
    var bldY = booty.originY + booty.height - BUILDING_HEIGHT;
    ctx.fillStyle = BUILDING_COLOR;
    ctx.fillRect(Math.floor(bldScreenX), Math.floor(bldY), BUILDING_WIDTH, BUILDING_HEIGHT);

    ctx.fillStyle = SIGN_COLOR;
    ctx.fillRect(Math.floor(bldScreenX), Math.floor(bldY - SIGN_HEIGHT), BUILDING_WIDTH, SIGN_HEIGHT);

    ctx.font = '5px monospace';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.fillText('BOOTY', Math.floor(bldScreenX + BUILDING_WIDTH / 2), Math.floor(bldY - 1));
    ctx.textAlign = 'left';
  }

  if (!booty.active || booty.collected) return;

  var screenX = booty.worldX - worldX;
  if (screenX + booty.width < 0 || screenX > vp.width) return;

  var flash = Math.floor(Date.now() / 200) % 2 === 0;
  ctx.fillStyle = flash ? BOOTY_COLOR : '#ffffff';
  ctx.fillRect(Math.floor(screenX), Math.floor(booty.y), booty.width, booty.height);
}

module.exports = {
  createBooty,
  renderBooty,
  BOOTY_WIDTH,
  BOOTY_HEIGHT,
  BOOTY_COLOR,
  BUILDING_WIDTH,
  BUILDING_HEIGHT,
  BUILDING_COLOR,
  SIGN_HEIGHT,
  SIGN_COLOR,
};

},{}],7:[function(require,module,exports){
'use strict';

const sound = require('../sound');
const { drawRect } = require('../renderer');
const { getSampledHeight, getSampledCeilingHeight } = require('../terrain');

const CHOPPER_WIDTH = 24;
const CHOPPER_HEIGHT = 12;
const CHOPPER_MIN_X = 20;

const ACCEL_UP = -600;
const ACCEL_DOWN = 600;
const ACCEL_RIGHT = 400;
const ACCEL_LEFT = -400;
const GRAVITY = 400;
const DRAG_Y = 300;
const DRAG_X = 250;
const MAX_SPEED_Y = 300;
const MAX_SPEED_X = 200;

const IMMUNE_DURATION = 2.0;
const AREA_TRANSITION_IMMUNE = 0.5;
const BLINK_RATE = 0.1;

function createChopper(overrides) {
  return Object.assign({
    x: 60,
    y: 80,
    vx: 0,
    vy: 0,
    width: CHOPPER_WIDTH,
    height: CHOPPER_HEIGHT,
    immuneTimer: 0,
  }, overrides || {});
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function updateChopper(state, dt) {
  const ship = state.chopper;
  const vp = state.viewport;
  const world = state.world;
  const terrain = state.terrain;

  if (!ship || !vp || !world || !terrain) return;

  if (ship.immuneTimer > 0) {
    ship.immuneTimer = Math.max(0, ship.immuneTimer - dt);
  }

  let ay = GRAVITY;
  const up = state.keys['ArrowUp'] || state.keys['KeyW'] || state.keys['Space'];
  const down = state.keys['ArrowDown'] || state.keys['KeyS'];
  if (up) ay += ACCEL_UP;
  if (down) ay += ACCEL_DOWN;

  ship.vy += ay * dt;

  if (!up && !down) {
    if (ship.vy > 0) {
      ship.vy = Math.max(0, ship.vy - DRAG_Y * dt);
    } else if (ship.vy < 0) {
      ship.vy = Math.min(0, ship.vy + DRAG_Y * dt);
    }
  }

  ship.vy = clamp(ship.vy, -MAX_SPEED_Y, MAX_SPEED_Y);
  ship.y += ship.vy * dt;

  const sampleX = world.worldX + ship.x + ship.width / 2;
  const terrainHeight = getSampledHeight(terrain, sampleX, vp.height);
  const groundY = vp.height - terrainHeight;
  const hardBottom = vp.height - world.groundHeight - ship.height;
  const bottomLimit = isNaN(groundY) ? hardBottom : Math.min(groundY - ship.height, hardBottom);

  let died = false;

  if (ship.y > bottomLimit) {
    const hitTerrain = !isNaN(groundY) && ship.y + ship.height > groundY;
    ship.y = bottomLimit;
    ship.vy = 0;
    if (hitTerrain && ship.immuneTimer <= 0) {
      sound.stopRotor();
      sound.play('chopperDeath');
      state.chopperDied = { x: ship.x + ship.width / 2, y: ship.y + ship.height / 2 };
      state.lives--;
      state.running = false;
      died = true;
    }
  }

  const ceilingHeight = getSampledCeilingHeight(terrain, sampleX, vp.height);
  if (ceilingHeight !== null) {
    const ceilingY = vp.height - ceilingHeight;
    if (ship.y < ceilingY) {
      ship.y = ceilingY;
      ship.vy = 0;
      if (!died && ship.immuneTimer <= 0) {
        sound.stopRotor();
        sound.play('chopperDeath');
        state.chopperDied = { x: ship.x + ship.width / 2, y: ship.y + ship.height / 2 };
        state.lives--;
        state.running = false;
      }
    }
  } else {
    const topLimit = 0;
    if (ship.y < topLimit) { ship.y = topLimit; ship.vy = 0; }
  }

  let ax = 0;
  const right = state.keys['ArrowRight'] || state.keys['KeyD'];
  const left = state.keys['ArrowLeft'] || state.keys['KeyA'];
  if (right) ax += ACCEL_RIGHT;
  if (left) ax += ACCEL_LEFT;

  ship.vx += ax * dt;

  if (!right && !left) {
    if (ship.vx > 0) {
      ship.vx = Math.max(0, ship.vx - DRAG_X * dt);
    } else if (ship.vx < 0) {
      ship.vx = Math.min(0, ship.vx + DRAG_X * dt);
    }
  }

  ship.vx = clamp(ship.vx, -MAX_SPEED_X, MAX_SPEED_X);

  world.worldX += ship.vx * dt;

  if (ship.vx < 0) {
    ship.x += ship.vx * dt * 0.3;
  }

  if (ship.x < CHOPPER_MIN_X) {
    ship.x = CHOPPER_MIN_X;
    if (ship.vx < 0) ship.vx = 0;
  }

  const rightAnchor = vp.width * 0.35;
  if (ship.x > rightAnchor) { ship.x = rightAnchor; }
}

const SPAWN_X = 60;
const SPAWN_CLEARANCE = 40;

function spawnChopperAboveTerrain(state) {
  const vp = state.viewport;
  const sampleX = SPAWN_X + state.world.worldX + state.chopper.width / 2;
  const terrainHeight = getSampledHeight(state.terrain, sampleX, vp.height);
  const groundY = vp.height - terrainHeight;
  const ceilingHeight = getSampledCeilingHeight(state.terrain, sampleX, vp.height);
  state.chopper.x = SPAWN_X;
  if (ceilingHeight !== null) {
    const ceilingY = vp.height - ceilingHeight;
    state.chopper.y = ceilingY + SPAWN_CLEARANCE;
  } else {
    state.chopper.y = groundY - state.chopper.height - SPAWN_CLEARANCE;
  }
  state.chopper.vx = 0;
  state.chopper.vy = 0;
  state.chopper.immuneTimer = IMMUNE_DURATION;
  sound.playRotor();
}

function renderChopper(ctx, state) {
  const ship = state.chopper;
  if (!ship) return;

  if (ship.immuneTimer > 0) {
    const blinkOff = Math.floor(ship.immuneTimer / BLINK_RATE) % 2 === 1;
    if (blinkOff) return;
  }

  const x = Math.floor(ship.x);
  const y = Math.floor(ship.y);

  drawRect(ctx, x - 5, y + 1, 34, 2, '#cccccc');
  drawRect(ctx, x + 10, y + 2, 4, 1, '#888888');

  drawRect(ctx, x, y + 3, 16, 7, '#dddddd');
  drawRect(ctx, x + 4, y + 3, 8, 6, '#88ddff');
  drawRect(ctx, x + 4, y + 3, 8, 1, '#aaeeff');

  drawRect(ctx, x + 15, y + 6, 9, 4, '#bbbbbb');

  drawRect(ctx, x + 22, y + 5, 2, 8, '#999999');

  drawRect(ctx, x + 3, y + 10, 4, 1, '#666666');
  drawRect(ctx, x + 13, y + 10, 4, 1, '#666666');
}

module.exports = {
  createChopper,
  updateChopper,
  renderChopper,
  spawnChopperAboveTerrain,
  SPAWN_CLEARANCE,
  CHOPPER_WIDTH,
  CHOPPER_HEIGHT,
  CHOPPER_MIN_X,
  ACCEL_UP,
  ACCEL_DOWN,
  ACCEL_RIGHT,
  ACCEL_LEFT,
  GRAVITY,
  DRAG_Y,
  DRAG_X,
  MAX_SPEED_Y,
  MAX_SPEED_X,
  IMMUNE_DURATION,
  AREA_TRANSITION_IMMUNE,
  BLINK_RATE,
};

},{"../renderer":30,"../sound":35,"../terrain":37}],8:[function(require,module,exports){
'use strict';

const { getSampledHeight } = require('../../terrain');

const MINE_WIDTH = 8;
const MINE_HEIGHT = 8;
const MINE_COLOR = '#ffff00';
const MINE_SCORE = 30;
const MINE_SPEED = 60;

function createFallingMine(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: MINE_WIDTH,
    height: MINE_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'fallingMine',
    score: MINE_SCORE,
  };
}

function updateFallingMine(enemy, state, dt) {
  enemy.y += MINE_SPEED * dt;

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;

  if (screenX + enemy.width < 0 || screenX > vp.width) {
    enemy.active = false;
    return;
  }

  const terrainH = getSampledHeight(state.terrain, enemy.worldX + enemy.width / 2, vp.height);
  const floorY = vp.height - terrainH;
  if (enemy.y + enemy.height >= floorY) {
    enemy.active = false;
    return;
  }

  if (enemy.y > vp.height) {
    enemy.active = false;
  }
}

function renderFallingMine(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#ddaa00';
  ctx.fillRect(sx + 2, sy, 4, 8);
  ctx.fillRect(sx, sy + 2, 8, 4);

  ctx.fillStyle = '#ffcc00';
  ctx.fillRect(sx + 2, sy + 2, 4, 4);

  ctx.fillStyle = '#ffff66';
  ctx.fillRect(sx + 3, sy, 2, 1);
  ctx.fillRect(sx + 3, sy + 7, 2, 1);
  ctx.fillRect(sx, sy + 3, 1, 2);
  ctx.fillRect(sx + 7, sy + 3, 1, 2);
}

module.exports = {
  createFallingMine,
  updateFallingMine,
  renderFallingMine,
  MINE_WIDTH,
  MINE_HEIGHT,
  MINE_COLOR,
  MINE_SCORE,
  MINE_SPEED,
};

},{"../../terrain":37}],9:[function(require,module,exports){
'use strict';

const GREEN_METEOR_WIDTH = 14;
const GREEN_METEOR_HEIGHT = 14;
const GREEN_METEOR_COLOR = '#00ff44';
const GREEN_METEOR_SCORE = 300;
const GREEN_METEOR_HP = 5;
const GREEN_METEOR_AHEAD = 200;

function createGreenMeteor(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: GREEN_METEOR_WIDTH,
    height: GREEN_METEOR_HEIGHT,
    health: GREEN_METEOR_HP,
    maxHealth: GREEN_METEOR_HP,
    active: true,
    type: 'greenMeteor',
    score: GREEN_METEOR_SCORE,
  };
}

function updateGreenMeteor(enemy, state, dt) {
  const world = state.world;
  const chopper = state.chopper;

  enemy.worldX = world.worldX + chopper.x + GREEN_METEOR_AHEAD;
  enemy.y = chopper.y + Math.floor(chopper.height / 2) - Math.floor(enemy.height / 2);

  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;
  if (screenX > vp.width) {
    enemy.active = false;
  }
}

function renderGreenMeteor(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  ctx.fillStyle = GREEN_METEOR_COLOR;
  ctx.fillRect(Math.floor(screenX), Math.floor(enemy.y), enemy.width, enemy.height);
  ctx.fillStyle = '#88ff88';
  ctx.fillRect(Math.floor(screenX) + 3, Math.floor(enemy.y) + 3, 4, 4);
}

module.exports = {
  createGreenMeteor,
  updateGreenMeteor,
  renderGreenMeteor,
  GREEN_METEOR_WIDTH,
  GREEN_METEOR_HEIGHT,
  GREEN_METEOR_COLOR,
  GREEN_METEOR_SCORE,
  GREEN_METEOR_HP,
  GREEN_METEOR_AHEAD,
};

},{}],10:[function(require,module,exports){
'use strict';

const sound = require('../../sound');
const { createEnemyProjectile } = require('../enemyProjectile');

const GROUND_ROCKET_WIDTH = 4;
const GROUND_ROCKET_HEIGHT = 10;
const GROUND_ROCKET_COLOR = '#dddddd';
const GROUND_ROCKET_SCORE_SLOW = 50;
const GROUND_ROCKET_SCORE_FAST = 75;
const GROUND_ROCKET_PROJ_SPEED = 200;
const GROUND_ROCKET_PROJ_WIDTH = 3;
const GROUND_ROCKET_PROJ_HEIGHT = 8;
const SLOW_RELOAD = 3.0;
const FAST_RELOAD = 1.0;
const FIRE_RANGE_X = 40;

function createGroundRocket(worldX, y, variant, canFire) {
  const v = variant === 'fast' ? 'fast' : 'slow';
  return {
    worldX: worldX,
    y: y,
    width: GROUND_ROCKET_WIDTH,
    height: GROUND_ROCKET_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'groundRocket',
    variant: v,
    score: v === 'fast' ? GROUND_ROCKET_SCORE_FAST : GROUND_ROCKET_SCORE_SLOW,
    cooldown: 0,
    reload: v === 'fast' ? FAST_RELOAD : SLOW_RELOAD,
    canFire: canFire !== false,
  };
}

function updateGroundRocket(enemy, state, dt) {
  enemy.cooldown = Math.max(0, enemy.cooldown - dt);

  if (enemy.cooldown > 0 || !state.running || enemy.canFire === false) return;

  const world = state.world;
  const chopper = state.chopper;
  const enemyScreenX = enemy.worldX - world.worldX;
  const chopScreenX = chopper.x;

  if (Math.abs(enemyScreenX - chopScreenX) <= FIRE_RANGE_X) {
    const projWorldX = enemy.worldX + Math.floor(enemy.width / 2) - Math.floor(GROUND_ROCKET_PROJ_WIDTH / 2);
    const projY = enemy.y - GROUND_ROCKET_PROJ_HEIGHT;
    state.enemyProjectiles.push(createEnemyProjectile(projWorldX, projY, 0, -GROUND_ROCKET_PROJ_SPEED));
    sound.play('groundFire');
    enemy.cooldown = enemy.reload;
  }
}

function renderGroundRocket(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx + 1, sy, 2, 2);

  ctx.fillStyle = '#dddddd';
  ctx.fillRect(sx, sy + 2, 4, 6);

  ctx.fillStyle = '#ffaa00';
  ctx.fillRect(sx, sy + 8, 2, 2);
  ctx.fillRect(sx + 2, sy + 8, 2, 2);
}

module.exports = {
  createGroundRocket,
  updateGroundRocket,
  renderGroundRocket,
  GROUND_ROCKET_WIDTH,
  GROUND_ROCKET_HEIGHT,
  GROUND_ROCKET_COLOR,
  GROUND_ROCKET_SCORE_SLOW,
  GROUND_ROCKET_SCORE_FAST,
  GROUND_ROCKET_PROJ_SPEED,
  SLOW_RELOAD,
  FAST_RELOAD,
  FIRE_RANGE_X,
};

},{"../../sound":35,"../enemyProjectile":18}],11:[function(require,module,exports){
'use strict';

const sound = require('../../sound');
const { createEnemyProjectile } = require('../enemyProjectile');

const GUN_WIDTH = 16;
const GUN_HEIGHT = 12;
const GUN_COLOR = '#aaaaaa';
const GUN_HP = 4;
const GUN_FIRE_COOLDOWN = 2.0;
const GUN_FIRE_RANGE_X = 80;
const GUN_PROJ_SPEED = 200;
const GUN_PROJ_WIDTH = 3;
const GUN_PROJ_HEIGHT = 7;
const MYSTERY_SCORES = [250, 500, 750, 1000];

function pickMysteryScore() {
  return MYSTERY_SCORES[Math.floor(Math.random() * MYSTERY_SCORES.length)];
}

function createGunBattery(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: GUN_WIDTH,
    height: GUN_HEIGHT,
    health: GUN_HP,
    maxHealth: GUN_HP,
    active: true,
    type: 'gunBattery',
    score: null,
    cooldown: 0,
  };
}

function updateGunBattery(enemy, state, dt) {
  enemy.cooldown = Math.max(0, enemy.cooldown - dt);

  if (!state.running || enemy.cooldown > 0) return;

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;

  if (screenX + enemy.width < 0 || screenX > vp.width) return;

  const chopper = state.chopper;
  const chopScreenX = chopper.x;
  if (Math.abs(screenX - chopScreenX) <= GUN_FIRE_RANGE_X) {
    const projWorldX = enemy.worldX + Math.floor(enemy.width / 2) - Math.floor(GUN_PROJ_WIDTH / 2);
    const projY = enemy.y - GUN_PROJ_HEIGHT;
    state.enemyProjectiles.push(createEnemyProjectile(projWorldX, projY, 0, -GUN_PROJ_SPEED));
    sound.play('groundFire');
    enemy.cooldown = GUN_FIRE_COOLDOWN;
  }
}

function renderGunBattery(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#888888';
  ctx.fillRect(sx, sy + 4, 16, 8);

  ctx.fillStyle = '#aaaaaa';
  ctx.fillRect(sx + 2, sy + 2, 10, 4);

  ctx.fillStyle = '#444444';
  ctx.fillRect(sx + 3, sy + 3, 3, 2);

  ctx.fillStyle = '#cccccc';
  ctx.fillRect(sx + 11, sy, 3, 6);

  ctx.fillStyle = '#eeeeee';
  ctx.fillRect(sx + 12, sy - 1, 2, 2);
}

module.exports = {
  createGunBattery,
  updateGunBattery,
  renderGunBattery,
  pickMysteryScore,
  GUN_WIDTH,
  GUN_HEIGHT,
  GUN_COLOR,
  GUN_HP,
  GUN_FIRE_COOLDOWN,
  GUN_FIRE_RANGE_X,
  GUN_PROJ_SPEED,
  MYSTERY_SCORES,
};

},{"../../sound":35,"../enemyProjectile":18}],12:[function(require,module,exports){
'use strict';

const { createGroundRocket, updateGroundRocket, renderGroundRocket } = require('./groundRocket');
const { createSidewinder, updateSidewinder, renderSidewinder } = require('./sidewinder');
const { createUfo, updateUfo, renderUfo } = require('./ufo');
const { createFallingMine, updateFallingMine, renderFallingMine } = require('./fallingMine');
const { createRovingTank, updateRovingTank, renderRovingTank } = require('./rovingTank');
const { createGunBattery, updateGunBattery, renderGunBattery } = require('./gunBattery');
const { createGreenMeteor, updateGreenMeteor, renderGreenMeteor } = require('./greenMeteor');
const { createSmartBomb, updateSmartBomb, renderSmartBomb } = require('./smartBomb');
const { createMeteor, updateMeteor, renderMeteor } = require('./meteor');

const UPDATE_DISPATCH = {
  groundRocket: updateGroundRocket,
  sidewinder: updateSidewinder,
  ufo: updateUfo,
  fallingMine: updateFallingMine,
  rovingTank: updateRovingTank,
  gunBattery: updateGunBattery,
  greenMeteor: updateGreenMeteor,
  smartBomb: updateSmartBomb,
  meteor: updateMeteor,
};

const RENDER_DISPATCH = {
  groundRocket: renderGroundRocket,
  sidewinder: renderSidewinder,
  ufo: renderUfo,
  fallingMine: renderFallingMine,
  rovingTank: renderRovingTank,
  gunBattery: renderGunBattery,
  greenMeteor: renderGreenMeteor,
  smartBomb: renderSmartBomb,
  meteor: renderMeteor,
};

function updateEnemies(state, dt) {
  const enemies = state.enemies;
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy.active) continue;
    const fn = UPDATE_DISPATCH[enemy.type];
    if (fn) fn(enemy, state, dt);
  }

  let w = 0;
  for (let r = 0; r < enemies.length; r++) {
    if (enemies[r].active) enemies[w++] = enemies[r];
  }
  enemies.length = w;
}

function renderEnemies(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  const enemies = state.enemies;
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy.active) continue;
    const fn = RENDER_DISPATCH[enemy.type];
    if (fn) fn(ctx, enemy, world.worldX, vp);
  }
}

module.exports = {
  updateEnemies,
  renderEnemies,
  createGroundRocket,
  createSidewinder,
  createUfo,
  createFallingMine,
  createRovingTank,
  createGunBattery,
  createGreenMeteor,
  createSmartBomb,
  createMeteor,
};

},{"./fallingMine":8,"./greenMeteor":9,"./groundRocket":10,"./gunBattery":11,"./meteor":13,"./rovingTank":14,"./sidewinder":15,"./smartBomb":16,"./ufo":17}],13:[function(require,module,exports){
'use strict';

const METEOR_WIDTH = 10;
const METEOR_HEIGHT = 10;
const METEOR_COLOR = '#ff6600';
const METEOR_SCORE = 150;
const METEOR_VX = -60;
const METEOR_VY = 90;

function createMeteor(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: METEOR_WIDTH,
    height: METEOR_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'meteor',
    score: METEOR_SCORE,
  };
}

function updateMeteor(enemy, state, dt) {
  enemy.worldX += METEOR_VX * dt;
  enemy.y += METEOR_VY * dt;

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;

  if (screenX + enemy.width < 0 || enemy.y > vp.height) {
    enemy.active = false;
  }
}

function renderMeteor(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#cc2200';
  ctx.fillRect(sx + 2, sy, 6, 10);
  ctx.fillRect(sx, sy + 2, 10, 6);

  ctx.fillStyle = '#ff4400';
  ctx.fillRect(sx + 2, sy + 2, 6, 6);

  ctx.fillStyle = '#ffaa00';
  ctx.fillRect(sx + 3, sy + 3, 4, 4);

  ctx.fillStyle = '#ffee88';
  ctx.fillRect(sx + 4, sy + 4, 2, 2);
}

module.exports = {
  createMeteor,
  updateMeteor,
  renderMeteor,
  METEOR_WIDTH,
  METEOR_HEIGHT,
  METEOR_COLOR,
  METEOR_SCORE,
  METEOR_VX,
  METEOR_VY,
};

},{}],14:[function(require,module,exports){
'use strict';

const sound = require('../../sound');
const { createEnemyProjectile } = require('../enemyProjectile');

const TANK_WIDTH = 20;
const TANK_HEIGHT = 10;
const TANK_COLOR = '#558800';
const TANK_SCORE = 200;
const TANK_HP = 3;
const TANK_SPEED = 40;
const TANK_FIRE_COOLDOWN = 0.8;
const TANK_FIRE_RANGE_X = 60;
const TANK_PROJ_SPEED = 180;
const TANK_PROJ_WIDTH = 3;
const TANK_PROJ_HEIGHT = 7;

function createRovingTank(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: TANK_WIDTH,
    height: TANK_HEIGHT,
    health: TANK_HP,
    maxHealth: TANK_HP,
    active: true,
    type: 'rovingTank',
    score: TANK_SCORE,
    cooldown: 0,
    canFire: true,
  };
}

function updateRovingTank(enemy, state, dt) {
  enemy.worldX -= TANK_SPEED * dt;
  enemy.cooldown = Math.max(0, enemy.cooldown - dt);

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;

  if (screenX + enemy.width < 0) {
    enemy.active = false;
    return;
  }

  if (!state.running || enemy.cooldown > 0 || enemy.canFire === false) return;

  const chopper = state.chopper;
  const chopScreenX = chopper.x;
  if (Math.abs(screenX - chopScreenX) <= TANK_FIRE_RANGE_X) {
    const projWorldX = enemy.worldX + Math.floor(enemy.width / 2) - Math.floor(TANK_PROJ_WIDTH / 2);
    const projY = enemy.y - TANK_PROJ_HEIGHT;
    state.enemyProjectiles.push(createEnemyProjectile(projWorldX, projY, 0, -TANK_PROJ_SPEED));
    sound.play('groundFire');
    enemy.cooldown = TANK_FIRE_COOLDOWN;
  }
}

function renderRovingTank(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#333300';
  ctx.fillRect(sx, sy + 7, 4, 3);
  ctx.fillRect(sx + 16, sy + 7, 4, 3);

  ctx.fillStyle = '#558800';
  ctx.fillRect(sx + 1, sy + 4, 18, 6);

  ctx.fillStyle = '#669900';
  ctx.fillRect(sx + 5, sy + 2, 9, 4);

  ctx.fillStyle = '#88aa00';
  ctx.fillRect(sx + 13, sy + 1, 7, 2);

  ctx.fillStyle = '#aaccaa';
  ctx.fillRect(sx + 6, sy + 2, 2, 2);
}

module.exports = {
  createRovingTank,
  updateRovingTank,
  renderRovingTank,
  TANK_WIDTH,
  TANK_HEIGHT,
  TANK_COLOR,
  TANK_SCORE,
  TANK_HP,
  TANK_SPEED,
  TANK_FIRE_COOLDOWN,
  TANK_FIRE_RANGE_X,
  TANK_PROJ_SPEED,
};

},{"../../sound":35,"../enemyProjectile":18}],15:[function(require,module,exports){
'use strict';

const SIDEWINDER_WIDTH = 10;
const SIDEWINDER_HEIGHT = 5;
const SIDEWINDER_COLOR = '#ff00ff';
const SIDEWINDER_SCORE = 150;
const SIDEWINDER_SPEED = 180;
const SIDEWINDER_APEX = 80;

function createSidewinder(worldX, y, targetWorldX, targetY) {
  const dx = targetWorldX - worldX;
  const dy = targetY - y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const totalTime = dist / SIDEWINDER_SPEED;

  return {
    worldX: worldX,
    y: y,
    width: SIDEWINDER_WIDTH,
    height: SIDEWINDER_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'sidewinder',
    score: SIDEWINDER_SCORE,
    startX: worldX,
    startY: y,
    targetWorldX: targetWorldX,
    targetY: targetY,
    totalTime: totalTime,
    age: 0,
  };
}

function updateSidewinder(enemy, state, dt) {
  enemy.age += dt;
  const t = Math.min(1, enemy.age / enemy.totalTime);

  const linearX = enemy.startX + (enemy.targetWorldX - enemy.startX) * t;
  const linearY = enemy.startY + (enemy.targetY - enemy.startY) * t;
  const parabola = -4 * SIDEWINDER_APEX * t * (t - 1);

  enemy.worldX = linearX;
  enemy.y = linearY - parabola;

  if (t >= 1) {
    enemy.active = false;
    return;
  }

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) {
    enemy.active = false;
  }
}

function renderSidewinder(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#aaaaaa';
  ctx.fillRect(sx, sy, 2, 2);
  ctx.fillRect(sx, sy + 3, 2, 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx + 2, sy + 1, 6, 3);

  ctx.fillStyle = '#ffff88';
  ctx.fillRect(sx + 8, sy + 1, 2, 3);
}

module.exports = {
  createSidewinder,
  updateSidewinder,
  renderSidewinder,
  SIDEWINDER_WIDTH,
  SIDEWINDER_HEIGHT,
  SIDEWINDER_COLOR,
  SIDEWINDER_SCORE,
  SIDEWINDER_SPEED,
  SIDEWINDER_APEX,
};

},{}],16:[function(require,module,exports){
'use strict';

const SMART_BOMB_WIDTH = 10;
const SMART_BOMB_HEIGHT = 10;
const SMART_BOMB_COLOR = '#ff44ff';
const SMART_BOMB_SCORE = 100;
const SMART_BOMB_HP = 1;
const SMART_BOMB_SPEED = 100;

function createSmartBomb(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: SMART_BOMB_WIDTH,
    height: SMART_BOMB_HEIGHT,
    health: SMART_BOMB_HP,
    maxHealth: SMART_BOMB_HP,
    active: true,
    type: 'smartBomb',
    score: SMART_BOMB_SCORE,
  };
}

function updateSmartBomb(enemy, state, dt) {
  enemy.worldX -= SMART_BOMB_SPEED * dt;

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;
  if (screenX + enemy.width < 0) {
    enemy.active = false;
  }
}

function renderSmartBomb(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#880088';
  ctx.fillRect(sx + 2, sy, 6, 10);
  ctx.fillRect(sx, sy + 2, 10, 6);

  ctx.fillStyle = '#dd00dd';
  ctx.fillRect(sx + 2, sy + 2, 6, 6);

  ctx.fillStyle = '#ff44ff';
  ctx.fillRect(sx + 3, sy + 3, 4, 4);

  ctx.fillStyle = '#ffaaff';
  ctx.fillRect(sx + 4, sy + 4, 2, 2);
}

module.exports = {
  createSmartBomb,
  updateSmartBomb,
  renderSmartBomb,
  SMART_BOMB_WIDTH,
  SMART_BOMB_HEIGHT,
  SMART_BOMB_COLOR,
  SMART_BOMB_SCORE,
  SMART_BOMB_HP,
  SMART_BOMB_SPEED,
};

},{}],17:[function(require,module,exports){
'use strict';

const UFO_WIDTH = 28;
const UFO_HEIGHT = 12;
const UFO_COLOR = '#00ffff';
const UFO_SCORE = 200;
const UFO_HP = 2;
const UFO_SPEED = 80;

function createUfo(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: UFO_WIDTH,
    height: UFO_HEIGHT,
    health: UFO_HP,
    maxHealth: UFO_HP,
    active: true,
    type: 'ufo',
    score: UFO_SCORE,
  };
}

function updateUfo(enemy, state, dt) {
  enemy.worldX -= UFO_SPEED * dt;

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;
  if (screenX + enemy.width < 0) {
    enemy.active = false;
  }
}

function renderUfo(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#008888';
  ctx.fillRect(sx + 2, sy + 8, 24, 4);

  ctx.fillStyle = '#00cccc';
  ctx.fillRect(sx, sy + 5, 28, 5);

  ctx.fillStyle = '#00ffff';
  ctx.fillRect(sx + 4, sy + 3, 20, 4);

  ctx.fillStyle = '#88ffff';
  ctx.fillRect(sx + 8, sy, 12, 4);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx + 10, sy + 1, 4, 2);

  ctx.fillStyle = '#004444';
  ctx.fillRect(sx + 5, sy + 6, 4, 2);
  ctx.fillRect(sx + 12, sy + 6, 4, 2);
  ctx.fillRect(sx + 19, sy + 6, 4, 2);
}

module.exports = {
  createUfo,
  updateUfo,
  renderUfo,
  UFO_WIDTH,
  UFO_HEIGHT,
  UFO_COLOR,
  UFO_SCORE,
  UFO_HP,
  UFO_SPEED,
};

},{}],18:[function(require,module,exports){
'use strict';

const sound = require('../sound');
const { getSampledHeight } = require('../terrain');

const ENEMY_PROJ_WIDTH = 4;
const ENEMY_PROJ_HEIGHT = 8;
const ENEMY_PROJ_COLOR = '#ff4444';

function createEnemyProjectile(worldX, y, vx, vy) {
  return {
    worldX: worldX,
    y: y,
    vx: vx,
    vy: vy,
    width: ENEMY_PROJ_WIDTH,
    height: ENEMY_PROJ_HEIGHT,
    active: true,
    type: 'enemyProjectile',
  };
}

function updateEnemyProjectiles(state, dt) {
  const vp = state.viewport;
  const world = state.world;
  const terrain = state.terrain;
  const chopper = state.chopper;

  for (let i = 0; i < state.enemyProjectiles.length; i++) {
    const p = state.enemyProjectiles[i];
    if (!p.active) continue;

    p.worldX += p.vx * dt;
    p.y += p.vy * dt;

    const screenX = p.worldX - world.worldX;

    if (screenX + p.width < 0 || screenX > vp.width || p.y < 0 || p.y > vp.height) {
      p.active = false;
      continue;
    }

    const terrainH = getSampledHeight(terrain, p.worldX + p.width / 2, vp.height);
    const floorY = vp.height - terrainH;
    if (p.y + p.height >= floorY) {
      p.active = false;
      continue;
    }

    if (chopper && state.running && chopper.immuneTimer <= 0) {
      const chopScreenX = chopper.x;
      const projScreenX = screenX;
      if (
        projScreenX < chopScreenX + chopper.width &&
        projScreenX + p.width > chopScreenX &&
        p.y < chopper.y + chopper.height &&
        p.y + p.height > chopper.y
      ) {
        p.active = false;
        sound.stopRotor();
        sound.play('chopperDeath');
        state.chopperDied = { x: chopper.x + chopper.width / 2, y: chopper.y + chopper.height / 2 };
        state.lives--;
        state.running = false;
      }
    }
  }

  let w = 0;
  for (let r = 0; r < state.enemyProjectiles.length; r++) {
    if (state.enemyProjectiles[r].active) state.enemyProjectiles[w++] = state.enemyProjectiles[r];
  }
  state.enemyProjectiles.length = w;
}

function renderEnemyProjectiles(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  for (let i = 0; i < state.enemyProjectiles.length; i++) {
    const p = state.enemyProjectiles[i];
    if (!p.active) continue;
    const screenX = p.worldX - world.worldX;
    if (screenX + p.width < 0 || screenX > vp.width) continue;
    ctx.fillStyle = ENEMY_PROJ_COLOR;
    ctx.fillRect(Math.floor(screenX), Math.floor(p.y), p.width, p.height);
  }
}

module.exports = {
  createEnemyProjectile,
  updateEnemyProjectiles,
  renderEnemyProjectiles,
  ENEMY_PROJ_WIDTH,
  ENEMY_PROJ_HEIGHT,
  ENEMY_PROJ_COLOR,
};

},{"../sound":35,"../terrain":37}],19:[function(require,module,exports){
'use strict';

const FUEL_TANK_WIDTH = 16;
const FUEL_TANK_HEIGHT = 14;
const FUEL_TANK_COLOR = '#ff4400';
const FUEL_TANK_REFUEL = 3000;
const FUEL_TANK_SCORE = 50;

function createFuelTank(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: FUEL_TANK_WIDTH,
    height: FUEL_TANK_HEIGHT,
    active: true,
    type: 'fueltank',
  };
}

function createFuelTanks(count, spacing, terrain, world, viewport) {
  const tanks = [];
  const vh = viewport ? viewport.height : 400;
  const interval = spacing || 2250;
  const { getTerrainHeightAt } = require('../terrain');
  const seed = (terrain && terrain.seed) || 0;
  for (let i = 0; i < count; i++) {
    const jitter = Math.floor(Math.abs(Math.sin(seed * 13 + i * 5.3) * interval * 0.6));
    const worldX = interval + i * interval + jitter;
    const terrainH = terrain ? getTerrainHeightAt(terrain, worldX, vh) : 60;
    const groundY = vh - terrainH;
    const y = groundY - FUEL_TANK_HEIGHT;
    tanks.push(createFuelTank(worldX, y));
  }
  return tanks;
}

function updateFuelTanks(state, dt) {
  let w = 0;
  for (let r = 0; r < state.fuelTanks.length; r++) {
    if (state.fuelTanks[r].active) state.fuelTanks[w++] = state.fuelTanks[r];
  }
  state.fuelTanks.length = w;
}

function renderFuelTanks(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  for (let i = 0; i < state.fuelTanks.length; i++) {
    const tank = state.fuelTanks[i];
    if (!tank.active) continue;
    const sx = Math.floor(tank.worldX - world.worldX);
    if (sx + tank.width < 0 || sx > vp.width) continue;
    const sy = Math.floor(tank.y);

    ctx.fillStyle = '#cc3300';
    ctx.fillRect(sx + 1, sy, 14, 2);

    ctx.fillStyle = '#ff4400';
    ctx.fillRect(sx, sy + 2, 16, 4);

    ctx.fillStyle = '#aa2200';
    ctx.fillRect(sx, sy + 6, 16, 2);

    ctx.fillStyle = '#ff4400';
    ctx.fillRect(sx, sy + 8, 16, 3);

    ctx.fillStyle = '#cc3300';
    ctx.fillRect(sx + 1, sy + 11, 14, 2);

    ctx.fillStyle = '#ff6633';
    ctx.fillRect(sx + 2, sy + 3, 3, 2);
  }
}

module.exports = {
  createFuelTank,
  createFuelTanks,
  updateFuelTanks,
  renderFuelTanks,
  FUEL_TANK_WIDTH,
  FUEL_TANK_HEIGHT,
  FUEL_TANK_COLOR,
  FUEL_TANK_REFUEL,
  FUEL_TANK_SCORE,
};

},{"../terrain":37}],20:[function(require,module,exports){
'use strict';

const sound = require('../sound');

const LASER_SPEED = 800;
const LASER_WIDTH = 12;
const LASER_HEIGHT = 2;
const LASER_COOLDOWN = 0.25;
const LASER_LIFETIME = 2.0;
const LASER_COLOR = '#ffffaa';

function createLaser(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    vx: LASER_SPEED,
    width: LASER_WIDTH,
    height: LASER_HEIGHT,
    age: 0,
    active: true,
  };
}

function fireLaser(state) {
  if (state.laserCooldown > 0) return;
  if (!state.running) return;
  const chopper = state.chopper;
  const world = state.world;
  const laserWorldX = world.worldX + chopper.x + chopper.width;
  const laserY = chopper.y + Math.floor(chopper.height / 2) - Math.floor(LASER_HEIGHT / 2);
  state.lasers.push(createLaser(laserWorldX, laserY));
  state.laserCooldown = LASER_COOLDOWN;
  sound.play('laser');
}

function updateLasers(state, dt) {
  state.laserCooldown = Math.max(0, state.laserCooldown - dt);

  if (state.keys['KeyZ']) {
    fireLaser(state);
  }

  const vp = state.viewport;
  for (let i = 0; i < state.lasers.length; i++) {
    const laser = state.lasers[i];
    if (!laser.active) continue;
    laser.worldX += laser.vx * dt;
    laser.age += dt;
    const screenX = laser.worldX - state.world.worldX;
    if (laser.age > LASER_LIFETIME || screenX > vp.width || screenX + laser.width < 0) {
      laser.active = false;
    }
  }

  let w = 0;
  for (let r = 0; r < state.lasers.length; r++) {
    if (state.lasers[r].active) state.lasers[w++] = state.lasers[r];
  }
  state.lasers.length = w;
}

function renderLasers(ctx, state) {
  const world = state.world;
  for (let i = 0; i < state.lasers.length; i++) {
    const laser = state.lasers[i];
    if (!laser.active) continue;
    const sx = Math.floor(laser.worldX - world.worldX);
    const sy = Math.floor(laser.y);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, 4, laser.height);
    ctx.fillStyle = LASER_COLOR;
    ctx.fillRect(sx + 4, sy, laser.width - 4, laser.height);
  }
}

module.exports = {
  createLaser,
  fireLaser,
  updateLasers,
  renderLasers,
  LASER_SPEED,
  LASER_WIDTH,
  LASER_HEIGHT,
  LASER_COOLDOWN,
  LASER_LIFETIME,
  LASER_COLOR,
};

},{"../sound":35}],21:[function(require,module,exports){
'use strict';

const TARGET_WIDTH = 20;
const TARGET_HEIGHT = 16;
const TARGET_COLOR = '#ff2222';
const TARGET_SCORE = 100;

function createTarget(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: TARGET_WIDTH,
    height: TARGET_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'target',
  };
}

function createTargets(count, spacing, terrain, world, viewport) {
  const targets = [];
  const vh = viewport ? viewport.height : 400;
  const interval = spacing || 1500;
  const { getTerrainHeightAt } = require('../terrain');
  const seed = (terrain && terrain.seed) || 0;
  for (let i = 0; i < count; i++) {
    const jitter = Math.floor(Math.abs(Math.sin(seed * 7 + i * 3.7) * interval * 0.6));
    const worldX = interval + i * interval + jitter;
    const terrainH = terrain ? getTerrainHeightAt(terrain, worldX, vh) : 60;
    const groundY = vh - terrainH;
    const y = groundY - TARGET_HEIGHT;
    targets.push(createTarget(worldX, y));
  }
  return targets;
}

function updateTargets(state, dt) {
  let w = 0;
  for (let r = 0; r < state.targets.length; r++) {
    if (state.targets[r].active) state.targets[w++] = state.targets[r];
  }
  state.targets.length = w;
}

function renderTargets(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  for (let i = 0; i < state.targets.length; i++) {
    const target = state.targets[i];
    if (!target.active) continue;
    const screenX = target.worldX - world.worldX;
    if (screenX + target.width < 0 || screenX > vp.width) continue;
    ctx.fillStyle = TARGET_COLOR;
    ctx.fillRect(Math.floor(screenX), Math.floor(target.y), target.width, target.height);
  }
}

module.exports = {
  createTarget,
  createTargets,
  updateTargets,
  renderTargets,
  TARGET_WIDTH,
  TARGET_HEIGHT,
  TARGET_COLOR,
  TARGET_SCORE,
};

},{"../terrain":37}],22:[function(require,module,exports){
'use strict';

const TARGET_FPS = 60;
const FRAME_MS = 1000 / TARGET_FPS;

function createGame(canvas, state, sceneManager) {
  const ctx = canvas.getContext('2d');
  let intervalId = null;
  let lastTime = null;

  function tick() {
    const now = Date.now();
    const dt = lastTime !== null ? (now - lastTime) / 1000 : 0;
    lastTime = now;
    sceneManager.update(state, dt);
    sceneManager.render(ctx, state);
  }

  function start() {
    if (intervalId !== null) return;
    state.running = true;
    lastTime = null;
    intervalId = setInterval(tick, FRAME_MS);
  }

  function stop() {
    if (intervalId === null) return;
    clearInterval(intervalId);
    intervalId = null;
    state.running = false;
  }

  function isRunning() {
    return intervalId !== null;
  }

  return { start, stop, tick, isRunning };
}

module.exports = { createGame, TARGET_FPS, FRAME_MS };

},{}],23:[function(require,module,exports){
'use strict';

var HS_KEY = 'superCobra_highScore';

function loadHighScore() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    var val = localStorage.getItem(HS_KEY);
    if (val === null) return 0;
    var n = parseInt(val, 10);
    return isNaN(n) ? 0 : n;
  } catch (e) {
    return 0;
  }
}

function saveHighScore(score) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(HS_KEY, String(score));
  } catch (e) {}
}

module.exports = { loadHighScore, saveHighScore, HS_KEY };

},{}],24:[function(require,module,exports){
'use strict';

var GAUGE_X = 50;
var GAUGE_Y = 48;
var GAUGE_W = 120;
var GAUGE_H = 8;
var INITIAL_FUEL = require('./state').INITIAL_FUEL;
var getMilestoneMessage = require('./milestone').getMilestoneMessage;
var getAreaMessage = require('./areaManager').getAreaMessage;
var getCurrentAreaName = require('./areaManager').getCurrentAreaName;

function fuelBarColor(fuelRatio) {
  if (fuelRatio > 0.5) return '#00ff00';
  if (fuelRatio > 0.2) return '#ffff00';
  return '#ff0000';
}

function renderHUD(ctx, state) {
  var vp = state.viewport;

  ctx.font = '14px monospace';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#ffffff';
  ctx.fillText('SCORE  ' + state.score, 10, 20);

  ctx.fillStyle = '#ffffff';
  ctx.fillText('LIVES  ' + state.lives, 10, 40);

  ctx.fillStyle = '#aaaaaa';
  ctx.fillText('FUEL', 10, 58);

  var fuelRatio = Math.max(0, Math.min(1, state.fuel / INITIAL_FUEL));

  var flashing = fuelRatio < 0.1 && Math.floor(Date.now() / 300) % 2 === 0;

  ctx.fillStyle = '#333333';
  ctx.fillRect(GAUGE_X, GAUGE_Y, GAUGE_W, GAUGE_H);

  var fillW = Math.floor(GAUGE_W * fuelRatio);
  if (!flashing && fillW > 0) {
    ctx.fillStyle = fuelBarColor(fuelRatio);
    ctx.fillRect(GAUGE_X, GAUGE_Y, fillW, GAUGE_H);
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillText(Math.floor(state.fuel), GAUGE_X + GAUGE_W + 6, 58);

  if (state.area) {
    var areaName = getCurrentAreaName(state.area);
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(areaName, vp.width - 10, 20);
    ctx.textAlign = 'left';
    ctx.font = '14px monospace';
  }

  if (state.booty && state.booty.collected && !state.booty.extracted) {
    var bootyFlash = Math.floor(Date.now() / 250) % 2 === 0;
    ctx.font = '12px monospace';
    ctx.fillStyle = bootyFlash ? '#ffd700' : '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText('BOOTY SECURED', vp.width - 10, 36);
    ctx.textAlign = 'left';
    ctx.font = '14px monospace';
  }

  var areaMsg = state.area ? getAreaMessage(state.area) : '';
  var milestoneMsg = getMilestoneMessage(state.milestone);
  var msg = areaMsg || milestoneMsg;
  if (msg) {
    ctx.font = '20px monospace';
    ctx.fillStyle = areaMsg ? '#ffff00' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(msg, Math.floor(vp.width / 2), Math.floor(vp.height * 0.3));
    ctx.textAlign = 'left';
  }
}

module.exports = {
  renderHUD,
  fuelBarColor,
  GAUGE_X,
  GAUGE_Y,
  GAUGE_W,
  GAUGE_H,
};

},{"./areaManager":1,"./milestone":27,"./state":36}],25:[function(require,module,exports){
'use strict';

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'KeyZ', 'KeyX', 'KeyM',
  'Space', 'Enter',
]);

function onKeyDown(state, event) {
  if (GAME_KEYS.has(event.code)) event.preventDefault();
  state.keys[event.code] = true;
}

function onKeyUp(state, event) {
  if (GAME_KEYS.has(event.code)) event.preventDefault();
  state.keys[event.code] = false;
}

function initInput(state, target) {
  const t = target || document;
  state._onKeyDown = onKeyDown.bind(null, state);
  state._onKeyUp = onKeyUp.bind(null, state);
  t.addEventListener('keydown', state._onKeyDown);
  t.addEventListener('keyup', state._onKeyUp);
}

function destroyInput(state, target) {
  const t = target || document;
  if (state._onKeyDown) {
    t.removeEventListener('keydown', state._onKeyDown);
    delete state._onKeyDown;
  }
  if (state._onKeyUp) {
    t.removeEventListener('keyup', state._onKeyUp);
    delete state._onKeyUp;
  }
}

function isKeyDown(state, code) {
  return state.keys[code] === true;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initInput, destroyInput, isKeyDown };
}

},{}],26:[function(require,module,exports){
'use strict';

const { createState } = require('./state');
const { initInput } = require('./input');
const { createSceneManager } = require('./scenes/index');
const { createGame } = require('./game');
const titleScene = require('./scenes/title');
const gameplayScene = require('./scenes/gameplay');
const gameoverScene = require('./scenes/gameover');
const { resumeAudio } = require('./audio');

const CANVAS_WIDTH = 768;
const CANVAS_HEIGHT = 400;

function init() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Canvas element #game-canvas not found');
    return;
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const state = createState();
  // Keep viewport dimensions in state for game logic
  state.viewport.width = canvas.width;
  state.viewport.height = canvas.height;

  initInput(state);
  document.addEventListener('keydown', resumeAudio, { once: true });

  const sceneManager = createSceneManager();
  sceneManager.register('title', titleScene);
  sceneManager.register('gameplay', gameplayScene);
  sceneManager.register('gameover', gameoverScene);
  sceneManager.switchTo('title', state);

  const game = createGame(canvas, state, sceneManager);
  game.start();

  window.__superCobra = { game, state, sceneManager };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

},{"./audio":3,"./game":22,"./input":25,"./scenes/gameover":31,"./scenes/gameplay":32,"./scenes/index":33,"./scenes/title":34,"./state":36}],27:[function(require,module,exports){
'use strict';

var sound = require('./sound');

var MILESTONE_INTERVAL = 3000;
var MESSAGE_DURATION = 2.0;

function createMilestone() {
  return { lastMileage: 0, message: '', messageTimer: 0 };
}

function formatMileage(px) {
  var s = String(px);
  if (s.length > 3) {
    return s.slice(0, s.length - 3) + ',' + s.slice(s.length - 3);
  }
  return s;
}

function updateMilestone(milestone, worldX, dt) {
  var mileage = Math.floor(worldX / MILESTONE_INTERVAL) * MILESTONE_INTERVAL;
  if (mileage > milestone.lastMileage) {
    milestone.lastMileage = mileage;
    milestone.message = formatMileage(mileage) + ' Miles Cleared';
    milestone.messageTimer = MESSAGE_DURATION;
    sound.play('milestone');
  }
  if (milestone.messageTimer > 0) {
    milestone.messageTimer = Math.max(0, milestone.messageTimer - dt);
    if (milestone.messageTimer === 0) {
      milestone.message = '';
    }
  }
}

function getMilestoneMessage(milestone) {
  return milestone.messageTimer > 0 ? milestone.message : '';
}

module.exports = {
  createMilestone,
  updateMilestone,
  getMilestoneMessage,
  formatMileage,
  MILESTONE_INTERVAL,
  MESSAGE_DURATION,
};

},{"./sound":35}],28:[function(require,module,exports){
'use strict';

var audio = require('./audio');

var _muted = false;
var _playing = false;
var _timerId = null;
var _beatIndex = 0;
var _nextBeatTime = 0;

var BPM = 132;
var BEAT = 60 / BPM;
var S = BEAT / 2;
var E = BEAT / 4;

var A2 = 110.00;
var B2 = 123.47;
var C3 = 130.81;
var D3 = 146.83;
var E3 = 164.81;
var F3 = 174.61;
var G3 = 196.00;
var A3 = 220.00;
var B3 = 246.94;
var C4 = 261.63;
var D4 = 293.66;
var E4 = 329.63;
var F4 = 349.23;
var G4 = 392.00;
var A4 = 440.00;

var R = 0;

var BASS = [
  [A2, S], [A2, E], [E3, E], [A2, S], [A2, E], [E3, E],
  [A2, S], [G2, E], [F3, E], [E3, S], [E3, E], [B2, E],
  [A2, S], [A2, E], [E3, E], [A2, S], [A2, E], [E3, E],
  [D3, S], [D3, E], [A2, E], [E3, S], [E3, E], [B2, E],
];

var G2 = 98.00;
var F2 = 87.31;

BASS[10] = [G2, E];
BASS[11] = [F2, E];

var MELODY = [
  [A4, E], [A4, E], [G4, E], [A4, E],
  [E4, E], [F4, E], [G4, E], [A4, E],
  [B3, E], [C4, E], [D4, E], [E4, E],
  [F4, E], [E4, E], [D4, E], [C4, E],
  [A3, E], [A3, E], [G3, E], [A3, E],
  [E3, E], [F3, E], [G3, E], [A3, E],
  [B3, E], [A3, E], [G3, E], [F3, E],
  [E3, S], [R,  S],
];

var LOOKAHEAD = 0.12;
var SCHEDULE_INTERVAL = 30;

function _scheduleNote(freq, dur, startTime, gainVal) {
  var ctx = audio.getAudioContext();
  if (!ctx) return;
  var master = audio.getMasterGain();
  if (!master) return;
  if (!isFinite(startTime) || !isFinite(dur) || dur <= 0) return;

  var attackEnd = startTime + 0.005;
  var releaseStart = startTime + Math.max(0.006, dur - 0.020);
  var noteEnd = startTime + dur;

  var g = ctx.createGain();
  g.gain.setValueAtTime(0, startTime);
  g.gain.linearRampToValueAtTime(gainVal, attackEnd);
  g.gain.setValueAtTime(gainVal, releaseStart);
  g.gain.linearRampToValueAtTime(0, noteEnd);
  g.connect(master);

  var o = ctx.createOscillator();
  o.type = 'square';
  o.frequency.setValueAtTime(freq, startTime);
  o.connect(g);
  o.start(startTime);
  o.stop(noteEnd);
}

function _tick() {
  var ctx = audio.getAudioContext();
  if (!ctx || !_playing) return;

  if (_nextBeatTime < ctx.currentTime - 0.5) {
    _nextBeatTime = ctx.currentTime;
  }

  var horizon = ctx.currentTime + LOOKAHEAD;

  while (_nextBeatTime < horizon) {
    var startTime = Math.max(_nextBeatTime, ctx.currentTime);

    if (!_muted) {
      var bNote = BASS[_beatIndex % BASS.length];
      var mNote = MELODY[_beatIndex % MELODY.length];

      if (bNote && bNote[0] !== R) {
        _scheduleNote(bNote[0], bNote[1] * 0.85, startTime, 0.28);
      }
      if (mNote && mNote[0] !== R) {
        _scheduleNote(mNote[0], mNote[1] * 0.80, startTime, 0.18);
      }
    }

    var dur = BASS[_beatIndex % BASS.length][1];
    _nextBeatTime += dur;
    _beatIndex++;
  }
}

function start() {
  var ctx = audio.getAudioContext();
  if (!ctx) return;
  if (_playing) return;
  _playing = true;
  _beatIndex = 0;
  _nextBeatTime = ctx.currentTime;
  _timerId = setInterval(_tick, SCHEDULE_INTERVAL);
}

function stop() {
  _playing = false;
  _beatIndex = 0;
  _nextBeatTime = 0;
  if (_timerId !== null) {
    clearInterval(_timerId);
    _timerId = null;
  }
}

function setMuted(val) {
  _muted = !!val;
}

function isMuted() { return _muted; }
function isPlaying() { return _playing; }

module.exports = {
  start: start,
  stop: stop,
  setMuted: setMuted,
  isMuted: isMuted,
  isPlaying: isPlaying,
};

},{"./audio":3}],29:[function(require,module,exports){
'use strict';

const PARTICLE_CONFIGS = {
  laser: {
    count: 4,
    colors: ['#ffff00', '#ffffff', '#ffee44'],
    speed: 120,
    life: 0.3,
    size: 2,
  },
  bomb: {
    count: 8,
    colors: ['#ff6600', '#ff2200', '#ffaa00', '#ffffff'],
    speed: 160,
    life: 0.5,
    size: 3,
  },
  destroy: {
    count: 10,
    colors: ['#ff2222', '#ff6600', '#ffff00', '#ffffff'],
    speed: 200,
    life: 0.6,
    size: 3,
  },
  crash: {
    count: 16,
    colors: ['#ff4400', '#ff8800', '#ffcc00', '#ffffff', '#ff2200'],
    speed: 220,
    life: 0.7,
    size: 4,
  },
};

function createParticleSystem() {
  return { particles: [] };
}

function spawnParticles(ps, x, y, type) {
  const cfg = PARTICLE_CONFIGS[type] || PARTICLE_CONFIGS.laser;
  for (let i = 0; i < cfg.count; i++) {
    const angle = (i / cfg.count) * Math.PI * 2;
    const speed = cfg.speed * (0.5 + Math.random() * 0.5);
    ps.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: cfg.life,
      maxLife: cfg.life,
      color: cfg.colors[i % cfg.colors.length],
      size: cfg.size,
      active: true,
    });
  }
}

function updateParticles(ps, dt) {
  for (let i = 0; i < ps.particles.length; i++) {
    const p = ps.particles[i];
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
    }
  }
  let w = 0;
  for (let r = 0; r < ps.particles.length; r++) {
    if (ps.particles[r].active) ps.particles[w++] = ps.particles[r];
  }
  ps.particles.length = w;
}

function renderParticles(ctx, ps) {
  for (let i = 0; i < ps.particles.length; i++) {
    const p = ps.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.floor(p.x - p.size / 2), Math.floor(p.y - p.size / 2), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

module.exports = {
  createParticleSystem,
  spawnParticles,
  updateParticles,
  renderParticles,
  PARTICLE_CONFIGS,
};

},{}],30:[function(require,module,exports){
'use strict';

function clear(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
}

function fillBackground(ctx, width, height, color) {
  ctx.fillStyle = color || '#000000';
  ctx.fillRect(0, 0, width, height);
}

function drawText(ctx, text, x, y, opts) {
  const options = opts || {};
  ctx.font = options.font || '16px monospace';
  ctx.fillStyle = options.color || '#ffffff';
  ctx.textAlign = options.align || 'left';
  ctx.fillText(text, x, y);
}

function drawRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color || '#ffffff';
  ctx.fillRect(x, y, w, h);
}

function drawSprite(ctx, imageData, x, y) {
  ctx.putImageData(imageData, x, y);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { clear, fillBackground, drawText, drawRect, drawSprite };
}

},{}],31:[function(require,module,exports){
'use strict';

(function () {
  const _renderer = (typeof require !== 'undefined') ? require('../renderer') : window;
  const drawText = _renderer.drawText;
  const fillBackground = _renderer.fillBackground;
  const { saveHighScore } = (typeof require !== 'undefined') ? require('../highScore') : { saveHighScore: function() {} };
  const sound = (typeof require !== 'undefined') ? require('../sound') : { play: function() {} };
  var _gameoverSoundFired = false;

  const gameoverScene = {
    name: 'gameover',

    update(state, dt) {
      if (state.score > state.highScore) {
        state.highScore = state.score;
      }
      saveHighScore(state.highScore);
      if (!_gameoverSoundFired) {
        _gameoverSoundFired = true;
        sound.play('gameOver');
      }

      if (state.keys['Enter'] || state.keys['Space']) {
        _gameoverSoundFired = false;
        state.scene = 'title';
      }
    },

    render(ctx, state) {
      fillBackground(ctx, ctx.canvas.width, ctx.canvas.height, '#000000');
      drawText(ctx, 'GAME OVER', ctx.canvas.width / 2, ctx.canvas.height / 2 - 30, {
        font: '32px monospace',
        color: '#ff0000',
        align: 'center',
      });
      drawText(ctx, 'SCORE  ' + state.score, ctx.canvas.width / 2, ctx.canvas.height / 2 + 20, {
        font: '16px monospace',
        color: '#ffffff',
        align: 'center',
      });
      drawText(ctx, 'HI-SCORE  ' + state.highScore, ctx.canvas.width / 2, ctx.canvas.height / 2 - 5, {
        font: '16px monospace',
        color: '#ffff00',
        align: 'center',
      });
      drawText(ctx, 'PRESS ENTER TO CONTINUE', ctx.canvas.width / 2, ctx.canvas.height / 2 + 50, {
        font: '14px monospace',
        color: '#ffff00',
        align: 'center',
      });
    },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = gameoverScene;
  } else {
    window.gameoverScene = gameoverScene;
  }
}());

},{"../highScore":23,"../renderer":30,"../sound":35}],32:[function(require,module,exports){
'use strict';

const sound = require('../sound');
const music = require('../music');
const { updateWorld } = require('../world');
const { updateChopper, renderChopper, spawnChopperAboveTerrain } = require('../entities/chopper');
const { updateTerrainManager, clearSky, renderTerrain } = require('../terrain');
const { updateLasers, renderLasers } = require('../entities/laser');
const { updateBombs, renderBombs } = require('../entities/bomb');
const { updateTargets, renderTargets } = require('../entities/targets');
const { updateFuelTanks, renderFuelTanks } = require('../entities/fueltank');
const { renderBooty } = require('../entities/booty');
const { updateEnemies, renderEnemies } = require('../entities/enemies/index');
const { updateEnemyProjectiles, renderEnemyProjectiles } = require('../entities/enemyProjectile');
const { runCollisions } = require('../collision');
const { updateParticles, renderParticles, spawnParticles } = require('../particles');
const { updateMilestone } = require('../milestone');
const { updateAreaManager } = require('../areaManager');
const { renderHUD } = require('../hud');
const { FUEL_DRAIN_RATE, INITIAL_FUEL, BONUS_LIFE_THRESHOLD, resetRound } = require('../state');
const { resumeAudio, pauseAudio } = require('../audio');

function getDifficultyMultiplier(level) {
  return 1 + (level - 1) * 0.2;
}

const STAR_COUNT = 48;

function _generateStars(vw, vh) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const baseX = Math.abs(Math.sin(i * 7.391 + 3.14) * vw * 3.7) % vw;
    const sy = Math.abs(Math.sin(i * 13.17 + 1.61) * vh * 3.3) % vh;
    const parallax = 0.05 + (i % 5) * 0.04;
    const size = (i % 3 === 0) ? 2 : 1;
    stars.push({ baseX: baseX | 0, y: sy | 0, size: size, parallax: parallax });
  }
  return stars;
}

function _updateStars(state) {
  if (!state.stars || state.stars.length === 0) return;
  const vw = state.viewport.width;
  const wx = state.world.worldX;
  const stars = state.stars;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    s.screenX = (((s.baseX - wx * s.parallax) % vw) + vw) % vw;
  }
}

function _renderStars(ctx, state) {
  if (!state.stars || state.stars.length === 0) return;
  ctx.fillStyle = '#ffffff';
  const stars = state.stars;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const x = s.screenX !== undefined ? s.screenX | 0 : s.baseX;
    ctx.fillRect(x, s.y, s.size, s.size);
  }
}

function _renderPauseOverlay(ctx, state) {
  const vp = state.viewport;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, vp.width, vp.height);
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', vp.width / 2, vp.height / 2 - 10);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#aaaaaa';
  ctx.fillText('PRESS ENTER TO CONTINUE', vp.width / 2, vp.height / 2 + 18);
  ctx.textAlign = 'left';
}

const gameplayScene = {
  name: 'gameplay',

  update(state, dt) {
    const muteKeyDown = state.keys['KeyM'] === true;
    if (muteKeyDown && !state._muteKeyWasDown) {
      const nowMuted = !sound.isMuted();
      sound.setMuted(nowMuted);
      music.setMuted(nowMuted);
    }
    state._muteKeyWasDown = muteKeyDown;

    const pauseKeyDown = state.keys['Enter'] === true;
    if (pauseKeyDown && !state._pauseKeyWasDown && state.running) {
      state.paused = !state.paused;
      if (state.paused) {
        pauseAudio();
      } else {
        resumeAudio();
      }
    }
    state._pauseKeyWasDown = pauseKeyDown;

    if (state.paused) return;

    if (!state.stars || state.stars.length === 0) {
      state.stars = _generateStars(state.viewport.width, state.viewport.height);
    }

    if (state.lives <= 0) {
      if (state.score > state.highScore) state.highScore = state.score;
      music.stop();
      sound.stopRotor();
      state.scene = 'gameover';
      return;
    }

    if (state.pendingLoopReset) {
      updateAreaManager(state.area, state, dt);
      updateMilestone(state.milestone, state.world.worldX, dt);
      return;
    }

    if (!state.running) {
      resetRound(state);
      spawnChopperAboveTerrain(state);
      if (!music.isPlaying()) music.start();
      return;
    }

    if (!state.bonusLifeAwarded && state.score >= BONUS_LIFE_THRESHOLD) {
      state.lives++;
      state.bonusLifeAwarded = true;
      sound.play('bonusLife');
    }

    const mult = getDifficultyMultiplier(state.level);
    state.fuel -= FUEL_DRAIN_RATE * mult * dt;
    if (state.fuel < 0) state.fuel = 0;
    if (state.fuel <= 0) {
      state.lives--;
      state.running = false;
      return;
    }

    updateWorld(state.world, dt, state.viewport);
    updateTerrainManager(state.terrain, state.world.worldX);
    _updateStars(state);
    updateChopper(state, dt);
    updateLasers(state, dt);
    updateBombs(state, dt);
    updateTargets(state, dt);
    updateFuelTanks(state, dt);
    updateEnemies(state, dt);
    updateEnemyProjectiles(state, dt);
    runCollisions(state, function(x, y, type) {
      spawnParticles(state.particles, x, y, type);
    });
    if (state.chopperDied) {
      spawnParticles(state.particles, state.chopperDied.x, state.chopperDied.y, 'crash');
      state.chopperDied = null;
    }
    updateParticles(state.particles, dt);
    updateMilestone(state.milestone, state.world.worldX, dt);
    updateAreaManager(state.area, state, dt);
  },

  render(ctx, state) {
    clearSky(ctx, state.viewport);
    _renderStars(ctx, state);
    renderTerrain(ctx, state.terrain, state.world, state.viewport);
    renderTargets(ctx, state);
    renderFuelTanks(ctx, state);
    renderBooty(ctx, state);
    renderEnemies(ctx, state);
    renderEnemyProjectiles(ctx, state);
    renderLasers(ctx, state);
    renderBombs(ctx, state);
    renderParticles(ctx, state.particles);
    renderChopper(ctx, state);
    renderHUD(ctx, state);
    if (state.paused) _renderPauseOverlay(ctx, state);
  },
};

gameplayScene.getDifficultyMultiplier = getDifficultyMultiplier;
module.exports = gameplayScene;

},{"../areaManager":1,"../audio":3,"../collision":4,"../entities/bomb":5,"../entities/booty":6,"../entities/chopper":7,"../entities/enemies/index":12,"../entities/enemyProjectile":18,"../entities/fueltank":19,"../entities/laser":20,"../entities/targets":21,"../hud":24,"../milestone":27,"../music":28,"../particles":29,"../sound":35,"../state":36,"../terrain":37,"../world":38}],33:[function(require,module,exports){
'use strict';

function createSceneManager() {
  const scenes = {};
  let currentScene = null;

  function register(name, scene) {
    scenes[name] = scene;
  }

  function switchTo(name, state) {
    if (!scenes[name]) {
      throw new Error('Scene "' + name + '" is not registered');
    }
    currentScene = scenes[name];
    if (state) {
      state.scene = name;
    }
  }

  function getCurrent() {
    return currentScene;
  }

  function update(state, dt) {
    const prevScene = state.scene;
    if (currentScene && currentScene.update) {
      currentScene.update(state, dt);
    }
    if (state.scene !== prevScene && scenes[state.scene]) {
      currentScene = scenes[state.scene];
    }
  }

  function render(ctx, state) {
    if (currentScene && currentScene.render) {
      currentScene.render(ctx, state);
    }
  }

  return { register, switchTo, getCurrent, update, render };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createSceneManager };
} else {
  window.createSceneManager = createSceneManager;
}

},{}],34:[function(require,module,exports){
'use strict';

const { drawText, fillBackground } = require('../renderer');
const { spawnChopperAboveTerrain } = require('../entities/chopper');
const { resetGame } = require('../state');
const { loadHighScore } = require('../highScore');
const sound = require('../sound');
const music = require('../music');

const titleScene = {
  name: 'title',

  update(state, dt) {
    const persisted = loadHighScore();
    if (persisted > state.highScore) state.highScore = persisted;

    if (state.keys['Enter'] || state.keys['Space']) {
      resetGame(state);
      state.highScore = Math.max(state.highScore, persisted);
      state.scene = 'gameplay';
      state.running = true;
      spawnChopperAboveTerrain(state);
      sound.play('titleStart');
      music.start();
    }
  },

  render(ctx, state) {
    fillBackground(ctx, ctx.canvas.width, ctx.canvas.height, '#000000');
    drawText(ctx, 'SUPER COBRA', ctx.canvas.width / 2, ctx.canvas.height / 2 - 40, {
      font: '32px monospace',
      color: '#ffffff',
      align: 'center',
    });
    drawText(ctx, 'PRESS ENTER TO START', ctx.canvas.width / 2, ctx.canvas.height / 2 + 10, {
      font: '16px monospace',
      color: '#ffff00',
      align: 'center',
    });
    drawText(ctx, 'HI-SCORE  ' + state.highScore, ctx.canvas.width / 2, 30, {
      font: '16px monospace',
      color: '#ffffff',
      align: 'center',
    });
  },
};

module.exports = titleScene;

},{"../entities/chopper":7,"../highScore":23,"../music":28,"../renderer":30,"../sound":35,"../state":36}],35:[function(require,module,exports){
'use strict';

var audio = require('./audio');

var _muted = false;
var _rotorSource = null;
var _rotorGain = null;

function _ctx() { return audio.getAudioContext(); }
function _master() { return audio.getMasterGain(); }

function setMuted(val) {
  _muted = !!val;
  if (_rotorGain) {
    _rotorGain.gain.value = _muted ? 0 : 0.18;
  }
}

function isMuted() { return _muted; }

function _makeGain(gainValue, time) {
  var ctx = _ctx();
  if (!ctx) return null;
  var g = ctx.createGain();
  g.gain.setValueAtTime(gainValue, time);
  g.connect(_master());
  return g;
}

function _osc(type, freq, startTime, g) {
  var ctx = _ctx();
  if (!ctx) return null;
  var o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, startTime);
  o.connect(g);
  return o;
}

function _lfsr17Noise(ctx, duration) {
  var sampleRate = ctx.sampleRate;
  var bufLen = Math.ceil(sampleRate * duration);
  var buf = ctx.createBuffer(1, bufLen, sampleRate);
  var data = buf.getChannelData(0);
  var reg = 0x1FFFF;
  for (var i = 0; i < bufLen; i++) {
    var bit = ((reg >> 16) ^ (reg >> 13)) & 1;
    reg = ((reg << 1) | bit) & 0x1FFFF;
    data[i] = (reg & 1) ? 0.8 : -0.8;
  }
  return buf;
}

function _noiseSource(duration, startTime, gainValue, decayType) {
  var ctx = _ctx();
  if (!ctx) return;
  var g = ctx.createGain();
  g.gain.setValueAtTime(gainValue, startTime);
  if (decayType === 'exp') {
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  } else {
    g.gain.linearRampToValueAtTime(0, startTime + duration);
  }
  g.connect(_master());
  var src = ctx.createBufferSource();
  src.buffer = _lfsr17Noise(ctx, duration);
  src.connect(g);
  src.start(startTime);
  src.stop(startTime + duration);
}

function _steppedSweep(osc, startFreq, endFreq, startTime, duration, steps) {
  var ctx = _ctx();
  if (!ctx) return;
  for (var i = 0; i <= steps; i++) {
    var t = startTime + (i / steps) * duration;
    var freq = startFreq + (endFreq - startFreq) * (i / steps);
    osc.frequency.setValueAtTime(freq, t);
  }
}

var SFX = {
  laser: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.10;
    var g = _makeGain(0.35, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 1800, t, g);
    _steppedSweep(o, 1800, 380, t, dur, 8);
    o.start(t);
    o.stop(t + dur);
  },

  bomb: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.36;
    var g = _makeGain(0.28, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 880, t, g);
    _steppedSweep(o, 880, 110, t, dur, 14);
    o.start(t);
    o.stop(t + dur);
  },

  explosion: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.55;
    _noiseSource(dur, t, 0.6, 'exp');
    var g = _makeGain(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = _osc('square', 200, t, g);
    _steppedSweep(o, 200, 28, t, dur, 10);
    o.start(t);
    o.stop(t + dur);
  },

  enemyExplosion: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.28;
    _noiseSource(dur, t, 0.42, 'exp');
    var g = _makeGain(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = _osc('square', 180, t, g);
    _steppedSweep(o, 180, 40, t, dur, 7);
    o.start(t);
    o.stop(t + dur);
  },

  multiHit: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.06;
    var g = _makeGain(0.22, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 620, t, g);
    o.start(t);
    o.stop(t + dur);
  },

  chopperDeath: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.72;
    _noiseSource(dur, t, 0.7, 'exp');
    var g = _makeGain(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = _osc('square', 160, t, g);
    _steppedSweep(o, 160, 22, t, dur, 12);
    o.start(t);
    o.stop(t + dur);
  },

  fuelPickup: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [880, 1108, 1397];
    var noteDur = 0.065;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.32, nt);
      g.gain.setValueAtTime(0.32, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  groundFire: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.09;
    var g = _makeGain(0.18, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 260, t, g);
    _steppedSweep(o, 260, 520, t, dur * 0.5, 4);
    o.frequency.setValueAtTime(280, t + dur * 0.5);
    o.start(t);
    o.stop(t + dur);
  },

  airborneFire: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.08;
    var g = _makeGain(0.20, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 1100, t, g);
    _steppedSweep(o, 1100, 750, t, dur, 5);
    o.start(t);
    o.stop(t + dur);
  },

  arcFire: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.22;
    var g = _makeGain(0.22, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 900, t, g);
    var steps = 10;
    for (var i = 0; i <= steps; i++) {
      var st = t + (i / steps) * dur;
      var freq = (i % 2 === 0) ? 900 : 620;
      o.frequency.setValueAtTime(freq, st);
    }
    o.start(t);
    o.stop(t + dur);
  },

  booty: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659, 784, 1047, 1319];
    var noteDur = 0.08;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.38, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  milestone: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [440, 554, 659];
    var noteDur = 0.07;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.28, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  bonusLife: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659, 784, 1047];
    var noteDur = 0.08;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.38, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  titleStart: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [261, 329, 392];
    var noteDur = 0.12;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.45, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  gameOver: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [440, 349, 261];
    var noteDur = 0.20;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.45, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  areaStart: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659];
    var noteDur = 0.08;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.28, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },
};

function play(name) {
  if (_muted) return;
  var fn = SFX[name];
  if (fn) fn();
}

function playRotor() {
  var ctx = _ctx();
  if (!ctx) return;
  if (_rotorSource) return;

  var dur = 0.18;
  var sampleRate = ctx.sampleRate;
  var bufLen = Math.ceil(sampleRate * dur);
  var buf = ctx.createBuffer(1, bufLen, sampleRate);
  var data = buf.getChannelData(0);
  var reg = 0x1FFFF;
  for (var i = 0; i < bufLen; i++) {
    var bit = ((reg >> 16) ^ (reg >> 13)) & 1;
    reg = ((reg << 1) | bit) & 0x1FFFF;
    data[i] = (reg & 1) ? 0.55 : -0.55;
  }

  _rotorGain = ctx.createGain();
  _rotorGain.gain.value = _muted ? 0 : 0.18;

  var filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = 120;
  filt.Q.value = 0.8;

  _rotorSource = ctx.createBufferSource();
  _rotorSource.buffer = buf;
  _rotorSource.loop = true;
  _rotorSource.connect(filt);
  filt.connect(_rotorGain);
  _rotorGain.connect(_master());
  _rotorSource.start();
}

function stopRotor() {
  if (_rotorSource) {
    try { _rotorSource.stop(); } catch (e) {}
    _rotorSource = null;
    _rotorGain = null;
  }
}

module.exports = {
  play: play,
  playRotor: playRotor,
  stopRotor: stopRotor,
  setMuted: setMuted,
  isMuted: isMuted,
  _SFX: SFX,
};

},{"./audio":3}],36:[function(require,module,exports){
'use strict';

const INITIAL_LIVES = 3;
const INITIAL_FUEL = 10000;
const FUEL_DRAIN_RATE = 100;
const FUEL_DEATH_REFILL = 2500;
const BONUS_LIFE_THRESHOLD = 10000;

const { createWorld } = require('./world');
const { createChopper } = require('./entities/chopper');

function createState() {
  return {
    scene: 'title',
    score: 0,
    highScore: 0,
    lives: INITIAL_LIVES,
    fuel: INITIAL_FUEL,
    level: 1,
    running: false,
    keys: {},
    viewport: { width: 768, height: 256 },
    world: createWorld(),
    chopper: createChopper(),
    terrain: require('./terrain').createTerrainManager(),
    lasers: [],
    laserCooldown: 0,
    bombs: [],
    bombKeyWasDown: false,
    targets: [],
    fuelTanks: [],
    enemies: [],
    enemyProjectiles: [],
    particles: { particles: [] },
    milestone: { lastMileage: 0, message: '', messageTimer: 0 },
    area: require('./areaManager').createAreaManager(),
    booty: null,
    bonusLifeAwarded: false,
    pendingLoopReset: false,
    loopResetTimer: 0,
    chopperDied: null,
    stars: [],
    paused: false,
  };
}

function resetRound(state) {
  state.fuel = Math.min(INITIAL_FUEL, state.fuel + FUEL_DEATH_REFILL);
  state.lasers = [];
  state.laserCooldown = 0;
  state.bombs = [];
  state.bombKeyWasDown = false;
  state.enemyProjectiles = [];
  state.particles = { particles: [] };
  state.chopperDied = null;
  state.running = true;

  if (state.booty && state.booty.collected && !state.booty.extracted) {
    state.booty.collected = false;
    state.booty.active = true;
    state.booty.worldX = state.booty.originWorldX;
    state.booty.y = state.booty.originY;
  }
}

function resetGame(state) {
  state.scene = 'title';
  state.score = 0;
  state.lives = INITIAL_LIVES;
  state.fuel = INITIAL_FUEL;
  state.level = 1;
  state.running = false;
  state.keys = {};
  state.world = createWorld();
  state.terrain = require('./terrain').createTerrainManager();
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
  state.bonusLifeAwarded = false;
  state.pendingLoopReset = false;
  state.loopResetTimer = 0;
  state.chopperDied = null;
  state.stars = [];
  state.paused = false;
  require('./areaManager').resetAreaManager(state.area);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    createState,
    resetRound,
    resetGame,
    INITIAL_LIVES,
    INITIAL_FUEL,
    FUEL_DRAIN_RATE,
    FUEL_DEATH_REFILL,
    BONUS_LIFE_THRESHOLD,
    createWorld,
    createChopper,
  };
}

},{"./areaManager":1,"./entities/chopper":7,"./terrain":37,"./world":38}],37:[function(require,module,exports){
'use strict';

const TERRAIN_TYPES = {
  MOUNTAIN: 'mountain',
  CAVERN: 'cavern',
  CITY: 'city',
};

const TERRAIN_PARAMS = {
  [TERRAIN_TYPES.MOUNTAIN]: {
    amplitude: 55,
    frequency: 0.008,
    baseHeight: 60,
    color: '#3a5c1a',
    edgeColor: '#6a9c3a',
    detailColor: '#2a4010',
  },
  [TERRAIN_TYPES.CAVERN]: {
    amplitude: 30,
    frequency: 0.018,
    baseHeight: 50,
    color: '#2a2020',
    edgeColor: '#4a3535',
    detailColor: '#1a1010',
    minGap: 90,
    gapVariance: 40,
    gapFrequency: 0.011,
  },
  [TERRAIN_TYPES.CITY]: {
    amplitude: 40,
    frequency: 0.04,
    baseHeight: 45,
    color: '#334433',
    edgeColor: '#556655',
    detailColor: '#1a2211',
  },
};

const CHOPPER_SAFE_HEIGHT = 20;

function pseudoRandom(x) {
  const x_scaled = x * 0.123456789;
  return (Math.sin(x_scaled) * 10000) % 1;
}

function getNoise(x, freq, amp) {
  return Math.sin(x * freq) * amp;
}

function getOctaveNoise(x, freq, amp, octaves, phaseShift) {
  const ph = phaseShift || 0;
  let total = 0;
  const n = octaves || 4;
  for (let i = 0; i < n; i++) {
    total += getNoise(x + ph * (i + 1), freq * Math.pow(2.1, i), amp / Math.pow(2, i));
  }
  return total;
}

function getTerrainHeight(type, x) {
  const p = TERRAIN_PARAMS[type];
  if (!p) return 100;

  switch (type) {
    case TERRAIN_TYPES.MOUNTAIN: {
      const baseNoise = getOctaveNoise(x, p.frequency, p.amplitude, 4, 0);
      const slowWave = getNoise(x, p.frequency * 0.3, p.amplitude * 0.6);
      return p.baseHeight + baseNoise + slowWave;
    }
    case TERRAIN_TYPES.CAVERN: {
      const baseNoise = getOctaveNoise(x, p.frequency, p.amplitude, 4, 17);
      return p.baseHeight + baseNoise;
    }
    case TERRAIN_TYPES.CITY: {
      const baseNoise = getOctaveNoise(x, p.frequency, p.amplitude, 3, 43);
      const raw = p.baseHeight + baseNoise;
      return Math.floor(raw / 16) * 16;
    }
    default:
      return p.baseHeight;
  }
}

function getCeilingHeight(type, x, floorHeight) {
  if (type !== TERRAIN_TYPES.CAVERN) return null;
  const p = TERRAIN_PARAMS[TERRAIN_TYPES.CAVERN];
  // Gap varies independently of floor, but is always >= minGap
  // Math.abs ensures the noise only widens the gap, never narrows it below minGap
  const gapNoise = Math.abs(getOctaveNoise(x, p.gapFrequency, p.gapVariance, 4, 83));
  const gap = p.minGap + gapNoise;
  return floorHeight + gap;
}

const TERRAIN_ORDER = [
  TERRAIN_TYPES.MOUNTAIN,
  TERRAIN_TYPES.CITY,
  TERRAIN_TYPES.CAVERN,
  TERRAIN_TYPES.CITY,
  TERRAIN_TYPES.MOUNTAIN,
];

const SECTOR_SIZE = 3000;
const BLEND_SIZE = 600;

function seededType(seed, sector) {
  const types = Object.values(TERRAIN_TYPES);
  const hash = Math.abs(Math.sin(seed * 9301 + sector * 49297 + 233) * 1000000) | 0;
  return types[hash % types.length];
}

function createTerrainManager(seed) {
  const s = seed !== undefined ? seed : (typeof Date !== 'undefined' ? Date.now() % 999983 : 0);
  return {
    currentType: seededType(s, 0),
    nextType: seededType(s, 1),
    transitionStart: SECTOR_SIZE - BLEND_SIZE,
    transitionEnd: SECTOR_SIZE,
    lastSector: 0,
    seed: s,
    areaOverride: null,
    areaConfigs: null,
  };
}

function _resolveAreaTypes(areaConfigs, worldX) {
  let x = 0;
  for (let i = 0; i < areaConfigs.length; i++) {
    const cfg = areaConfigs[i];
    const startX = x;
    const endX = x + cfg.length;
    if (worldX < endX || i === areaConfigs.length - 1) {
      const prevType = i > 0 ? areaConfigs[i - 1].terrain : cfg.terrain;
      const nextType = i < areaConfigs.length - 1 ? areaConfigs[i + 1].terrain : cfg.terrain;
      const distFromStart = worldX - startX;
      const distFromEnd = endX - worldX;
      if (distFromStart < BLEND_SIZE) {
        const t = 1 - distFromStart / BLEND_SIZE;
        return { current: cfg.terrain, next: prevType, t: t };
      }
      if (distFromEnd < BLEND_SIZE) {
        const t = 1 - distFromEnd / BLEND_SIZE;
        return { current: cfg.terrain, next: nextType, t: t };
      }
      return { current: cfg.terrain, next: cfg.terrain, t: 0 };
    }
    x = endX;
  }
  return { current: areaConfigs[0].terrain, next: areaConfigs[0].terrain, t: 0 };
}

function _resolveTypes(tm, worldX) {
  if (tm.areaConfigs) {
    return _resolveAreaTypes(tm.areaConfigs, worldX);
  }

  const ov = tm.areaOverride;
  if (!ov) return { current: tm.currentType, next: tm.nextType, t: blendFactor(tm, worldX) };

  const AREA_BLEND = BLEND_SIZE;
  const inZone = worldX >= ov.startX && worldX < ov.endX;
  const nearStart = worldX >= ov.startX - AREA_BLEND && worldX < ov.startX;
  const nearEnd = worldX >= ov.endX - AREA_BLEND && worldX < ov.endX;

  if (nearStart) {
    const t = (worldX - (ov.startX - AREA_BLEND)) / AREA_BLEND;
    return { current: tm.currentType, next: ov.type, t: t };
  }
  if (nearEnd) {
    const t = (worldX - (ov.endX - AREA_BLEND)) / AREA_BLEND;
    return { current: ov.type, next: tm.nextType, t: t };
  }
  if (inZone) {
    return { current: ov.type, next: ov.type, t: 0 };
  }
  return { current: tm.currentType, next: tm.nextType, t: blendFactor(tm, worldX) };
}

function getTerrainHeightAt(tm, worldX, vh) {
  const resolved = _resolveTypes(tm, worldX);
  const sx = worldX + tm.seed;
  const hCurrent = getTerrainHeight(resolved.current, sx);
  const raw = resolved.t === 0 ? hCurrent : hCurrent * (1 - resolved.t) + getTerrainHeight(resolved.next, sx) * resolved.t;
  const maxH = vh ? vh * MAX_TERRAIN_HEIGHT_RATIO : 9999;
  return Math.max(MIN_TERRAIN_HEIGHT, Math.min(maxH, raw));
}

function updateTerrainManager(tm, worldX) {
  const sector = Math.floor(worldX / SECTOR_SIZE);

  if (sector > tm.lastSector) {
    tm.lastSector = sector;
    tm.currentType = tm.nextType;
    tm.nextType = seededType(tm.seed, sector + 1);
    tm.transitionStart = (sector + 1) * SECTOR_SIZE - BLEND_SIZE;
    tm.transitionEnd = (sector + 1) * SECTOR_SIZE;
  }
}

function blendFactor(tm, worldX) {
  const { transitionStart: start, transitionEnd: end } = tm;
  if (worldX < start) return 0;
  if (worldX >= end) return 1;
  return (worldX - start) / (end - start);
}

const MIN_TERRAIN_HEIGHT = 20;
const MAX_TERRAIN_HEIGHT_RATIO = 0.55;

function getSampledHeight(tm, worldX, vh) {
  const resolved = _resolveTypes(tm, worldX);
  const sx = worldX + tm.seed;
  const hCurrent = getTerrainHeight(resolved.current, sx);
  const raw = resolved.t === 0 ? hCurrent : hCurrent * (1 - resolved.t) + getTerrainHeight(resolved.next, sx) * resolved.t;
  const maxH = vh ? vh * MAX_TERRAIN_HEIGHT_RATIO : 9999;
  return Math.max(MIN_TERRAIN_HEIGHT, Math.min(maxH, raw));
}

function getSampledCeilingHeight(tm, worldX, vh) {
  const resolved = _resolveTypes(tm, worldX);
  const sx = worldX + tm.seed;
  const floorHeight = getSampledHeight(tm, worldX, vh);
  const vhSafe = vh || 400;
  const cCurrent = getCeilingHeight(resolved.current, sx, floorHeight);
  const cNext = getCeilingHeight(resolved.next, sx, floorHeight);

  if (resolved.t === 0) return cCurrent;
  if (resolved.t === 1) return cNext;

  const a = cCurrent !== null ? cCurrent : floorHeight + vhSafe;
  const b = cNext !== null ? cNext : floorHeight + vhSafe;

  return a * (1 - resolved.t) + b * resolved.t;
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function lerpColor(colorA, colorB, t) {
  const [r1, g1, b1] = hexToRgb(colorA);
  const [r2, g2, b2] = hexToRgb(colorB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function _lerpTerrainColor(field, resolvedMid) {
  const paramA = TERRAIN_PARAMS[resolvedMid.current];
  const paramB = TERRAIN_PARAMS[resolvedMid.next];
  const cA = paramA[field];
  const cB = paramB[field];
  return resolvedMid.t > 0 ? lerpColor(cA, cB, resolvedMid.t) : cA;
}

function clearSky(ctx, viewport) {
  const { width: vw, height: vh } = viewport;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, vw, vh);
}

function renderTerrain(ctx, tm, world, viewport) {
  const { width: vw, height: vh } = viewport;
  const worldX = world.worldX;

  const midX = worldX + vw / 2;
  const midResolved = _resolveTypes(tm, midX);
  const fillColor = _lerpTerrainColor('color', midResolved);
  const edgeColor = _lerpTerrainColor('edgeColor', midResolved);

  const leftResolved = _resolveTypes(tm, worldX);
  const rightResolved = _resolveTypes(tm, worldX + vw);
  const isCavern = leftResolved.current === TERRAIN_TYPES.CAVERN || leftResolved.next === TERRAIN_TYPES.CAVERN ||
                   rightResolved.current === TERRAIN_TYPES.CAVERN || rightResolved.next === TERRAIN_TYPES.CAVERN;

  const isCity = midResolved.current === TERRAIN_TYPES.CITY || midResolved.next === TERRAIN_TYPES.CITY;

  const step = 2;
  const cols = Math.ceil(vw / step) + 1;
  const floorYs = new Int16Array(cols);
  const ceilYs = isCavern ? new Int16Array(cols) : null;

  for (let ci = 0; ci < cols; ci++) {
    const wx = worldX + ci * step;
    const h = getSampledHeight(tm, wx, vh);
    floorYs[ci] = (vh - h) | 0;
    if (isCavern) {
      const c = getSampledCeilingHeight(tm, wx, vh);
      ceilYs[ci] = c !== null ? ((vh - c) | 0) : 0;
    }
  }

  ctx.beginPath();
  ctx.moveTo(0, vh);
  for (let ci = 0; ci < cols; ci++) {
    ctx.lineTo(ci * step, floorYs[ci]);
  }
  ctx.lineTo(vw, vh);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();

  if (isCavern) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let ci = 0; ci < cols; ci++) {
      ctx.lineTo(ci * step, ceilYs[ci]);
    }
    ctx.lineTo(vw, 0);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
  }

  ctx.fillStyle = edgeColor;
  for (let ci = 0; ci < cols - 1; ci++) {
    const x = ci * step;
    const y = floorYs[ci];
    ctx.fillRect(x, y, step, 2);
  }
  if (isCavern) {
    for (let ci = 0; ci < cols - 1; ci++) {
      const x = ci * step;
      const y = ceilYs[ci];
      ctx.fillRect(x, y - 2, step, 2);
    }
  }

  if (isCity) {
    ctx.fillStyle = '#4a5544';
    const buildingSeed = Math.floor(worldX / 40) * 40;
    for (let bx = buildingSeed - 40; bx < worldX + vw + 40; bx += 40) {
      const bVariant = (Math.abs(Math.sin(bx * 0.031)) * 3) | 0;
      const bWidth = 24 + bVariant * 6;
      const bHeight = 8 + bVariant * 8;
      const ci = ((bx - worldX) / step) | 0;
      const floorY = (ci >= 0 && ci < cols) ? floorYs[ci] : (vh - 45);
      const bScreenX = bx - worldX;
      ctx.fillRect(bScreenX | 0, (floorY - bHeight) | 0, bWidth, bHeight);
      ctx.fillStyle = '#2a3322';
      for (let wx = bScreenX + 3; wx < bScreenX + bWidth - 3; wx += 7) {
        ctx.fillRect(wx | 0, (floorY - bHeight + 3) | 0, 4, 4);
      }
      ctx.fillStyle = '#4a5544';
    }
  }
}

module.exports = {
  TERRAIN_TYPES,
  TERRAIN_PARAMS,
  SECTOR_SIZE,
  BLEND_SIZE,
  createTerrainManager,
  updateTerrainManager,
  blendFactor,
  getSampledHeight,
  getSampledCeilingHeight,
  getCeilingHeight,
  getTerrainHeightAt,
  clearSky,
  renderTerrain,
  _resolveAreaTypes,
};

},{}],38:[function(require,module,exports){
"use strict";

function createWorld(overrides) {
  return Object.assign({
    worldX: 0,       // absolute ever-increasing world position (px)
    scrollSpeed: 60, // px/s
    groundHeight: 48,
    gridSize: 32,
  }, overrides || {});
}

function updateWorld(world, dt) {
  world.worldX += world.scrollSpeed * dt;
}

function renderWorld(ctx, world, viewport) {
  const w = viewport.width;
  const h = viewport.height;
  const groundY = h - world.groundHeight;

  // sky background
  ctx.fillStyle = '#000033';
  ctx.fillRect(0, 0, w, h);

  // ground band
  ctx.fillStyle = '#052b0b';
  ctx.fillRect(0, groundY, w, world.groundHeight);

  // simple scrolling grid over the ground
  const gs = world.gridSize;
  const offset = world.worldX % gs;
  ctx.fillStyle = '#0a4a13';
  // vertical stripes
  for (let x = -offset; x < w; x += gs) {
    ctx.fillRect(Math.floor(x), groundY, 2, world.groundHeight);
  }
  // horizontal lines inside ground
  for (let y = groundY; y < h; y += Math.max(12, Math.floor(world.groundHeight / 4))) {
    ctx.fillRect(0, Math.floor(y), w, 2);
  }
}

module.exports = { createWorld, updateWorld, renderWorld };

},{}]},{},[26]);
