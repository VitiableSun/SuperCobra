'use strict';

const sound = require('../sound');
const { getSampledHeight } = require('../terrain');

const ENEMY_PROJ_WIDTH = 4;
const ENEMY_PROJ_HEIGHT = 8;
const ENEMY_PROJ_COLOR = '#ff4444';

function createEnemyProjectile(worldX, y, vx, vy) {
  return {
    worldX: worldX,
    y: y,
    vx: vx,
    vy: vy,
    width: ENEMY_PROJ_WIDTH,
    height: ENEMY_PROJ_HEIGHT,
    active: true,
    type: 'enemyProjectile',
  };
}

function updateEnemyProjectiles(state, dt) {
  const vp = state.viewport;
  const world = state.world;
  const terrain = state.terrain;
  const chopper = state.chopper;

  for (let i = 0; i < state.enemyProjectiles.length; i++) {
    const p = state.enemyProjectiles[i];
    if (!p.active) continue;

    p.worldX += p.vx * dt;
    p.y += p.vy * dt;

    const screenX = p.worldX - world.worldX;

    if (screenX + p.width < 0 || screenX > vp.width || p.y < 0 || p.y > vp.height) {
      p.active = false;
      continue;
    }

    const terrainH = getSampledHeight(terrain, p.worldX + p.width / 2, vp.height);
    const floorY = vp.height - terrainH;
    if (p.y + p.height >= floorY) {
      p.active = false;
      continue;
    }

    if (chopper && state.running && chopper.immuneTimer <= 0) {
      const chopScreenX = chopper.x;
      const projScreenX = screenX;
      if (
        projScreenX < chopScreenX + chopper.width &&
        projScreenX + p.width > chopScreenX &&
        p.y < chopper.y + chopper.height &&
        p.y + p.height > chopper.y
      ) {
        p.active = false;
        sound.stopRotor();
        sound.play('chopperDeath');
        state.chopperDied = { x: chopper.x + chopper.width / 2, y: chopper.y + chopper.height / 2 };
        state.lives--;
        state.running = false;
      }
    }
  }

  let w = 0;
  for (let r = 0; r < state.enemyProjectiles.length; r++) {
    if (state.enemyProjectiles[r].active) state.enemyProjectiles[w++] = state.enemyProjectiles[r];
  }
  state.enemyProjectiles.length = w;
}

function renderEnemyProjectiles(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  for (let i = 0; i < state.enemyProjectiles.length; i++) {
    const p = state.enemyProjectiles[i];
    if (!p.active) continue;
    const screenX = p.worldX - world.worldX;
    if (screenX + p.width < 0 || screenX > vp.width) continue;
    ctx.fillStyle = ENEMY_PROJ_COLOR;
    ctx.fillRect(Math.floor(screenX), Math.floor(p.y), p.width, p.height);
  }
}

module.exports = {
  createEnemyProjectile,
  updateEnemyProjectiles,
  renderEnemyProjectiles,
  ENEMY_PROJ_WIDTH,
  ENEMY_PROJ_HEIGHT,
  ENEMY_PROJ_COLOR,
};
