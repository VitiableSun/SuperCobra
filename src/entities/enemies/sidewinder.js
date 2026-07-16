'use strict';

const SIDEWINDER_WIDTH = 10;
const SIDEWINDER_HEIGHT = 5;
const SIDEWINDER_COLOR = '#ff00ff';
const SIDEWINDER_SCORE = 150;
const SIDEWINDER_SPEED = 180;
const SIDEWINDER_APEX = 80;

function createSidewinder(worldX, y, targetWorldX, targetY) {
  const dx = targetWorldX - worldX;
  const dy = targetY - y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const totalTime = dist / SIDEWINDER_SPEED;

  return {
    worldX: worldX,
    y: y,
    width: SIDEWINDER_WIDTH,
    height: SIDEWINDER_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'sidewinder',
    score: SIDEWINDER_SCORE,
    startX: worldX,
    startY: y,
    targetWorldX: targetWorldX,
    targetY: targetY,
    totalTime: totalTime,
    age: 0,
  };
}

function updateSidewinder(enemy, state, dt) {
  enemy.age += dt;
  const t = Math.min(1, enemy.age / enemy.totalTime);

  const linearX = enemy.startX + (enemy.targetWorldX - enemy.startX) * t;
  const linearY = enemy.startY + (enemy.targetY - enemy.startY) * t;
  const parabola = -4 * SIDEWINDER_APEX * t * (t - 1);

  enemy.worldX = linearX;
  enemy.y = linearY - parabola;

  if (t >= 1) {
    enemy.active = false;
    return;
  }

  const world = state.world;
  const vp = state.viewport;
  const screenX = enemy.worldX - world.worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) {
    enemy.active = false;
  }
}

function renderSidewinder(ctx, enemy, worldX, vp) {
  const screenX = enemy.worldX - worldX;
  if (screenX + enemy.width < 0 || screenX > vp.width) return;
  const sx = Math.floor(screenX);
  const sy = Math.floor(enemy.y);

  ctx.fillStyle = '#aaaaaa';
  ctx.fillRect(sx, sy, 2, 2);
  ctx.fillRect(sx, sy + 3, 2, 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx + 2, sy + 1, 6, 3);

  ctx.fillStyle = '#ffff88';
  ctx.fillRect(sx + 8, sy + 1, 2, 3);
}

module.exports = {
  createSidewinder,
  updateSidewinder,
  renderSidewinder,
  SIDEWINDER_WIDTH,
  SIDEWINDER_HEIGHT,
  SIDEWINDER_COLOR,
  SIDEWINDER_SCORE,
  SIDEWINDER_SPEED,
  SIDEWINDER_APEX,
};
