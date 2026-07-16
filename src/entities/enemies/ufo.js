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
