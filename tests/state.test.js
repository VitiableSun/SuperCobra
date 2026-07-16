'use strict';

const { createState, resetRound, resetGame, INITIAL_LIVES, INITIAL_FUEL, FUEL_DEATH_REFILL } = require('../src/state');

describe('createState', () => {
  test('returns an object with all required fields', () => {
    const state = createState();
    expect(state).toHaveProperty('scene');
    expect(state).toHaveProperty('score');
    expect(state).toHaveProperty('highScore');
    expect(state).toHaveProperty('lives');
    expect(state).toHaveProperty('fuel');
    expect(state).toHaveProperty('level');
    expect(state).toHaveProperty('running');
    expect(state).toHaveProperty('keys');
  });

  test('initial scene is "title"', () => {
    const state = createState();
    expect(state.scene).toBe('title');
  });

  test('initial score is 0', () => {
    const state = createState();
    expect(state.score).toBe(0);
  });

  test('initial highScore is 0', () => {
    const state = createState();
    expect(state.highScore).toBe(0);
  });

  test('initial lives equals INITIAL_LIVES', () => {
    const state = createState();
    expect(state.lives).toBe(INITIAL_LIVES);
  });

  test('initial fuel equals INITIAL_FUEL', () => {
    const state = createState();
    expect(state.fuel).toBe(INITIAL_FUEL);
  });

  test('initial level is 1', () => {
    const state = createState();
    expect(state.level).toBe(1);
  });

  test('initial running is false', () => {
    const state = createState();
    expect(state.running).toBe(false);
  });

  test('initial keys is an empty object', () => {
    const state = createState();
    expect(state.keys).toEqual({});
  });

  test('each call returns a distinct object', () => {
    const a = createState();
    const b = createState();
    expect(a).not.toBe(b);
    expect(a.keys).not.toBe(b.keys);
  });
});

describe('resetRound', () => {
  test('adds FUEL_DEATH_REFILL to fuel on death, capped at INITIAL_FUEL', () => {
    const state = createState();
    state.fuel = 500;
    resetRound(state);
    expect(state.fuel).toBe(500 + FUEL_DEATH_REFILL);
  });

  test('does not exceed INITIAL_FUEL when fuel is already near max', () => {
    const state = createState();
    state.fuel = INITIAL_FUEL - 100;
    resetRound(state);
    expect(state.fuel).toBe(INITIAL_FUEL);
  });

  test('does not change score', () => {
    const state = createState();
    state.score = 1234;
    resetRound(state);
    expect(state.score).toBe(1234);
  });
});

describe('resetGame', () => {
  test('resets scene to "title"', () => {
    const state = createState();
    state.scene = 'gameover';
    resetGame(state);
    expect(state.scene).toBe('title');
  });

  test('resets score to 0', () => {
    const state = createState();
    state.score = 9999;
    resetGame(state);
    expect(state.score).toBe(0);
  });

  test('resets lives to INITIAL_LIVES', () => {
    const state = createState();
    state.lives = 0;
    resetGame(state);
    expect(state.lives).toBe(INITIAL_LIVES);
  });

  test('resets fuel to INITIAL_FUEL', () => {
    const state = createState();
    state.fuel = 0;
    resetGame(state);
    expect(state.fuel).toBe(INITIAL_FUEL);
  });

  test('resets level to 1', () => {
    const state = createState();
    state.level = 5;
    resetGame(state);
    expect(state.level).toBe(1);
  });

  test('resets running to false', () => {
    const state = createState();
    state.running = true;
    resetGame(state);
    expect(state.running).toBe(false);
  });

  test('resets keys to empty object', () => {
    const state = createState();
    state.keys['ArrowUp'] = true;
    resetGame(state);
    expect(state.keys).toEqual({});
  });
});
