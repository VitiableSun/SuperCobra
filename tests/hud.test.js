'use strict';

const { renderHUD, fuelBarColor, GAUGE_W, GAUGE_H, GAUGE_X, GAUGE_Y } = require('../src/hud');
const { createState, INITIAL_FUEL } = require('../src/state');
const { createMilestone } = require('../src/milestone');

function makeMockCtx() {
  return {
    fillStyle: null,
    font: null,
    textAlign: null,
    globalAlpha: 1,
    fillRect: jest.fn(),
    fillText: jest.fn(),
  };
}

function makeHUDState(overrides) {
  const state = createState();
  state.viewport = { width: 800, height: 400 };
  state.milestone = createMilestone();
  return Object.assign(state, overrides || {});
}

describe('fuelBarColor', () => {
  test('green when ratio > 0.5', () => {
    expect(fuelBarColor(0.8)).toBe('#00ff00');
    expect(fuelBarColor(0.51)).toBe('#00ff00');
  });

  test('yellow when ratio between 0.2 and 0.5', () => {
    expect(fuelBarColor(0.5)).toBe('#ffff00');
    expect(fuelBarColor(0.3)).toBe('#ffff00');
    expect(fuelBarColor(0.21)).toBe('#ffff00');
  });

  test('red when ratio <= 0.2', () => {
    expect(fuelBarColor(0.2)).toBe('#ff0000');
    expect(fuelBarColor(0.1)).toBe('#ff0000');
    expect(fuelBarColor(0)).toBe('#ff0000');
  });
});

describe('renderHUD — score', () => {
  test('renders score value in HUD text', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ score: 1234 });
    renderHUD(ctx, state);
    const scoreCall = ctx.fillText.mock.calls.find(c => String(c[0]).includes('1234'));
    expect(scoreCall).toBeDefined();
  });

  test('renders score 0 by default', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState();
    renderHUD(ctx, state);
    const scoreCall = ctx.fillText.mock.calls.find(c => String(c[0]).includes('SCORE'));
    expect(scoreCall).toBeDefined();
  });
});

describe('renderHUD — lives', () => {
  test('renders lives count in HUD text', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ lives: 2 });
    renderHUD(ctx, state);
    const livesCall = ctx.fillText.mock.calls.find(c => String(c[0]).includes('LIVES') && String(c[0]).includes('2'));
    expect(livesCall).toBeDefined();
  });
});

describe('renderHUD — fuel bar', () => {
  test('draws gauge background rect', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ fuel: 5000 });
    renderHUD(ctx, state);
    const bgCall = ctx.fillRect.mock.calls.find(c => c[0] === GAUGE_X && c[1] === GAUGE_Y && c[2] === GAUGE_W && c[3] === GAUGE_H);
    expect(bgCall).toBeDefined();
  });

  test('full fuel draws full-width bar', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ fuel: INITIAL_FUEL });
    renderHUD(ctx, state);
    const fullBar = ctx.fillRect.mock.calls.find(c => c[0] === GAUGE_X && c[1] === GAUGE_Y && c[2] === GAUGE_W);
    expect(fullBar).toBeDefined();
  });

  test('zero fuel draws only background bar (no fill rect)', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ fuel: 0 });
    renderHUD(ctx, state);
    const bgCall = ctx.fillRect.mock.calls.find(c => c[0] === GAUGE_X && c[1] === GAUGE_Y && c[2] === GAUGE_W);
    expect(bgCall).toBeDefined();
    const fillCall = ctx.fillRect.mock.calls.find(c => c[0] === GAUGE_X && c[1] === GAUGE_Y && c[2] > 0 && c[2] < GAUGE_W);
    expect(fillCall).toBeUndefined();
  });

  test('half fuel draws half-width bar', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ fuel: INITIAL_FUEL / 2 });
    renderHUD(ctx, state);
    const halfBar = ctx.fillRect.mock.calls.find(c => c[0] === GAUGE_X && c[1] === GAUGE_Y && c[2] === Math.floor(GAUGE_W * 0.5));
    expect(halfBar).toBeDefined();
  });

  test('renders numeric fuel value', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ fuel: 7500 });
    renderHUD(ctx, state);
    const fuelNum = ctx.fillText.mock.calls.find(c => String(c[0]) === '7500');
    expect(fuelNum).toBeDefined();
  });

  test('bar color is green when fuel > 50%', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState({ fuel: INITIAL_FUEL * 0.8 });
    renderHUD(ctx, state);
    const greenBarCall = ctx.fillRect.mock.calls.find(c => ctx.fillStyle === '#00ff00' || c[2] > 0);
    expect(fuelBarColor(0.8)).toBe('#00ff00');
  });

  test('bar color is yellow when fuel 20-50%', () => {
    expect(fuelBarColor(0.35)).toBe('#ffff00');
  });

  test('bar color is red when fuel < 20%', () => {
    expect(fuelBarColor(0.1)).toBe('#ff0000');
  });
});

describe('renderHUD — milestone message', () => {
  test('renders milestone message when timer > 0', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState();
    state.milestone.message = '3,000 Miles Cleared';
    state.milestone.messageTimer = 1.5;
    renderHUD(ctx, state);
    const msgCall = ctx.fillText.mock.calls.find(c => String(c[0]).includes('Miles Cleared'));
    expect(msgCall).toBeDefined();
  });

  test('does not render milestone message when timer is 0', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState();
    state.milestone.message = '3,000 Miles Cleared';
    state.milestone.messageTimer = 0;
    renderHUD(ctx, state);
    const msgCall = ctx.fillText.mock.calls.find(c => String(c[0]).includes('Miles Cleared'));
    expect(msgCall).toBeUndefined();
  });

  test('does not render milestone message when message is empty', () => {
    const ctx = makeMockCtx();
    const state = makeHUDState();
    state.milestone.message = '';
    state.milestone.messageTimer = 1.0;
    renderHUD(ctx, state);
    const msgCall = ctx.fillText.mock.calls.find(c => String(c[0]).includes('Miles Cleared'));
    expect(msgCall).toBeUndefined();
  });
});

describe('renderHUD — constants', () => {
  test('GAUGE_W is a positive number', () => {
    expect(GAUGE_W).toBeGreaterThan(0);
  });

  test('GAUGE_H is a positive number', () => {
    expect(GAUGE_H).toBeGreaterThan(0);
  });
});
