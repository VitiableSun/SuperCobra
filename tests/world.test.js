'use strict';

const { createWorld, updateWorld } = require('../src/world');

describe('world scrolling', () => {
  test('worldX increases with time', () => {
    const world = createWorld({ scrollSpeed: 50 });
    updateWorld(world, 1.0);
    expect(world.worldX).toBeGreaterThan(0);
  });

  test('worldX accumulates correctly over multiple ticks', () => {
    const world = createWorld({ scrollSpeed: 100 });
    updateWorld(world, 1.0);
    updateWorld(world, 1.0);
    expect(world.worldX).toBeCloseTo(200, 1);
  });

  test('worldX never wraps — it increases monotonically', () => {
    const world = createWorld({ scrollSpeed: 100, gridSize: 32 });
    for (let i = 0; i < 10; i++) updateWorld(world, 1.0);
    expect(world.worldX).toBeCloseTo(1000, 1);
  });
});
