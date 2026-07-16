'use strict';

const { createState } = require('../../src/state');
const {
  createGreenMeteor,
  updateGreenMeteor,
  renderGreenMeteor,
  GREEN_METEOR_WIDTH,
  GREEN_METEOR_HEIGHT,
  GREEN_METEOR_SCORE,
  GREEN_METEOR_HP,
  GREEN_METEOR_AHEAD,
} = require('../../src/entities/enemies/greenMeteor');

function makeState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

describe('createGreenMeteor — shape', () => {
  test('has correct fields', () => {
    const gm = createGreenMeteor(500, 100);
    expect(gm.worldX).toBe(500);
    expect(gm.y).toBe(100);
    expect(gm.width).toBe(GREEN_METEOR_WIDTH);
    expect(gm.height).toBe(GREEN_METEOR_HEIGHT);
    expect(gm.health).toBe(GREEN_METEOR_HP);
    expect(gm.maxHealth).toBe(GREEN_METEOR_HP);
    expect(gm.active).toBe(true);
    expect(gm.type).toBe('greenMeteor');
    expect(gm.score).toBe(GREEN_METEOR_SCORE);
  });
});

describe('hit-count system', () => {
  test('GREEN_METEOR_HP is 5', () => {
    expect(GREEN_METEOR_HP).toBe(5);
  });

  test('survives 4 hits, dies on 5th', () => {
    const gm = createGreenMeteor(500, 100);
    gm.health -= 4;
    expect(gm.health).toBe(1);
    expect(gm.active).toBe(true);
    gm.health -= 1;
    expect(gm.health).toBe(0);
  });
});

describe('updateGreenMeteor — movement', () => {
  test('locks position to chopper X + offset', () => {
    const state = makeState();
    const gm = createGreenMeteor(0, 0);
    state.world.worldX = 1000;
    state.chopper.x = 50;
    updateGreenMeteor(gm, state, 0.016);
    expect(gm.worldX).toBe(1000 + 50 + GREEN_METEOR_AHEAD);
  });

  test('mirrors chopper Y position', () => {
    const state = makeState();
    const gm = createGreenMeteor(0, 0);
    state.chopper.y = 150;
    updateGreenMeteor(gm, state, 0.016);
    const expectedY = 150 + Math.floor(state.chopper.height / 2) - Math.floor(gm.height / 2);
    expect(gm.y).toBe(expectedY);
  });

  test('deactivates when too far right (off screen)', () => {
    const state = makeState();
    const gm = createGreenMeteor(0, 0);
    state.world.worldX = 0;
    state.chopper.x = 1000; // puts gm at 1200, which is > vp.width(800)
    updateGreenMeteor(gm, state, 0.016);
    expect(gm.active).toBe(false);
  });
});

describe('renderGreenMeteor', () => {
  test('draws when on screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const gm = createGreenMeteor(100, 100);
    renderGreenMeteor(ctx, gm, 0, { width: 800, height: 300 });
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw when off screen', () => {
    const ctx = { fillStyle: null, fillRect: jest.fn() };
    const gm = createGreenMeteor(100, 100);
    renderGreenMeteor(ctx, gm, 5000, { width: 800, height: 300 });
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
