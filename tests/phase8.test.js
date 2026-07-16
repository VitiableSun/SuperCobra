'use strict';

// ─── helpers ─────────────────────────────────────────────────────────────────

const { createState, resetRound, resetGame, INITIAL_FUEL, BONUS_LIFE_THRESHOLD } = require('../src/state');
const { AREA_CONFIG, BASE_AREA_INDEX, getAreaStartX, getAreaAtX, getTotalLength } = require('../src/areas');
const { createAreaManager, updateAreaManager, resetAreaManager, BOOTY_OFFSET_FROM_START, LOOP_RESET_DELAY } = require('../src/areaManager');
const { createBooty, BOOTY_WIDTH, BOOTY_HEIGHT, BOOTY_COLOR } = require('../src/entities/booty');
const { renderBooty } = require('../src/entities/booty');
const { checkChopperBooty, runCollisions, rectOverlap } = require('../src/collision');
const { loadHighScore, saveHighScore, HS_KEY } = require('../src/highScore');
const gameplayScene = require('../src/scenes/gameplay');
const { getDifficultyMultiplier } = gameplayScene;

function makeState(worldX) {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = worldX || 0;
  state.terrain.seed = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  return state;
}

function makeCtx() {
  const calls = [];
  return {
    calls,
    fillStyle: '',
    font: '',
    textAlign: '',
    canvas: { width: 800, height: 300 },
    fillRect(x, y, w, h) { calls.push({ fn: 'fillRect', x, y, w, h, fillStyle: this.fillStyle }); },
    fillText(text, x, y) { calls.push({ fn: 'fillText', text, x, y }); },
    clearRect() {},
  };
}

// ─── Area 11 (Base) config ───────────────────────────────────────────────────

describe('AREA_CONFIG — Area 11 (Base)', () => {
  const baseCfg = AREA_CONFIG[BASE_AREA_INDEX];

  test('BASE_AREA_INDEX is 10', () => {
    expect(BASE_AREA_INDEX).toBe(10);
  });

  test('base config exists at index 10', () => {
    expect(baseCfg).toBeDefined();
    expect(baseCfg.index).toBe(10);
  });

  test('base is named "Base"', () => {
    expect(baseCfg.name).toBe('Base');
  });

  test('base uses city terrain', () => {
    expect(baseCfg.terrain).toBe('city');
  });

  test('base has fuelCount 0', () => {
    expect(baseCfg.fuelCount).toBe(0);
  });

  test('base has isBase flag', () => {
    expect(baseCfg.isBase).toBe(true);
  });

  test('base length is 4000', () => {
    expect(baseCfg.length).toBe(4000);
  });

  test('base spawns include smartBomb', () => {
    const hasSmartBomb = baseCfg.spawns.some(s => s.type === 'smartBomb');
    expect(hasSmartBomb).toBe(true);
  });

  test('base spawns include rovingTank with canFire=true', () => {
    const tank = baseCfg.spawns.find(s => s.type === 'rovingTank');
    expect(tank).toBeDefined();
    expect(tank.canFire).toBe(true);
  });

  test('getAreaAtX returns BASE_AREA_INDEX for worldX inside base', () => {
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    expect(getAreaAtX(baseStart + 100)).toBe(BASE_AREA_INDEX);
    expect(getAreaAtX(baseStart + 3999)).toBe(BASE_AREA_INDEX);
  });

  test('getTotalLength includes base length', () => {
    const total = getTotalLength();
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    expect(total).toBe(baseStart + baseCfg.length);
  });
});

// ─── Base area — no fuel tanks on init ───────────────────────────────────────

describe('Base area — no fuel tanks spawned', () => {
  test('no fuel tanks placed for base area on init', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    const baseEnd = baseStart + AREA_CONFIG[BASE_AREA_INDEX].length;
    const baseFuel = state.fuelTanks.filter(f => f.worldX >= baseStart && f.worldX < baseEnd);
    expect(baseFuel.length).toBe(0);
  });
});

