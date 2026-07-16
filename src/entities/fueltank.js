'use strict';

const FUEL_TANK_WIDTH = 16;
const FUEL_TANK_HEIGHT = 14;
const FUEL_TANK_COLOR = '#ff4400';
const FUEL_TANK_REFUEL = 3000;
const FUEL_TANK_SCORE = 50;

function createFuelTank(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: FUEL_TANK_WIDTH,
    height: FUEL_TANK_HEIGHT,
    active: true,
    type: 'fueltank',
  };
}

function createFuelTanks(count, spacing, terrain, world, viewport) {
  const tanks = [];
  const vh = viewport ? viewport.height : 400;
  const interval = spacing || 2250;
  const { getTerrainHeightAt } = require('../terrain');
  const seed = (terrain && terrain.seed) || 0;
  for (let i = 0; i < count; i++) {
    const jitter = Math.floor(Math.abs(Math.sin(seed * 13 + i * 5.3) * interval * 0.6));
    const worldX = interval + i * interval + jitter;
    const terrainH = terrain ? getTerrainHeightAt(terrain, worldX, vh) : 60;
    const groundY = vh - terrainH;
    const y = groundY - FUEL_TANK_HEIGHT;
    tanks.push(createFuelTank(worldX, y));
  }
  return tanks;
}

function updateFuelTanks(state, dt) {
  let w = 0;
  for (let r = 0; r < state.fuelTanks.length; r++) {
    if (state.fuelTanks[r].active) state.fuelTanks[w++] = state.fuelTanks[r];
  }
  state.fuelTanks.length = w;
}

function renderFuelTanks(ctx, state) {
  const world = state.world;
  const vp = state.viewport;
  for (let i = 0; i < state.fuelTanks.length; i++) {
    const tank = state.fuelTanks[i];
    if (!tank.active) continue;
    const sx = Math.floor(tank.worldX - world.worldX);
    if (sx + tank.width < 0 || sx > vp.width) continue;
    const sy = Math.floor(tank.y);

    ctx.fillStyle = '#cc3300';
    ctx.fillRect(sx + 1, sy, 14, 2);

    ctx.fillStyle = '#ff4400';
    ctx.fillRect(sx, sy + 2, 16, 4);

    ctx.fillStyle = '#aa2200';
    ctx.fillRect(sx, sy + 6, 16, 2);

    ctx.fillStyle = '#ff4400';
    ctx.fillRect(sx, sy + 8, 16, 3);

    ctx.fillStyle = '#cc3300';
    ctx.fillRect(sx + 1, sy + 11, 14, 2);

    ctx.fillStyle = '#ff6633';
    ctx.fillRect(sx + 2, sy + 3, 3, 2);
  }
}

module.exports = {
  createFuelTank,
  createFuelTanks,
  updateFuelTanks,
  renderFuelTanks,
  FUEL_TANK_WIDTH,
  FUEL_TANK_HEIGHT,
  FUEL_TANK_COLOR,
  FUEL_TANK_REFUEL,
  FUEL_TANK_SCORE,
};
