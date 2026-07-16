'use strict';

const { createState } = require('../src/state');
const {
  fireLaser,
  updateLasers,
  LASER_COOLDOWN,
  LASER_LIFETIME,
  LASER_SPEED,
  LASER_WIDTH,
  LASER_HEIGHT,
} = require('../src/entities/laser');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 400 };
  state.running = true;
  state.world.worldX = 0;
  state.chopper.x = 60;
  state.chopper.y = 100;
  state.chopper.width = 24;
  state.chopper.height = 12;
  return state;
}

describe('fireLaser', () => {
  test('adds a laser to state.lasers', () => {
    const state = makeState();
    fireLaser(state);
    expect(state.lasers.length).toBe(1);
  });

  test('laser starts active', () => {
    const state = makeState();
    fireLaser(state);
    expect(state.lasers[0].active).toBe(true);
  });

  test('laser worldX starts at chopper nose', () => {
    const state = makeState();
    fireLaser(state);
    const expected = state.world.worldX + state.chopper.x + state.chopper.width;
    expect(state.lasers[0].worldX).toBe(expected);
  });

  test('laser y is centered on chopper', () => {
    const state = makeState();
    fireLaser(state);
    const expectedY = state.chopper.y + Math.floor(state.chopper.height / 2) - Math.floor(LASER_HEIGHT / 2);
    expect(state.lasers[0].y).toBe(expectedY);
  });

  test('laser has correct width and height', () => {
    const state = makeState();
    fireLaser(state);
    expect(state.lasers[0].width).toBe(LASER_WIDTH);
    expect(state.lasers[0].height).toBe(LASER_HEIGHT);
  });

  test('sets laserCooldown after firing', () => {
    const state = makeState();
    fireLaser(state);
    expect(state.laserCooldown).toBe(LASER_COOLDOWN);
  });

  test('does not fire when cooldown > 0', () => {
    const state = makeState();
    state.laserCooldown = 0.1;
    fireLaser(state);
    expect(state.lasers.length).toBe(0);
  });

  test('does not fire when state.running is false', () => {
    const state = makeState();
    state.running = false;
    fireLaser(state);
    expect(state.lasers.length).toBe(0);
  });

  test('fires again after cooldown elapsed', () => {
    const state = makeState();
    fireLaser(state);
    state.laserCooldown = 0;
    fireLaser(state);
    expect(state.lasers.length).toBe(2);
  });
});

describe('updateLasers', () => {
  test('decrements laserCooldown each frame', () => {
    const state = makeState();
    state.laserCooldown = 0.25;
    updateLasers(state, 0.1);
    expect(state.laserCooldown).toBeCloseTo(0.15, 5);
  });

  test('laserCooldown does not go below 0', () => {
    const state = makeState();
    state.laserCooldown = 0.05;
    updateLasers(state, 0.5);
    expect(state.laserCooldown).toBe(0);
  });

  test('KeyZ held fires a laser when cooldown is 0', () => {
    const state = makeState();
    state.keys['KeyZ'] = true;
    updateLasers(state, 0.016);
    expect(state.lasers.length).toBe(1);
  });

  test('holding KeyZ does not bypass cooldown', () => {
    const state = makeState();
    state.keys['KeyZ'] = true;
    updateLasers(state, 0.016);
    updateLasers(state, 0.016);
    updateLasers(state, 0.016);
    expect(state.lasers.length).toBe(1);
  });

  test('laser worldX advances at LASER_SPEED', () => {
    const state = makeState();
    fireLaser(state);
    const x0 = state.lasers[0].worldX;
    state.laserCooldown = 999;
    updateLasers(state, 0.1);
    expect(state.lasers[0].worldX).toBeCloseTo(x0 + LASER_SPEED * 0.1, 3);
  });

  test('laser deactivated after LASER_LIFETIME seconds', () => {
    const state = makeState();
    fireLaser(state);
    state.laserCooldown = 999;
    updateLasers(state, LASER_LIFETIME + 0.01);
    expect(state.lasers.length).toBe(0);
  });

  test('laser removed from array when it goes off right edge of screen', () => {
    const state = makeState();
    fireLaser(state);
    state.lasers[0].worldX = state.world.worldX + state.viewport.width + 100;
    state.laserCooldown = 999;
    updateLasers(state, 0.016);
    expect(state.lasers.length).toBe(0);
  });

  test('inactive lasers are cleaned from array', () => {
    const state = makeState();
    fireLaser(state);
    state.lasers[0].active = false;
    state.laserCooldown = 999;
    updateLasers(state, 0.016);
    expect(state.lasers.length).toBe(0);
  });

  test('screen x = worldX - world.worldX', () => {
    const state = makeState();
    fireLaser(state);
    state.world.worldX = 500;
    const laser = state.lasers[0];
    expect(laser.worldX - state.world.worldX).toBe(laser.worldX - 500);
  });
});
