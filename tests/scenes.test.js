'use strict';

const { createSceneManager } = require('../src/scenes/index');
const { createState } = require('../src/state');
const { CHOPPER_WIDTH, CHOPPER_HEIGHT } = require('../src/entities/chopper');

function makeMockScene(name) {
  return {
    name,
    update: jest.fn(),
    render: jest.fn(),
  };
}

function makeMockCtx() {
  return {
    clearRect: jest.fn(),
    fillRect: jest.fn(),
    fillText: jest.fn(),
    fillStyle: null,
    font: null,
    textAlign: null,
    canvas: { width: 800, height: 256 },
  };
}

describe('createSceneManager', () => {
  test('returns an object with expected methods', () => {
    const sm = createSceneManager();
    expect(typeof sm.register).toBe('function');
    expect(typeof sm.switchTo).toBe('function');
    expect(typeof sm.getCurrent).toBe('function');
    expect(typeof sm.update).toBe('function');
    expect(typeof sm.render).toBe('function');
  });

  test('getCurrent returns null before any scene is set', () => {
    const sm = createSceneManager();
    expect(sm.getCurrent()).toBeNull();
  });
});

describe('register and switchTo', () => {
  test('switchTo sets the current scene', () => {
    const sm = createSceneManager();
    const state = createState();
    const title = makeMockScene('title');
    sm.register('title', title);
    sm.switchTo('title', state);
    expect(sm.getCurrent()).toBe(title);
  });

  test('switchTo updates state.scene', () => {
    const sm = createSceneManager();
    const state = createState();
    const gameplay = makeMockScene('gameplay');
    sm.register('gameplay', gameplay);
    sm.switchTo('gameplay', state);
    expect(state.scene).toBe('gameplay');
  });

  test('switchTo without state does not throw', () => {
    const sm = createSceneManager();
    const title = makeMockScene('title');
    sm.register('title', title);
    expect(() => sm.switchTo('title')).not.toThrow();
  });

  test('switchTo throws for unregistered scene', () => {
    const sm = createSceneManager();
    expect(() => sm.switchTo('nonexistent')).toThrow();
  });
});

describe('update', () => {
  test('calls current scene update with state and dt', () => {
    const sm = createSceneManager();
    const state = createState();
    const title = makeMockScene('title');
    sm.register('title', title);
    sm.switchTo('title', state);
    sm.update(state, 0.016);
    expect(title.update).toHaveBeenCalledTimes(1);
    expect(title.update).toHaveBeenCalledWith(state, 0.016);
  });

  test('does not throw when no scene is set', () => {
    const sm = createSceneManager();
    const state = createState();
    expect(() => sm.update(state, 0.016)).not.toThrow();
  });

  test('auto-transitions to new scene when state.scene changes during update', () => {
    const sm = createSceneManager();
    const state = createState();

    const gameplay = makeMockScene('gameplay');
    const titleScene = {
      name: 'title',
      update: jest.fn((s) => { s.scene = 'gameplay'; }),
      render: jest.fn(),
    };

    sm.register('title', titleScene);
    sm.register('gameplay', gameplay);
    sm.switchTo('title', state);

    sm.update(state, 0.016);

    expect(sm.getCurrent()).toBe(gameplay);
  });
});

describe('render', () => {
  test('calls current scene render with ctx and state', () => {
    const sm = createSceneManager();
    const state = createState();
    const ctx = makeMockCtx();
    const title = makeMockScene('title');
    sm.register('title', title);
    sm.switchTo('title', state);
    sm.render(ctx, state);
    expect(title.render).toHaveBeenCalledTimes(1);
    expect(title.render).toHaveBeenCalledWith(ctx, state);
  });

  test('does not throw when no scene is set', () => {
    const sm = createSceneManager();
    const state = createState();
    const ctx = makeMockCtx();
    expect(() => sm.render(ctx, state)).not.toThrow();
  });
});

