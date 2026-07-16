'use strict';

const TARGET_WIDTH = 20;
const TARGET_HEIGHT = 16;
const TARGET_COLOR = '#ff2222';
const TARGET_SCORE = 100;

function createTarget(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: TARGET_WIDTH,
    height: TARGET_HEIGHT,
    health: 1,
    maxHealth: 1,
    active: true,
    type: 'target',
  };
}

function createTargets(count, spacing, terrain, world, viewport) {
  const targets = [];
  const vh = viewport ? viewport.height : 400;
  const interval = spacing || 1500;
  const { getTerrainHeightAt } = require('../terrain');
  const seed = (terrain && terrain.seed) || 0;
  for (let i = 0; i < count; i++) {
    const jitter = Math.floor(Math.abs(Math.sin(seed * 7 + i * 3.7) * interval * 0.6));
    const worldX = interval + i * interval + jitter;
    const terrainH = terrain ? getTerrainHeightAt(terrain, worldX, vh) : 60;
    const groundY = vh - terrainH;
    const y = groundY - TARGET_HEIGHT;
    targets.push(createTarget(worldX, y));
  }
  return targets;
}

function updateTargets(state, dt) {
  let w = 0;
  for (let r = 0; r < state.targets.length; r++) {
    if (state.targets[r].active) state.targets[w++] = state.targets[r];
  }
  state.targets.length = w;
}

function renderTargets(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  for (let i = 0; i < state.targets.length; i++) {
    const target = state.targets[i];
    if (!target.active) continue;
    const screenX = target.worldX - world.worldX;
    if (screenX + target.width < 0 || screenX > vp.width) continue;
    ctx.fillStyle = TARGET_COLOR;
    ctx.fillRect(Math.floor(screenX), Math.floor(target.y), target.width, target.height);
  }
}

module.exports = {
  createTarget,
  createTargets,
  updateTargets,
  renderTargets,
  TARGET_WIDTH,
  TARGET_HEIGHT,
  TARGET_COLOR,
  TARGET_SCORE,
};