// ─── Booty entity ─────────────────────────────────────────────────────────────

describe('createBooty', () => {
  test('returns correct shape', () => {
    const b = createBooty(500, 100);
    expect(b.worldX).toBe(500);
    expect(b.y).toBe(100);
    expect(b.width).toBe(BOOTY_WIDTH);
    expect(b.height).toBe(BOOTY_HEIGHT);
    expect(b.active).toBe(true);
    expect(b.collected).toBe(false);
    expect(b.extracted).toBe(false);
    expect(b.type).toBe('booty');
    expect(b.originWorldX).toBe(500);
    expect(b.originY).toBe(100);
  });

  test('BOOTY_COLOR is gold', () => {
    expect(BOOTY_COLOR).toBe('#ffd700');
  });
});

describe('renderBooty', () => {
  test('draws booty rect when active and not collected', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    const ctx = makeCtx();
    renderBooty(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect');
    expect(rects.length).toBeGreaterThan(0);
  });

  test('does not draw booty rect when collected', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    state.booty.collected = true;
    const ctx = makeCtx();
    renderBooty(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect' && c.fillStyle === BOOTY_COLOR);
    expect(rects.length).toBe(0);
  });

  test('does not draw booty rect when not active', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    state.booty.active = false;
    const ctx = makeCtx();
    renderBooty(ctx, state);
    const goldRects = ctx.calls.filter(c => c.fn === 'fillRect' && c.fillStyle === BOOTY_COLOR);
    expect(goldRects.length).toBe(0);
  });

  test('draws building near booty', () => {
    const state = makeState(0);
    state.booty = createBooty(200, 80);
    const ctx = makeCtx();
    renderBooty(ctx, state);
    const rects = ctx.calls.filter(c => c.fn === 'fillRect');
    expect(rects.length).toBeGreaterThanOrEqual(2);
  });

  test('renders nothing when state.booty is null', () => {
    const state = makeState(0);
    state.booty = null;
    const ctx = makeCtx();
    renderBooty(ctx, state);
    expect(ctx.calls.length).toBe(0);
  });
});

// ─── Booty placed by areaManager on base init ────────────────────────────────

describe('areaManager — booty placement', () => {
  test('state.booty is set after area manager init', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    expect(state.booty).not.toBeNull();
    expect(state.booty.type).toBe('booty');
  });

  test('booty worldX is within base area bounds', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    const baseEnd = baseStart + AREA_CONFIG[BASE_AREA_INDEX].length;
    expect(state.booty.worldX).toBeGreaterThanOrEqual(baseStart);
    expect(state.booty.worldX).toBeLessThan(baseEnd);
  });

  test('booty placed at BOOTY_OFFSET_FROM_START within base', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    expect(state.booty.worldX).toBe(baseStart + BOOTY_OFFSET_FROM_START);
  });

  test('booty is initially uncollected and active', () => {
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    expect(state.booty.active).toBe(true);
    expect(state.booty.collected).toBe(false);
    expect(state.booty.extracted).toBe(false);
  });
});

// ─── Chopper–booty collision ──────────────────────────────────────────────────

