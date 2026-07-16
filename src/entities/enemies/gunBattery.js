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
