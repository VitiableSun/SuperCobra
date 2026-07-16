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