describe('checkChopperBooty', () => {
  function makeStateWithBooty(chopperX, chopperY, bootyScreenX, bootyY) {
    const state = makeState(0);
    state.chopper.x = chopperX;
    state.chopper.y = chopperY;
    state.booty = createBooty(bootyScreenX, bootyY);
    return state;
  }

  test('overlapping chopper and booty sets collected=true', () => {
    const state = makeStateWithBooty(100, 80, 100, 80);
    checkChopperBooty(state);
    expect(state.booty.collected).toBe(true);
  });

  test('non-overlapping chopper and booty leaves collected=false', () => {
    const state = makeStateWithBooty(100, 80, 600, 80);
    checkChopperBooty(state);
    expect(state.booty.collected).toBe(false);
  });

  test('no double-collect: already collected booty stays collected', () => {
    const state = makeStateWithBooty(100, 80, 100, 80);
    state.booty.collected = true;
    checkChopperBooty(state);
    expect(state.booty.collected).toBe(true);
  });

  test('inactive booty is not collected', () => {
    const state = makeStateWithBooty(100, 80, 100, 80);
    state.booty.active = false;
    checkChopperBooty(state);
    expect(state.booty.collected).toBe(false);
  });

  test('extracted booty is not collected again', () => {
    const state = makeStateWithBooty(100, 80, 100, 80);
    state.booty.extracted = true;
    checkChopperBooty(state);
    expect(state.booty.collected).toBe(false);
  });

  test('no-op when state.booty is null', () => {
    const state = makeState(0);
    state.booty = null;
    expect(() => checkChopperBooty(state)).not.toThrow();
  });

  test('no-op when state.running is false', () => {
    const state = makeStateWithBooty(100, 80, 100, 80);
    state.running = false;
    checkChopperBooty(state);
    expect(state.booty.collected).toBe(false);
  });
});

// ─── Booty destruction by weapon ─────────────────────────────────────────────

describe('booty weapon destruction', () => {
  function makeStateWithLaserAndBooty(laserWorldX, laserY, bootyWorldX, bootyY) {
    const state = makeState(0);
    state.booty = createBooty(bootyWorldX, bootyY);
    state.lasers = [{
      worldX: laserWorldX,
      y: laserY,
      width: 8,
      height: 3,
      active: true,
      type: 'laser',
    }];
    return state;
  }

  test('laser hitting uncollected booty deactivates it briefly then respawns it', () => {
    const state = makeStateWithLaserAndBooty(100, 80, 100, 80);
    const particles = [];
    runCollisions(state, function(x, y, type) { particles.push(type); });
    expect(state.booty.active).toBe(true);
    expect(state.lasers[0].active).toBe(false);
  });

  test('particle is spawned when booty is hit', () => {
    const state = makeStateWithLaserAndBooty(100, 80, 100, 80);
    const particles = [];
    runCollisions(state, function(x, y, type) { particles.push(type); });
    expect(particles.length).toBeGreaterThan(0);
  });

  test('laser hitting collected booty does not affect it', () => {
    const state = makeStateWithLaserAndBooty(100, 80, 100, 80);
    state.booty.collected = true;
    runCollisions(state, function() {});
    expect(state.booty.collected).toBe(true);
    expect(state.lasers[0].active).toBe(true);
  });

  test('bomb hitting uncollected booty respawns it', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    state.bombs = [{
      worldX: 100,
      y: 80,
      width: 6,
      height: 6,
      active: true,
      type: 'bomb',
    }];
    runCollisions(state, function() {});
    expect(state.booty.active).toBe(true);
    expect(state.bombs[0].active).toBe(false);
  });
});

// ─── Booty retry (resetRound with collected booty) ───────────────────────────

describe('resetRound — booty retry', () => {
  test('collected but not extracted booty resets to uncollected on resetRound', () => {
    const state = makeState(0);
    state.booty = createBooty(500, 100);
    state.booty.collected = true;
    state.booty.extracted = false;
    resetRound(state);
    expect(state.booty.collected).toBe(false);
    expect(state.booty.active).toBe(true);
  });

  test('booty position resets to origin on resetRound', () => {
    const state = makeState(0);
    state.booty = createBooty(500, 100);
    state.booty.collected = true;
    state.booty.worldX = 999;
    state.booty.y = 999;
    resetRound(state);
    expect(state.booty.worldX).toBe(500);
    expect(state.booty.y).toBe(100);
  });

  test('extracted booty stays extracted after resetRound', () => {
    const state = makeState(0);
    state.booty = createBooty(500, 100);
    state.booty.collected = true;
    state.booty.extracted = true;
    resetRound(state);
    expect(state.booty.extracted).toBe(true);
  });

  test('null booty does not throw on resetRound', () => {
    const state = makeState(0);
    state.booty = null;
    expect(() => resetRound(state)).not.toThrow();
  });

  test('uncollected booty is not modified by resetRound', () => {
    const state = makeState(0);
    state.booty = createBooty(500, 100);
    state.booty.collected = false;
    resetRound(state);
    expect(state.booty.collected).toBe(false);
    expect(state.booty.active).toBe(true);
  });
});

