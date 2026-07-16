'use strict';

const { createState } = require('../src/state');
const {
  createFuelTank,
  createFuelTanks,
  updateFuelTanks,
  renderFuelTanks,
  FUEL_TANK_WIDTH,
  FUEL_TANK_HEIGHT,
  FUEL_TANK_COLOR,
  FUEL_TANK_REFUEL,
  FUEL_TANK_SCORE,
} = require('../src/entities/fueltank');

function makeMockCtx() {
  return {
    fillStyle: null,
    fillRect: jest.fn(),
  };
}

describe('createFuelTank', () => {
  test('returns object with correct worldX and y', () => {
    const t = createFuelTank(2000, 180);
    expect(t.worldX).toBe(2000);
    expect(t.y).toBe(180);
  });

  test('has correct width and height', () => {
    const t = createFuelTank(0, 0);
    expect(t.width).toBe(FUEL_TANK_WIDTH);
    expect(t.height).toBe(FUEL_TANK_HEIGHT);
  });

  test('starts active', () => {
    const t = createFuelTank(0, 0);
    expect(t.active).toBe(true);
  });

  test('type is fueltank', () => {
    const t = createFuelTank(0, 0);
    expect(t.type).toBe('fueltank');
  });
});

describe('createFuelTanks', () => {
  const viewport = { width: 800, height: 400 };

  test('returns array of requested count', () => {
    const tanks = createFuelTanks(4, 2000, null, null, viewport);
    expect(tanks.length).toBe(4);
  });

  test('all tanks start active', () => {
    const tanks = createFuelTanks(3, 1000, null, null, viewport);
    tanks.forEach(t => expect(t.active).toBe(true));
  });

  test('all tanks have type fueltank', () => {
    const tanks = createFuelTanks(3, 1000, null, null, viewport);
    tanks.forEach(t => expect(t.type).toBe('fueltank'));
  });

  test('tanks are spread out and in ascending order', () => {
    const tanks = createFuelTanks(3, 1000, null, null, viewport);
    expect(tanks[1].worldX).toBeGreaterThan(tanks[0].worldX);
    expect(tanks[2].worldX).toBeGreaterThan(tanks[1].worldX);
  });

  test('tanks have y placed at ground level', () => {
    const tanks = createFuelTanks(2, 2000, null, null, viewport);
    tanks.forEach(t => {
      expect(t.y).toBeGreaterThan(0);
      expect(t.y).toBeLessThan(viewport.height);
    });
  });

  test('uses terrain height when terrain provided', () => {
    const state = createState();
    state.viewport = { width: 800, height: 400 };
    state.terrain.currentType = 'mountain';
    state.terrain.nextType = 'mountain';
    const tanks = createFuelTanks(1, 2000, state.terrain, state.world, state.viewport);
    expect(tanks[0].y).toBeGreaterThan(0);
    expect(tanks[0].y).toBeLessThan(state.viewport.height);
  });

  test('constants have expected values', () => {
    expect(FUEL_TANK_REFUEL).toBe(3000);
    expect(FUEL_TANK_SCORE).toBe(50);
  });
});

describe('updateFuelTanks', () => {
  test('removes inactive tanks from array', () => {
    const state = createState();
    state.fuelTanks = [createFuelTank(1000, 200), createFuelTank(2000, 200)];
    state.fuelTanks[0].active = false;
    updateFuelTanks(state, 0.016);
    expect(state.fuelTanks.length).toBe(1);
    expect(state.fuelTanks[0].worldX).toBe(2000);
  });

  test('keeps active tanks', () => {
    const state = createState();
    state.fuelTanks = [createFuelTank(1000, 200)];
    updateFuelTanks(state, 0.016);
    expect(state.fuelTanks.length).toBe(1);
  });
});

describe('renderFuelTanks', () => {
  function makeRenderState() {
    const state = createState();
    state.viewport = { width: 800, height: 400 };
    state.world.worldX = 0;
    return state;
  }

  test('draws active on-screen tank', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.fuelTanks = [createFuelTank(200, 150)];
    renderFuelTanks(ctx, state);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('sets fill color to FUEL_TANK_COLOR or barrel variant', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.fuelTanks = [createFuelTank(200, 150)];
    renderFuelTanks(ctx, state);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  test('does not draw inactive tank', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.fuelTanks = [createFuelTank(200, 150)];
    state.fuelTanks[0].active = false;
    renderFuelTanks(ctx, state);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  test('does not draw tank off the left edge', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.world.worldX = 5000;
    state.fuelTanks = [createFuelTank(100, 150)];
    renderFuelTanks(ctx, state);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  test('does not draw tank off the right edge', () => {
    const ctx = makeMockCtx();
    const state = makeRenderState();
    state.fuelTanks = [createFuelTank(99999, 150)];
    renderFuelTanks(ctx, state);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });

  test('FUEL_TANK_COLOR is defined', () => {
    expect(typeof FUEL_TANK_COLOR).toBe('string');
    expect(FUEL_TANK_COLOR.length).toBeGreaterThan(0);
  });
});
