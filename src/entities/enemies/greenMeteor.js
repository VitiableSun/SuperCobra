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
