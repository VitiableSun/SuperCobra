'use strict';

const sound = require('../sound');

const BOMB_MAX_ONSCREEN = 2;
const BOMB_GRAVITY = 300;
const BOMB_WIDTH = 6;
const BOMB_HEIGHT = 8;
const BOMB_LIFETIME = 4.0;
const BOMB_COLOR = '#888888';

function createBomb(worldX, y, vx) {
  return {
    worldX: worldX,
    y: y,
    vx: vx,
    vy: 0,
    width: BOMB_WIDTH,
    height: BOMB_HEIGHT,
    age: 0,
    active: true,
  };
}

function dropBomb(state) {
  let activeCount = 0;
  for (let k = 0; k < state.bombs.length; k++) {
    if (state.bombs[k].active) activeCount++;
  }
  if (activeCount >= BOMB_MAX_ONSCREEN) return;
  const chopper = state.chopper;
  const world = state.world;
  const bombWorldX = world.worldX + chopper.x + Math.floor(chopper.width / 2);
  const bombY = chopper.y + chopper.height;
  const vx = world.scrollSpeed + chopper.vx;
  state.bombs.push(createBomb(bombWorldX, bombY, vx));
  sound.play('bomb');
}

function updateBombs(state, dt) {
  const keyDown = state.keys['KeyX'] === true;
  if (keyDown && !state.bombKeyWasDown && state.running) {
    dropBomb(state);
  }
  state.bombKeyWasDown = keyDown;

  const vp = state.viewport;
  for (let i = 0; i < state.bombs.length; i++) {
    const bomb = state.bombs[i];
    if (!bomb.active) continue;
    bomb.vy += BOMB_GRAVITY * dt;
    bomb.worldX += bomb.vx * dt;
    bomb.y += bomb.vy * dt;
    bomb.age += dt;
    const screenX = bomb.worldX - state.world.worldX;
    if (bomb.age > BOMB_LIFETIME || screenX > vp.width || screenX + bomb.width < 0) {
      bomb.active = false;
    }
  }

  let w = 0;
  for (let r = 0; r < state.bombs.length; r++) {
    if (state.bombs[r].active) state.bombs[w++] = state.bombs[r];
  }
  state.bombs.length = w;
}

function renderBombs(ctx, state) {
  const world = state.world;
  for (let i = 0; i < state.bombs.length; i++) {
    const bomb = state.bombs[i];
    if (!bomb.active) continue;
    const sx = Math.floor(bomb.worldX - world.worldX);
    const sy = Math.floor(bomb.y);

    ctx.fillStyle = '#aaaaaa';
    ctx.fillRect(sx + 1, sy, 4, 2);

    ctx.fillStyle = '#888888';
    ctx.fillRect(sx, sy + 2, 6, 4);

    ctx.fillStyle = '#555555';
    ctx.fillRect(sx + 1, sy + 6, 4, 2);
  }
}

module.exports = {
  createBomb,
  dropBomb,
  updateBombs,
  renderBombs,
  BOMB_MAX_ONSCREEN,
  BOMB_GRAVITY,
  BOMB_WIDTH,
  BOMB_HEIGHT,
  BOMB_LIFETIME,
  BOMB_COLOR,
};