// ─── Extraction / loop reset ──────────────────────────────────────────────────

describe('extraction detection', () => {
  function makeBaseState() {
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    const baseEnd = baseStart + AREA_CONFIG[BASE_AREA_INDEX].length;
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.area.currentArea = BASE_AREA_INDEX;
    state.booty.collected = true;
    state.booty.extracted = false;
    return { state, baseStart, baseEnd };
  }

  test('extracted flag set when worldX >= baseEnd with booty collected', () => {
    const { state, baseEnd } = makeBaseState();
    state.world.worldX = baseEnd + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.booty.extracted).toBe(true);
  });

  test('MISSION COMPLETE message set on extraction', () => {
    const { state, baseEnd } = makeBaseState();
    state.world.worldX = baseEnd + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.milestone.message).toBe('MISSION COMPLETE!');
    expect(state.milestone.messageTimer).toBeGreaterThan(0);
  });

  test('pendingLoopReset set to true on extraction', () => {
    const { state, baseEnd } = makeBaseState();
    state.world.worldX = baseEnd + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.pendingLoopReset).toBe(true);
  });

  test('extraction not triggered if booty not collected', () => {
    const { state, baseEnd } = makeBaseState();
    state.booty.collected = false;
    state.world.worldX = baseEnd + 1;
    updateAreaManager(state.area, state, 0.016);
    expect(state.booty.extracted).toBe(false);
    expect(state.pendingLoopReset).toBe(false);
  });

  test('extraction not triggered if worldX < baseEnd', () => {
    const { state, baseStart } = makeBaseState();
    state.world.worldX = baseStart + 100;
    updateAreaManager(state.area, state, 0.016);
    expect(state.booty.extracted).toBe(false);
    expect(state.pendingLoopReset).toBe(false);
  });
});

describe('loop reset after extraction', () => {
  function triggerExtraction() {
    const baseStart = getAreaStartX(BASE_AREA_INDEX);
    const baseEnd = baseStart + AREA_CONFIG[BASE_AREA_INDEX].length;
    const state = makeState(0);
    updateAreaManager(state.area, state, 0.016);
    state.area.currentArea = BASE_AREA_INDEX;
    state.booty.collected = true;
    state.booty.extracted = false;
    state.world.worldX = baseEnd + 1;
    state.score = 5000;
    state.level = 1;
    state.lives = 3;
    updateAreaManager(state.area, state, 0.016);
    return state;
  }

  test('level increments after loop reset timer expires', () => {
    const state = triggerExtraction();
    expect(state.level).toBe(1);
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.level).toBe(2);
  });

  test('lives incremented by 1 (bonus chopper) after loop reset', () => {
    const state = triggerExtraction();
    const livesBefore = state.lives;
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.lives).toBe(livesBefore + 1);
  });

  test('world.worldX resets to 0 after loop reset', () => {
    const state = triggerExtraction();
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.world.worldX).toBe(0);
  });

  test('score is preserved across loop reset', () => {
    const state = triggerExtraction();
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.score).toBe(5000);
  });

  test('pendingLoopReset is cleared after loop reset', () => {
    const state = triggerExtraction();
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.pendingLoopReset).toBe(false);
  });

  test('booty is placed again (not null) after loop reset', () => {
    const state = triggerExtraction();
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.booty).not.toBeNull();
    expect(state.booty.collected).toBe(false);
    expect(state.booty.extracted).toBe(false);
  });

  test('fuel tanks repopulate after loop reset', () => {
    const state = triggerExtraction();
    updateAreaManager(state.area, state, LOOP_RESET_DELAY + 0.1);
    expect(state.fuelTanks.length).toBeGreaterThan(0);
  });
});

