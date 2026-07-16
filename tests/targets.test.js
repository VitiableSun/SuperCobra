'use strict';

const { createState } = require('../src/state');
const {
  createTarget,
  createTargets,
  updateTargets,
  renderTargets,
  TARGET_WIDTH,
  TARGET_HEIGHT,
  TARGET_COLOR,
  TARGET_SCORE,
} = require('../src/entities/targets');

function makeMockCtx() {
  return {
    fillStyle: null,
    fillRect: jest.fn(),
  };
}

describe('createTarget', () => {
  test('creates target with correct shape', () => {
    const t = createTarget(1000, 200);
    expect(t.worldX).toBe(1000);
    expect(t.y).toBe(200);
    expect(t.width).toBe(TARGET_WIDTH);
    expect(t.height).toBe(TARGET_HEIGHT);
    expect(t.health).toBe(1);
    expect(t.maxHealth).toBe(1);
    expect(t.active).toBe(true);
    expect(t.type).toBe('target');
  });
});

describe('createTargets', () => {
  test('returns an array of the requested count', () => {
    const viewport = { width: 800, height: 400 };
    const targets = createTargets(5, 1500, null, null, viewport);
    expect(targets.length).toBe(5);
  });

  test('each target has required fields', () => {
    const viewport = { width: 800, height: 400 };
    const targets = createTargets(3, 1000, null, null, viewport);
    for (const t of targets) {
      expect(t).toHaveProperty('worldX');
      expect(t).toHaveProperty('y');
      expect(t).toHaveProperty('width');
      expect(t).toHaveProperty('height');
      expect(t).toHaveProperty('health');
      expect(t).toHaveProperty('active');
    }
  });

  test('targets are spread out and in ascending order', () => {
    const viewport = { width: 800, height: 400 };
    const targets = createTargets(3, 1000, null, null, viewport);
    expect(targets[1].worldX).toBeGreaterThan(targets[0].worldX);
    expect(targets[2].worldX).toBeGreaterThan(targets[1].worldX);
  });

  test('all targets start active', () => {
    const viewport = { width: 800, height: 400 };
    const targets = createTargets(4, 500, null, null, viewport);
    for (const t of targets) expect(t.active).toBe(true);
  });

  test('uses terrain height to place target on ground', () => {
    const state = createState();
    state.viewport = { width: 800, height: 400 };
    state.terrain.currentType = 'mountain';
    state.terrain.nextType = 'mountain';
    const viewport = state.viewport;
    const targets = createTargets(1, 2000, state.terrain, state.world, viewport);
    expect(targets[0].y).toBeLessThan(viewport.height);
    expect(targets[0].y).toBeGreaterThan(0);
  });
});

describe('updateTargets', () => {
  test('filters out inactive targets', () => {
    const state = createState();
    state.targets = [
      createTarget(1000, 200),
      createTarget(2000, 200),
    ];
    state.targets[0].active = false;
    updateTargets(state, 0.016);
    expect(state.targets.length).toBe(1);
    expect(state.targets[0].worldX).toBe(2000);
  });

  test('keeps active targets', () => {
    const state = createState();
    state.targets = [createTarget(1000, 200)];
    updateTargets(state, 0.016);
    expect(state.targets.length).toBe(1);
  });
});

describe('renderTargets', () => {
  function makeRenderState() {
    const state = createState();
    state.viewport = { width: 800, height: 400 };
    state.world.worldX = 0;
    return state;
  }

  test('draws active on-screen targets', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.targets = [createTarget(100, 200)];
    renderTargets(ctx, state);
    expect(ctx.fillRect).toHaveBeenCalledTimes(1);
  });

  test('does not draw targets off the left edge', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.world.worldX = 5000;
    state.targets = [createTarget(100, 200)];
    renderTargets(ctx, state);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  test('does not draw targets off the right edge', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.targets = [createTarget(99999, 200)];
    renderTargets(ctx, state);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  test('does not draw inactive targets', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.targets = [createTarget(100, 200)];
    state.targets[0].active = false;
    renderTargets(ctx, state);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  test('uses TARGET_COLOR for fill', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.targets = [createTarget(100, 200)];
    renderTargets(ctx, state);
    expect(ctx.fillStyle).toBe(TARGET_COLOR);
  });

  test('TARGET_SCORE is 100', () => {
    expect(TARGET_SCORE).toBe(100);
  });
});
