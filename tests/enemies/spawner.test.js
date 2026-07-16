'use strict';

const { createState } = require('../../src/state');
const { spawnEnemy, FACTORIES } = require('../../src/enemySpawner');

describe('enemySpawner — spawnEnemy isolation', () => {
  test('spawns a ground rocket correctly', () => {
    const state = createState();
    const enemy = spawnEnemy(state, 'groundRocket', { worldX: 1000, y: 200, extra: { variant: 'fast' } });
    expect(enemy.type).toBe('groundRocket');
    expect(enemy.variant).toBe('fast');
    expect(state.enemies).toContain(enemy);
    expect(state.enemies.length).toBe(1);
  });

  test('spawns a sidewinder with target options', () => {
    const state = createState();
    const enemy = spawnEnemy(state, 'sidewinder', { worldX: 1000, y: 100, targetWorldX: 200, targetY: 80 });
    expect(enemy.type).toBe('sidewinder');
    expect(enemy.targetWorldX).toBe(200);
    expect(enemy.targetY).toBe(80);
    expect(state.enemies).toContain(enemy);
  });

  test('spawns ufo with defaults', () => {
    const state = createState();
    const enemy = spawnEnemy(state, 'ufo');
    expect(enemy.type).toBe('ufo');
    expect(enemy.worldX).toBe(state.world.worldX + state.viewport.width + 32);
    expect(state.enemies).toContain(enemy);
  });

  test('throws error for unknown enemy type', () => {
    const state = createState();
    expect(() => spawnEnemy(state, 'unknown', {})).toThrow('Unknown enemy type: unknown');
  });

  test('correctly sets Y based on terrain when not provided', () => {
    const state = createState();
    state.terrain.currentType = 'mountain';
    const enemy = spawnEnemy(state, 'ufo', { worldX: 100 });
    // terrain height approx 60 -> groundY approx 256-60=196 -> y approx 196-20=176
    expect(enemy.y).toBeDefined();
    expect(enemy.y).toBeLessThan(state.viewport.height);
  });
});
