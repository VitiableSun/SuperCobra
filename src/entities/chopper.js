'use strict';

const sound = require('../sound');
const { drawRect } = require('../renderer');
const { getSampledHeight, getSampledCeilingHeight } = require('../terrain');

const CHOPPER_WIDTH = 24;
const CHOPPER_HEIGHT = 12;
const CHOPPER_MIN_X = 20;

const ACCEL_UP = -600;
const ACCEL_DOWN = 600;
const ACCEL_RIGHT = 400;
const ACCEL_LEFT = -400;
const GRAVITY = 400;
const DRAG_Y = 300;
const DRAG_X = 250;
const MAX_SPEED_Y = 300;
const MAX_SPEED_X = 200;

const IMMUNE_DURATION = 2.0;
const AREA_TRANSITION_IMMUNE = 0.5;
const BLINK_RATE = 0.1;

function createChopper(overrides) {
  return Object.assign({
    x: 60,
    y: 80,
    vx: 0,
    vy: 0,
    width: CHOPPER_WIDTH,
    height: CHOPPER_HEIGHT,
    immuneTimer: 0,
  }, overrides || {});
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function updateChopper(state, dt) {
  const ship = state.chopper;
  const vp = state.viewport;
  const world = state.world;
  const terrain = state.terrain;

  if (!ship || !vp || !world || !terrain) return;

  if (ship.immuneTimer > 0) {
    ship.immuneTimer = Math.max(0, ship.immuneTimer - dt);
  }

  let ay = GRAVITY;
  const up = state.keys['ArrowUp'] || state.keys['KeyW'] || state.keys['Space'];
  const down = state.keys['ArrowDown'] || state.keys['KeyS'];
  if (up) ay += ACCEL_UP;
  if (down) ay += ACCEL_DOWN;

  ship.vy += ay * dt;

  if (!up && !down) {
    if (ship.vy > 0) {
      ship.vy = Math.max(0, ship.vy - DRAG_Y * dt);
    } else if (ship.vy < 0) {
      ship.vy = Math.min(0, ship.vy + DRAG_Y * dt);
    }
  }

  ship.vy = clamp(ship.vy, -MAX_SPEED_Y, MAX_SPEED_Y);
  ship.y += ship.vy * dt;

  const sampleX = world.worldX + ship.x + ship.width / 2;
  const terrainHeight = getSampledHeight(terrain, sampleX, vp.height);
  const groundY = vp.height - terrainHeight;
  const hardBottom = vp.height - world.groundHeight - ship.height;
  const bottomLimit = isNaN(groundY) ? hardBottom : Math.min(groundY - ship.height, hardBottom);

  let died = false;

  if (ship.y > bottomLimit) {
    const hitTerrain = !isNaN(groundY) && ship.y + ship.height > groundY;
    ship.y = bottomLimit;
    ship.vy = 0;
    if (hitTerrain && ship.immuneTimer <= 0) {
      sound.stopRotor();
      sound.play('chopperDeath');
      state.chopperDied = { x: ship.x + ship.width / 2, y: ship.y + ship.height / 2 };
      state.lives--;
      state.running = false;
      died = true;
    }
  }

  const ceilingHeight = getSampledCeilingHeight(terrain, sampleX, vp.height);
  if (ceilingHeight !== null) {
    const ceilingY = vp.height - ceilingHeight;
    if (ship.y < ceilingY) {
      ship.y = ceilingY;
      ship.vy = 0;
      if (!died && ship.immuneTimer <= 0) {
        sound.stopRotor();
        sound.play('chopperDeath');
        state.chopperDied = { x: ship.x + ship.width / 2, y: ship.y + ship.height / 2 };
        state.lives--;
        state.running = false;
      }
    }
  } else {
    const topLimit = 0;
    if (ship.y < topLimit) { ship.y = topLimit; ship.vy = 0; }
  }

  let ax = 0;
  const right = state.keys['ArrowRight'] || state.keys['KeyD'];
  const left = state.keys['ArrowLeft'] || state.keys['KeyA'];
  if (right) ax += ACCEL_RIGHT;
  if (left) ax += ACCEL_LEFT;

  ship.vx += ax * dt;

  if (!right && !left) {
    if (ship.vx > 0) {
      ship.vx = Math.max(0, ship.vx - DRAG_X * dt);
    } else if (ship.vx < 0) {
      ship.vx = Math.min(0, ship.vx + DRAG_X * dt);
    }
  }

  ship.vx = clamp(ship.vx, -MAX_SPEED_X, MAX_SPEED_X);

  world.worldX += ship.vx * dt;

  if (ship.vx < 0) {
    ship.x += ship.vx * dt * 0.3;
  }

  if (ship.x < CHOPPER_MIN_X) {
    ship.x = CHOPPER_MIN_X;
    if (ship.vx < 0) ship.vx = 0;
  }

  const rightAnchor = vp.width * 0.35;
  if (ship.x > rightAnchor) { ship.x = rightAnchor; }
}

const SPAWN_X = 60;
const SPAWN_CLEARANCE = 40;

function spawnChopperAboveTerrain(state) {
  const vp = state.viewport;
  const sampleX = SPAWN_X + state.world.worldX + state.chopper.width / 2;
  const terrainHeight = getSampledHeight(state.terrain, sampleX, vp.height);
  const groundY = vp.height - terrainHeight;
  const ceilingHeight = getSampledCeilingHeight(state.terrain, sampleX, vp.height);
  state.chopper.x = SPAWN_X;
  if (ceilingHeight !== null) {
    const ceilingY = vp.height - ceilingHeight;
    state.chopper.y = ceilingY + SPAWN_CLEARANCE;
  } else {
    state.chopper.y = groundY - state.chopper.height - SPAWN_CLEARANCE;
  }
  state.chopper.vx = 0;
  state.chopper.vy = 0;
  state.chopper.immuneTimer = IMMUNE_DURATION;
  sound.playRotor();
}

function renderChopper(ctx, state) {
  const ship = state.chopper;
  if (!ship) return;

  if (ship.immuneTimer > 0) {
    const blinkOff = Math.floor(ship.immuneTimer / BLINK_RATE) % 2 === 1;
    if (blinkOff) return;
  }

  const x = Math.floor(ship.x);
  const y = Math.floor(ship.y);

  drawRect(ctx, x - 5, y + 1, 34, 2, '#cccccc');
  drawRect(ctx, x + 10, y + 2, 4, 1, '#888888');

  drawRect(ctx, x, y + 3, 16, 7, '#dddddd');
  drawRect(ctx, x + 4, y + 3, 8, 6, '#88ddff');
  drawRect(ctx, x + 4, y + 3, 8, 1, '#aaeeff');

  drawRect(ctx, x + 15, y + 6, 9, 4, '#bbbbbb');

  drawRect(ctx, x + 22, y + 5, 2, 8, '#999999');

  drawRect(ctx, x + 3, y + 10, 4, 1, '#666666');
  drawRect(ctx, x + 13, y + 10, 4, 1, '#666666');
}

module.exports = {
  createChopper,
  updateChopper,
  renderChopper,
  spawnChopperAboveTerrain,
  SPAWN_CLEARANCE,
  CHOPPER_WIDTH,
  CHOPPER_HEIGHT,
  CHOPPER_MIN_X,
  ACCEL_UP,
  ACCEL_DOWN,
  ACCEL_RIGHT,
  ACCEL_LEFT,
  GRAVITY,
  DRAG_Y,
  DRAG_X,
  MAX_SPEED_Y,
  MAX_SPEED_X,
  IMMUNE_DURATION,
  AREA_TRANSITION_IMMUNE,
  BLINK_RATE,
};
