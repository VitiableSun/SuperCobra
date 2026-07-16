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
