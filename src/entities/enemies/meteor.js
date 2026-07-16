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
