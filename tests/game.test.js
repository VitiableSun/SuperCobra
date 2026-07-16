'use strict';

const { createGame, FRAME_MS } = require('../src/game');
const { createState } = require('../src/state');
const { createSceneManager } = require('../src/scenes/index');

function makeMockCanvas() {
  const ctx = {
    clearRect: jest.fn(),
    fillRect: jest.fn(),
    fillText: jest.fn(),
    fillStyle: null,
    font: null,
    textAlign: null,
    canvas: null,
  };
  const canvas = {
    width: 800,
    height: 256,
    getContext: jest.fn(() => ctx),
  };
  ctx.canvas = canvas;
  return { canvas, ctx };
}

function makeMockSceneManager() {
  return {
    update: jest.fn(),
    render: jest.fn(),
  };
}

describe('createGame', () => {
  test('returns object with start, stop, tick, isRunning', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    expect(typeof game.start).toBe('function');
    expect(typeof game.stop).toBe('function');
    expect(typeof game.tick).toBe('function');
    expect(typeof game.isRunning).toBe('function');
  });

  test('calls canvas.getContext("2d") on creation', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    createGame(canvas, state, sm);
    expect(canvas.getContext).toHaveBeenCalledWith('2d');
  });
});

describe('tick', () => {
  test('calls sceneManager.update with state and a numeric dt', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.tick();
    expect(sm.update).toHaveBeenCalledTimes(1);
    const [calledState, dt] = sm.update.mock.calls[0];
    expect(calledState).toBe(state);
    expect(typeof dt).toBe('number');
    expect(dt).toBeGreaterThanOrEqual(0);
  });

  test('calls sceneManager.render with ctx and state', () => {
    const { canvas, ctx } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.tick();
    expect(sm.render).toHaveBeenCalledTimes(1);
    expect(sm.render).toHaveBeenCalledWith(ctx, state);
  });

  test('dt is 0 on first tick', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.tick();
    const dt = sm.update.mock.calls[0][1];
    expect(dt).toBe(0);
  });

  test('dt is positive on second tick', () => {
    jest.useFakeTimers();
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.tick();
    jest.advanceTimersByTime(16);
    game.tick();
    const dt = sm.update.mock.calls[1][1];
    expect(dt).toBeGreaterThan(0);
    jest.useRealTimers();
  });
});

describe('start and stop', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('isRunning is false before start', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    expect(game.isRunning()).toBe(false);
  });

  test('start sets running to true on state', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    expect(state.running).toBe(true);
    game.stop();
  });

  test('isRunning is true after start', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    expect(game.isRunning()).toBe(true);
    game.stop();
  });

  test('stop sets running to false on state', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    game.stop();
    expect(state.running).toBe(false);
  });

  test('isRunning is false after stop', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    game.stop();
    expect(game.isRunning()).toBe(false);
  });

  test('start calls tick via setInterval at FRAME_MS interval', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    expect(sm.update).not.toHaveBeenCalled();
    jest.advanceTimersByTime(FRAME_MS * 3);
    expect(sm.update.mock.calls.length).toBeGreaterThanOrEqual(2);
    game.stop();
  });

  test('stop prevents further ticks', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    jest.advanceTimersByTime(FRAME_MS * 2);
    const callsBefore = sm.update.mock.calls.length;
    game.stop();
    jest.advanceTimersByTime(FRAME_MS * 5);
    expect(sm.update.mock.calls.length).toBe(callsBefore);
  });

  test('calling start twice does not create duplicate intervals', () => {
    const { canvas } = makeMockCanvas();
    const state = createState();
    const sm = makeMockSceneManager();
    const game = createGame(canvas, state, sm);
    game.start();
    game.start();
    jest.advanceTimersByTime(FRAME_MS * 3);
    const calls = sm.update.mock.calls.length;
    game.stop();
    jest.advanceTimersByTime(FRAME_MS * 3);
    expect(sm.update.mock.calls.length).toBe(calls);
  });
});