// ─── Bonus life at 10000 points ───────────────────────────────────────────────

describe('bonus life at 10000 points', () => {
  test('BONUS_LIFE_THRESHOLD is 10000', () => {
    expect(BONUS_LIFE_THRESHOLD).toBe(10000);
  });

  test('life awarded when score crosses 10000 for the first time', () => {
    const state = makeState(0);
    state.score = 9999;
    state.lives = 3;
    state.bonusLifeAwarded = false;
    state.fuel = INITIAL_FUEL;
    gameplayScene.update(state, 0);
    state.score = 10001;
    gameplayScene.update(state, 0);
    expect(state.lives).toBe(4);
    expect(state.bonusLifeAwarded).toBe(true);
  });

  test('no second bonus life when score crosses 20000', () => {
    const state = makeState(0);
    state.score = 10001;
    state.lives = 3;
    state.bonusLifeAwarded = true;
    state.fuel = INITIAL_FUEL;
    gameplayScene.update(state, 0);
    state.score = 20001;
    gameplayScene.update(state, 0);
    expect(state.lives).toBe(3);
  });

  test('bonusLifeAwarded is false after resetGame', () => {
    const state = makeState(0);
    state.bonusLifeAwarded = true;
    resetGame(state);
    expect(state.bonusLifeAwarded).toBe(false);
  });
});

// ─── Difficulty multiplier ────────────────────────────────────────────────────

describe('getDifficultyMultiplier', () => {
  test('level 1 returns 1.0', () => {
    expect(getDifficultyMultiplier(1)).toBeCloseTo(1.0);
  });

  test('level 2 returns 1.2', () => {
    expect(getDifficultyMultiplier(2)).toBeCloseTo(1.2);
  });

  test('level 3 returns 1.4', () => {
    expect(getDifficultyMultiplier(3)).toBeCloseTo(1.4);
  });

  test('multiplier increases monotonically with level', () => {
    for (let i = 1; i < 5; i++) {
      expect(getDifficultyMultiplier(i + 1)).toBeGreaterThan(getDifficultyMultiplier(i));
    }
  });

  test('fuel drains faster at level 2 than level 1', () => {
    const state1 = makeState(0);
    state1.level = 1;
    state1.fuel = INITIAL_FUEL;
    state1.terrain.transitionStart = 99999;

    const state2 = makeState(0);
    state2.level = 2;
    state2.fuel = INITIAL_FUEL;
    state2.terrain.transitionStart = 99999;

    const dt = 1.0;
    gameplayScene.update(state1, dt);
    gameplayScene.update(state2, dt);

    expect(state2.fuel).toBeLessThan(state1.fuel);
  });
});

// ─── High score persistence ───────────────────────────────────────────────────

describe('highScore — loadHighScore / saveHighScore', () => {
  const mockStorage = {};
  let origLocalStorage;

  beforeAll(() => {
    origLocalStorage = global.localStorage;
    global.localStorage = {
      getItem(key) { return mockStorage[key] !== undefined ? mockStorage[key] : null; },
      setItem(key, val) { mockStorage[key] = String(val); },
      removeItem(key) { delete mockStorage[key]; },
    };
  });

  afterAll(() => {
    global.localStorage = origLocalStorage;
  });

  beforeEach(() => {
    delete mockStorage[HS_KEY];
  });

  test('loadHighScore returns 0 when nothing stored', () => {
    expect(loadHighScore()).toBe(0);
  });

  test('saveHighScore then loadHighScore round-trips correctly', () => {
    saveHighScore(99999);
    expect(loadHighScore()).toBe(99999);
  });

  test('saveHighScore with 0 stores and loads 0', () => {
    saveHighScore(0);
    expect(loadHighScore()).toBe(0);
  });

  test('loadHighScore returns 0 for invalid stored value', () => {
    mockStorage[HS_KEY] = 'not-a-number';
    expect(loadHighScore()).toBe(0);
  });

  test('loadHighScore returns 0 in Node (no localStorage) gracefully', () => {
    const orig = global.localStorage;
    global.localStorage = undefined;
    const result = loadHighScore();
    expect(result).toBe(0);
    global.localStorage = orig;
  });
});

