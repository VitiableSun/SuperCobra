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
