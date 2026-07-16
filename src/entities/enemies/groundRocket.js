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
