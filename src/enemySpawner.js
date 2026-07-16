'use strict';

const {
  createGroundRocket,
  createSidewinder,
  createUfo,
  createFallingMine,
  createRovingTank,
  createGunBattery,
  createGreenMeteor,
  createSmartBomb,
  createMeteor,
} = require('./entities/enemies/index');
const { getSampledHeight } = require('./terrain');

const FACTORIES = {
  groundRocket: createGroundRocket,
  sidewinder: createSidewinder,
  ufo: createUfo,
  fallingMine: createFallingMine,
  rovingTank: createRovingTank,
  gunBattery: createGunBattery,
  greenMeteor: createGreenMeteor,
  smartBomb: createSmartBomb,
  meteor: createMeteor,
};

function spawnEnemy(state, type, opts) {
  const factory = FACTORIES[type];
  if (!factory) throw new Error('Unknown enemy type: ' + type);

  const options = opts || {};
  const vp = state.viewport;
  const world = state.world;

  let worldX = options.worldX !== undefined
    ? options.worldX
    : world.worldX + vp.width + 32;

  let y = options.y;
  if (y === undefined) {
    const terrainH = getSampledHeight(state.terrain, worldX, vp.height);
    const groundY = vp.height - terrainH;
    y = groundY - 20;
  }

  const extra = options.extra || {};
  let enemy;

  if (type === 'groundRocket') {
    enemy = factory(worldX, y, extra.variant || 'slow');
  } else if (type === 'sidewinder') {
    const targetWorldX = options.targetWorldX !== undefined
      ? options.targetWorldX
      : world.worldX + state.chopper.x;
    const targetY = options.targetY !== undefined
      ? options.targetY
      : state.chopper.y;
    enemy = factory(worldX, y, targetWorldX, targetY);
  } else {
    enemy = factory(worldX, y);
  }

  state.enemies.push(enemy);
  return enemy;
}

module.exports = { spawnEnemy, FACTORIES };
