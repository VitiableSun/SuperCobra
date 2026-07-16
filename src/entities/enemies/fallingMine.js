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