describe('placeholder scenes', () => {
  const titleScene = require('../src/scenes/title');
  const gameplayScene = require('../src/scenes/gameplay');
  const gameoverScene = require('../src/scenes/gameover');

  test('title scene has update and render', () => {
    expect(typeof titleScene.update).toBe('function');
    expect(typeof titleScene.render).toBe('function');
  });

  test('gameplay scene has update and render', () => {
    expect(typeof gameplayScene.update).toBe('function');
    expect(typeof gameplayScene.render).toBe('function');
  });

  test('gameover scene has update and render', () => {
    expect(typeof gameoverScene.update).toBe('function');
    expect(typeof gameoverScene.render).toBe('function');
  });

  test('title scene transitions to gameplay on Enter', () => {
    const state = createState();
    state.viewport = { width: 800, height: 300 };
    state.keys['Enter'] = true;
    titleScene.update(state, 0.016);
    expect(state.scene).toBe('gameplay');
  });

  test('title scene transitions to gameplay on Space', () => {
    const state = createState();
    state.viewport = { width: 800, height: 300 };
    state.keys['Space'] = true;
    titleScene.update(state, 0.016);
    expect(state.scene).toBe('gameplay');
  });

  test('title scene spawns chopper within playable bounds on transition', () => {
    const state = createState();
    state.viewport = { width: 800, height: 300 };
    state.keys['Enter'] = true;
    titleScene.update(state, 0.016);
    const { getSampledHeight, getSampledCeilingHeight } = require('../src/terrain');
    const worldX = state.chopper.x + state.world.worldX + state.chopper.width / 2;
    const groundY = state.viewport.height - getSampledHeight(state.terrain, worldX);
    const ceilH = getSampledCeilingHeight(state.terrain, worldX);
    if (ceilH !== null) {
      const ceilY = state.viewport.height - ceilH;
      expect(state.chopper.y).toBeGreaterThanOrEqual(ceilY);
    } else {
      expect(state.chopper.y + state.chopper.height).toBeLessThanOrEqual(groundY);
    }
  });

  test('title scene does not transition without input', () => {
    const state = createState();
    titleScene.update(state, 0.016);
    expect(state.scene).toBe('title');
  });

  test('gameplay scene transitions to gameover when lives <= 0', () => {
    const state = createState();
    state.scene = 'gameplay';
    state.lives = 0;
    gameplayScene.update(state, 0.016);
    expect(state.scene).toBe('gameover');
  });

  test('gameplay scene drains fuel over time', () => {
    const state = createState();
    state.scene = 'gameplay';
    state.lives = 3;
    state.running = true;
    state.terrain.currentType = 'mountain';
    state.terrain.nextType = 'mountain';
    state.terrain.transitionStart = 99999;
    const fuelBefore = state.fuel;
    gameplayScene.update(state, 1.0);
    expect(state.fuel).toBeLessThan(fuelBefore);
  });

  test('gameover scene transitions to title on Enter', () => {
    const state = createState();
    state.scene = 'gameover';
    state.keys['Enter'] = true;
    gameoverScene.update(state, 0.016);
    expect(state.scene).toBe('title');
  });

  test('gameover scene updates highScore if score is higher', () => {
    const state = createState();
    state.scene = 'gameover';
    state.score = 5000;
    state.highScore = 3000;
    state.keys['Enter'] = true;
    gameoverScene.update(state, 0.016);
    expect(state.highScore).toBe(5000);
  });

  test('gameover scene does not lower highScore', () => {
    const state = createState();
    state.scene = 'gameover';
    state.score = 100;
    state.highScore = 9999;
    state.keys['Enter'] = true;
    gameoverScene.update(state, 0.016);
    expect(state.highScore).toBe(9999);
  });

  test('gameplay scene renders terrain and chopper', () => {
    const state = createState();
    state.scene = 'gameplay';
    state.viewport = { width: 800, height: 300 };
    
    const ctx = {
      clearRect: jest.fn(),
      fillRect: jest.fn(),
      fillText: jest.fn(),
      beginPath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      closePath: jest.fn(),
      fill: jest.fn(),
      fillStyle: null,
      font: null,
      textAlign: null,
      canvas: { width: 800, height: 300 },
    };
    gameplayScene.update(state, 0.016);
    gameplayScene.render(ctx, state);
    
    // Terrain is rendered via fill(), not fillRect()
    expect(ctx.fill).toHaveBeenCalled();
    
    // Chopper is rendered via fillRect() — multi-rect sprite, check at least one rect near chopper position
    const calls = ctx.fillRect.mock.calls;
    const cx = Math.floor(state.chopper.x);
    const cy = Math.floor(state.chopper.y);
    const chopperDraw = calls.find(args =>
      args[0] >= cx - 6 && args[0] <= cx + CHOPPER_WIDTH &&
      args[1] >= cy - 4 && args[1] <= cy + CHOPPER_HEIGHT + 2
    );
    expect(chopperDraw).toBeDefined();
  });
});
