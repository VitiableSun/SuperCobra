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