// ─── HUD — booty-secured indicator ───────────────────────────────────────────

describe('hud — booty-secured indicator', () => {
  const { renderHUD } = require('../src/hud');

  test('renders BOOTY SECURED text when booty collected and not extracted', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    state.booty.collected = true;
    state.booty.extracted = false;
    const ctx = makeCtx();
    renderHUD(ctx, state);
    const texts = ctx.calls.filter(c => c.fn === 'fillText' && c.text === 'BOOTY SECURED');
    expect(texts.length).toBeGreaterThan(0);
  });

  test('does not render BOOTY SECURED when booty not collected', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    state.booty.collected = false;
    const ctx = makeCtx();
    renderHUD(ctx, state);
    const texts = ctx.calls.filter(c => c.fn === 'fillText' && c.text === 'BOOTY SECURED');
    expect(texts.length).toBe(0);
  });

  test('does not render BOOTY SECURED when booty extracted', () => {
    const state = makeState(0);
    state.booty = createBooty(100, 80);
    state.booty.collected = true;
    state.booty.extracted = true;
    const ctx = makeCtx();
    renderHUD(ctx, state);
    const texts = ctx.calls.filter(c => c.fn === 'fillText' && c.text === 'BOOTY SECURED');
    expect(texts.length).toBe(0);
  });

  test('does not render BOOTY SECURED when booty is null', () => {
    const state = makeState(0);
    state.booty = null;
    const ctx = makeCtx();
    renderHUD(ctx, state);
    const texts = ctx.calls.filter(c => c.fn === 'fillText' && c.text === 'BOOTY SECURED');
    expect(texts.length).toBe(0);
  });
});

// ─── resetGame — full state reset ────────────────────────────────────────────

describe('resetGame — phase 8 fields', () => {
  test('resetGame clears booty', () => {
    const state = makeState(0);
    state.booty = createBooty(500, 100);
    resetGame(state);
    expect(state.booty).toBeNull();
  });

  test('resetGame resets pendingLoopReset', () => {
    const state = makeState(0);
    state.pendingLoopReset = true;
    state.loopResetTimer = 2.5;
    resetGame(state);
    expect(state.pendingLoopReset).toBe(false);
    expect(state.loopResetTimer).toBe(0);
  });

  test('resetGame resets level to 1', () => {
    const state = makeState(0);
    state.level = 5;
    resetGame(state);
    expect(state.level).toBe(1);
  });
});

// ─── gameover — highScore update ─────────────────────────────────────────────

describe('gameover — highScore update', () => {
  const gameoverScene = require('../src/scenes/gameover');

  test('highScore updated when score > highScore on gameover update', () => {
    const state = makeState(0);
    state.score = 5000;
    state.highScore = 3000;
    gameoverScene.update(state, 0.016);
    expect(state.highScore).toBe(5000);
  });

  test('highScore not overwritten when score < highScore', () => {
    const state = makeState(0);
    state.score = 1000;
    state.highScore = 9000;
    gameoverScene.update(state, 0.016);
    expect(state.highScore).toBe(9000);
  });
});

// ─── gameplay — pendingLoopReset pauses normal update ────────────────────────

describe('gameplay — pendingLoopReset guard', () => {
  test('chopper is not updated during pendingLoopReset', () => {
    const state = makeState(0);
    state.pendingLoopReset = true;
    state.loopResetTimer = 1.0;
    const initialChopperY = state.chopper.y;
    gameplayScene.update(state, 0.016);
    expect(state.chopper.y).toBe(initialChopperY);
  });
});
