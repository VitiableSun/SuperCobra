'use strict';

const sound = require('../sound');

const LASER_SPEED = 800;
const LASER_WIDTH = 12;
const LASER_HEIGHT = 2;
const LASER_COOLDOWN = 0.25;
const LASER_LIFETIME = 2.0;
const LASER_COLOR = '#ffffaa';

function createLaser(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    vx: LASER_SPEED,
    width: LASER_WIDTH,
    height: LASER_HEIGHT,
    age: 0,
    active: true,
  };
}

function fireLaser(state) {
  if (state.laserCooldown > 0) return;
  if (!state.running) return;
  const chopper = state.chopper;
  const world = state.world;
  const laserWorldX = world.worldX + chopper.x + chopper.width;
  const laserY = chopper.y + Math.floor(chopper.height / 2) - Math.floor(LASER_HEIGHT / 2);
  state.lasers.push(createLaser(laserWorldX, laserY));
  state.laserCooldown = LASER_COOLDOWN;
  sound.play('laser');
}

function updateLasers(state, dt) {
  state.laserCooldown = Math.max(0, state.laserCooldown - dt);

  if (state.keys['KeyZ']) {
    fireLaser(state);
  }

  const vp = state.viewport;
  for (let i = 0; i < state.lasers.length; i++) {
    const laser = state.lasers[i];
    if (!laser.active) continue;
    laser.worldX += laser.vx * dt;
    laser.age += dt;
    const screenX = laser.worldX - state.world.worldX;
    if (laser.age > LASER_LIFETIME || screenX > vp.width || screenX + laser.width < 0) {
      laser.active = false;
    }
  }

  let w = 0;
  for (let r = 0; r < state.lasers.length; r++) {
    if (state.lasers[r].active) state.lasers[w++] = state.lasers[r];
  }
  state.lasers.length = w;
}

function renderLasers(ctx, state) {
  const world = state.world;
  for (let i = 0; i < state.lasers.length; i++) {
    const laser = state.lasers[i];
    if (!laser.active) continue;
    const sx = Math.floor(laser.worldX - world.worldX);
    const sy = Math.floor(laser.y);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, 4, laser.height);
    ctx.fillStyle = LASER_COLOR;
    ctx.fillRect(sx + 4, sy, laser.width - 4, laser.height);
  }
}

module.exports = {
  createLaser,
  fireLaser,
  updateLasers,
  renderLasers,
  LASER_SPEED,
  LASER_WIDTH,
  LASER_HEIGHT,
  LASER_COOLDOWN,
  LASER_LIFETIME,
  LASER_COLOR,
};
