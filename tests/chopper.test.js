'use strict';

const { createState } = require('../src/state');
const { updateChopper, CHOPPER_MIN_X, CHOPPER_WIDTH, CHOPPER_HEIGHT, MAX_SPEED_X } = require('../src/entities/chopper');

function setup() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.groundHeight = 50;
  // Use seed=1 which starts on MOUNTAIN (non-cavern) so ceiling collision doesn't interfere
  state.terrain.seed = 1;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.chopper.x = 100;
  state.chopper.y = 100;
  state.chopper.vx = 0;
  state.chopper.vy = 0;
  return state;
}

describe('chopper physics', () => {
  test('upward acceleration decreases y', () => {
    const s = setup();
    s.keys['ArrowUp'] = true;
    const y0 = s.chopper.y;
    updateChopper(s, 0.1);
    expect(s.chopper.vy).toBeLessThanOrEqual(0);
    expect(s.chopper.y).toBeLessThan(y0);
  });

  test('downward acceleration increases y', () => {
    const s = setup();
    s.keys['ArrowDown'] = true;
    const y0 = s.chopper.y;
    updateChopper(s, 0.1);
    expect(s.chopper.vy).toBeGreaterThanOrEqual(0);
    expect(s.chopper.y).toBeGreaterThan(y0);
  });

  test('drag reduces magnitude of upward velocity when no input', () => {
    const s = setup();
    s.chopper.vy = -200; // moving up fast
    const vy0 = s.chopper.vy;
    updateChopper(s, 0.1);
    expect(Math.abs(s.chopper.vy)).toBeLessThan(Math.abs(vy0));
  });

  test('top boundary prevents leaving screen', () => {
    const s = setup();
    s.chopper.y = 2;
    s.keys['ArrowUp'] = true;
    updateChopper(s, 1.0);
    expect(s.chopper.y).toBeGreaterThanOrEqual(0);
  });

  test('bottom boundary prevents going below ground', () => {
    const s = setup();
    const bottom = s.viewport.height - s.world.groundHeight - s.chopper.height;
    s.chopper.y = bottom - 2;
    s.keys['ArrowDown'] = true;
    updateChopper(s, 1.0);
    expect(s.chopper.y).toBeLessThanOrEqual(bottom);
  });

  test('left boundary clamps x', () => {
    const s = setup();
    s.chopper.x = -100;
    updateChopper(s, 0.016);
    expect(s.chopper.x).toBeGreaterThanOrEqual(CHOPPER_MIN_X);
  });
});

describe('chopper horizontal movement', () => {
  test('right key increases vx', () => {
    const s = setup();
    s.keys['ArrowRight'] = true;
    updateChopper(s, 0.1);
    expect(s.chopper.vx).toBeGreaterThan(0);
  });

  test('right key advances worldX faster than base scroll alone', () => {
    const s = setup();
    const worldX0 = s.world.worldX;
    s.keys['ArrowRight'] = true;
    updateChopper(s, 0.1);
    // vx > 0 contributes positively to worldX
    expect(s.world.worldX).toBeGreaterThan(worldX0);
  });

  test('left key decreases vx and moves chopper left on screen', () => {
    const s = setup();
    s.keys['ArrowLeft'] = true;
    const x0 = s.chopper.x;
    updateChopper(s, 0.1);
    expect(s.chopper.vx).toBeLessThan(0);
    expect(s.chopper.x).toBeLessThan(x0);
  });

  test('horizontal drag reduces vx when no input', () => {
    const s = setup();
    s.chopper.vx = 150;
    const vx0 = s.chopper.vx;
    updateChopper(s, 0.1);
    expect(s.chopper.vx).toBeLessThan(vx0);
  });

  test('horizontal speed is clamped to MAX_SPEED_X', () => {
    const s = setup();
    s.chopper.vx = 999;
    updateChopper(s, 0.016);
    expect(s.chopper.vx).toBeLessThanOrEqual(MAX_SPEED_X);
  });

  test('left boundary stops negative vx', () => {
    const s = setup();
    s.chopper.x = CHOPPER_MIN_X;
    s.chopper.vx = -50;
    s.keys['ArrowLeft'] = true;
    updateChopper(s, 0.5);
    expect(s.chopper.x).toBeGreaterThanOrEqual(CHOPPER_MIN_X);
    expect(s.chopper.vx).toBe(0);
  });

  test('chopper screen x is soft-clamped to right anchor', () => {
    const s = setup();
    s.chopper.x = s.viewport.width; // force it past the anchor
    updateChopper(s, 0.016);
    expect(s.chopper.x).toBeLessThanOrEqual(s.viewport.width * 0.35);
  });

  test('KeyD also accelerates right (vx increases)', () => {
    const s = setup();
    s.keys['KeyD'] = true;
    updateChopper(s, 0.1);
    expect(s.chopper.vx).toBeGreaterThan(0);
  });

  test('KeyA also accelerates left (vx decreases)', () => {
    const s = setup();
    s.keys['KeyA'] = true;
    updateChopper(s, 0.1);
    expect(s.chopper.vx).toBeLessThan(0);
  });
});
