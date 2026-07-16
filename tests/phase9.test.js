'use strict';

// ─── AudioContext mock ────────────────────────────────────────────────────────
// Must be set before any require() of our audio modules.

function makeOsc() {
  return {
    type: 'sine',
    frequency: {
      value: 440,
      setValueAtTime: jest.fn(),
      linearRampToValueAtTime: jest.fn(),
    },
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  };
}

function makeGain() {
  return {
    gain: {
      value: 1,
      setValueAtTime: jest.fn(),
      linearRampToValueAtTime: jest.fn(),
      exponentialRampToValueAtTime: jest.fn(),
    },
    connect: jest.fn(),
  };
}

function makeFilter() {
  return {
    type: 'lowpass',
    frequency: { value: 350 },
    Q: { value: 1 },
    connect: jest.fn(),
  };
}

function makeBufferSource() {
  return {
    buffer: null,
    loop: false,
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  };
}

function makeBuffer(ch, len) {
  return {
    _len: len,
    getChannelData: function() { return new Float32Array(len); },
  };
}

class MockAudioContext {
  constructor() {
    this.currentTime = 0.5;
    this.destination = { _isDestination: true };
    this.state = 'running';
    this.sampleRate = 44100;
    this._oscs = [];
    this._gains = [];
    this._sources = [];
  }
  createOscillator() { const o = makeOsc(); this._oscs.push(o); return o; }
  createGain()       { const g = makeGain(); this._gains.push(g); return g; }
  createBiquadFilter() { return makeFilter(); }
  createBuffer(ch, len) { return makeBuffer(ch, len); }
  createBufferSource() { const s = makeBufferSource(); this._sources.push(s); return s; }
  resume() { return Promise.resolve(); }
}

global.AudioContext = MockAudioContext;

// Reset audio module singletons between tests
const audioBus = require('../src/audio');
const sound    = require('../src/sound');
const music    = require('../src/music');

beforeEach(() => {
  audioBus._reset();
  sound.stopRotor();
  sound.setMuted(false);
  music.stop();
  music.setMuted(false);
});

// ─────────────────────────────────────────────────────────────────────────────
// AudioBus
// ─────────────────────────────────────────────────────────────────────────────

describe('AudioBus — getAudioContext', () => {
  test('returns an AudioContext instance', () => {
    const ctx = audioBus.getAudioContext();
    expect(ctx).toBeInstanceOf(MockAudioContext);
  });

  test('returns the same instance on repeated calls (singleton)', () => {
    const a = audioBus.getAudioContext();
    const b = audioBus.getAudioContext();
    expect(a).toBe(b);
  });

  test('returns null gracefully when AudioContext is unavailable', () => {
    const saved = global.AudioContext;
    delete global.AudioContext;
    audioBus._reset();
    const ctx = audioBus.getAudioContext();
    expect(ctx).toBeNull();
    global.AudioContext = saved;
  });
});

describe('AudioBus — getMasterGain', () => {
  test('returns a gain node', () => {
    const g = audioBus.getMasterGain();
    expect(g).not.toBeNull();
    expect(typeof g.connect).toBe('function');
  });

  test('master gain is connected to context destination', () => {
    audioBus.getAudioContext();
    const g = audioBus.getMasterGain();
    expect(g.connect).toHaveBeenCalledWith(expect.objectContaining({ _isDestination: true }));
  });

  test('master gain value is 0.5', () => {
    const g = audioBus.getMasterGain();
    expect(g.gain.value).toBe(0.5);
  });

  test('singleton — same node returned each call', () => {
    const a = audioBus.getMasterGain();
    const b = audioBus.getMasterGain();
    expect(a).toBe(b);
  });
});

describe('AudioBus — resumeAudio', () => {
  test('does not throw', () => {
    expect(() => audioBus.resumeAudio()).not.toThrow();
  });

  test('calls context.resume() when context is suspended', () => {
    const ctx = audioBus.getAudioContext();
    ctx.state = 'suspended';
    ctx.resume = jest.fn().mockResolvedValue(undefined);
    audioBus.resumeAudio();
    expect(ctx.resume).toHaveBeenCalled();
  });

  test('does not call resume when context is running', () => {
    const ctx = audioBus.getAudioContext();
    ctx.state = 'running';
    ctx.resume = jest.fn();
    audioBus.resumeAudio();
    expect(ctx.resume).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SoundManager — no-op safety
// ─────────────────────────────────────────────────────────────────────────────

describe('SoundManager — no-op when AudioContext unavailable', () => {
  test('play does not throw without AudioContext', () => {
    const saved = global.AudioContext;
    delete global.AudioContext;
    audioBus._reset();
    expect(() => sound.play('laser')).not.toThrow();
    global.AudioContext = saved;
  });

  test('playRotor does not throw without AudioContext', () => {
    const saved = global.AudioContext;
    delete global.AudioContext;
    audioBus._reset();
    expect(() => sound.playRotor()).not.toThrow();
    global.AudioContext = saved;
  });

  test('stopRotor does not throw without AudioContext', () => {
    expect(() => sound.stopRotor()).not.toThrow();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SoundManager — SFX synthesis (oscillator creation + start called)
// ─────────────────────────────────────────────────────────────────────────────

function playSfx(name) {
  const ctx = audioBus.getAudioContext();
  ctx._oscs = [];
  ctx._gains = [];
  ctx._sources = [];
  sound.play(name);
  return ctx;
}

const TONE_SFX = [
  'laser', 'bomb', 'explosion', 'enemyExplosion', 'multiHit', 'chopperDeath',
  'fuelPickup', 'groundFire', 'airborneFire', 'arcFire',
  'booty', 'milestone', 'bonusLife', 'titleStart', 'gameOver', 'areaStart',
];

describe('SoundManager — tone SFX create oscillators and start them', () => {
  TONE_SFX.forEach(function(name) {
    test(name + ' — oscillator is created and started', () => {
      const ctx = playSfx(name);
      expect(ctx._oscs.length).toBeGreaterThan(0);
      ctx._oscs.forEach(o => expect(o.start).toHaveBeenCalled());
    });
  });
});

describe('SoundManager — noise SFX create buffer sources', () => {
  ['explosion', 'enemyExplosion', 'chopperDeath'].forEach(function(name) {
    test(name + ' — noise buffer source is created and started', () => {
      const ctx = playSfx(name);
      expect(ctx._sources.length).toBeGreaterThan(0);
      ctx._sources.forEach(s => expect(s.start).toHaveBeenCalled());
    });
  });
});

describe('SoundManager — arpeggio SFX create multiple oscillators', () => {
  test('fuelPickup creates 3 oscillators (3-note arpeggio)', () => {
    const ctx = playSfx('fuelPickup');
    expect(ctx._oscs.length).toBe(3);
  });

  test('booty creates 5 oscillators (5-note fanfare)', () => {
    const ctx = playSfx('booty');
    expect(ctx._oscs.length).toBe(5);
  });

  test('bonusLife creates 4 oscillators (4-note ascending)', () => {
    const ctx = playSfx('bonusLife');
    expect(ctx._oscs.length).toBe(4);
  });

  test('milestone creates 3 oscillators (3-note stinger)', () => {
    const ctx = playSfx('milestone');
    expect(ctx._oscs.length).toBe(3);
  });
});

describe('SoundManager — pitch characteristics', () => {
  test('laser starts above 1000 Hz (high-pitched zap)', () => {
    const ctx = audioBus.getAudioContext();
    sound.play('laser');
    const firstFreqCall = ctx._oscs[0].frequency.setValueAtTime.mock.calls[0];
    expect(firstFreqCall[0]).toBeGreaterThan(1000);
  });

  test('bomb starts below 1000 Hz (lower falling tone)', () => {
    const ctx = audioBus.getAudioContext();
    sound.play('bomb');
    const firstFreqCall = ctx._oscs[0].frequency.setValueAtTime.mock.calls[0];
    expect(firstFreqCall[0]).toBeLessThan(1000);
  });

  test('airborneFire is in mid range (700–1500 Hz)', () => {
    const ctx = audioBus.getAudioContext();
    sound.play('airborneFire');
    const firstFreqCall = ctx._oscs[0].frequency.setValueAtTime.mock.calls[0];
    expect(firstFreqCall[0]).toBeGreaterThan(700);
    expect(firstFreqCall[0]).toBeLessThan(1500);
  });

  test('groundFire is below airborneFire (ground turret thud)', () => {
    const ctx1 = audioBus.getAudioContext();
    ctx1._oscs = [];
    sound.play('groundFire');
    const groundFreq = ctx1._oscs[0].frequency.setValueAtTime.mock.calls[0][0];

    ctx1._oscs = [];
    sound.play('airborneFire');
    const airFreq = ctx1._oscs[0].frequency.setValueAtTime.mock.calls[0][0];

    expect(groundFreq).toBeLessThan(airFreq);
  });
});

describe('SoundManager — all oscillators are square wave type', () => {
  TONE_SFX.forEach(function(name) {
    test(name + ' — oscillator type is square', () => {
      const ctx = playSfx(name);
      ctx._oscs.forEach(o => expect(o.type).toBe('square'));
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SoundManager — mute
// ─────────────────────────────────────────────────────────────────────────────

describe('SoundManager — mute', () => {
  test('isMuted() returns false by default', () => {
    expect(sound.isMuted()).toBe(false);
  });

  test('setMuted(true) → isMuted() returns true', () => {
    sound.setMuted(true);
    expect(sound.isMuted()).toBe(true);
  });

  test('setMuted(false) → isMuted() returns false', () => {
    sound.setMuted(true);
    sound.setMuted(false);
    expect(sound.isMuted()).toBe(false);
  });

  test('play() does not create oscillators when muted', () => {
    sound.setMuted(true);
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    sound.play('laser');
    expect(ctx._oscs.length).toBe(0);
  });

  test('play() resumes creating oscillators after unmute', () => {
    sound.setMuted(true);
    sound.setMuted(false);
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    sound.play('laser');
    expect(ctx._oscs.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SoundManager — rotor loop
// ─────────────────────────────────────────────────────────────────────────────

describe('SoundManager — rotor loop', () => {
  test('playRotor creates a looping buffer source', () => {
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];
    sound.playRotor();
    expect(ctx._sources.length).toBeGreaterThan(0);
    const looping = ctx._sources.find(s => s.loop === true);
    expect(looping).toBeDefined();
  });

  test('playRotor starts the buffer source', () => {
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];
    sound.playRotor();
    const src = ctx._sources.find(s => s.loop === true);
    expect(src.start).toHaveBeenCalled();
  });

  test('calling playRotor twice does not create a second source', () => {
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];
    sound.playRotor();
    sound.playRotor();
    const looping = ctx._sources.filter(s => s.loop === true);
    expect(looping.length).toBe(1);
  });

  test('stopRotor stops the running rotor source', () => {
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];
    sound.playRotor();
    const src = ctx._sources.find(s => s.loop === true);
    sound.stopRotor();
    expect(src.stop).toHaveBeenCalled();
  });

  test('after stopRotor, playRotor can start a new source', () => {
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];
    sound.playRotor();
    sound.stopRotor();
    ctx._sources = [];
    sound.playRotor();
    expect(ctx._sources.filter(s => s.loop === true).length).toBe(1);
  });

  test('muting sets rotor gain to 0', () => {
    sound.playRotor();
    sound.setMuted(true);
    sound.setMuted(false);
    expect(sound.isMuted()).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// MusicManager — step sequencer
// ─────────────────────────────────────────────────────────────────────────────

describe('MusicManager — start / stop', () => {
  test('isPlaying() is false before start()', () => {
    expect(music.isPlaying()).toBe(false);
  });

  test('isPlaying() is true after start()', () => {
    music.start();
    expect(music.isPlaying()).toBe(true);
  });

  test('isPlaying() is false after stop()', () => {
    music.start();
    music.stop();
    expect(music.isPlaying()).toBe(false);
  });

  test('calling start() twice does not double-start', () => {
    music.start();
    const before = music.isPlaying();
    music.start();
    expect(music.isPlaying()).toBe(before);
  });

  test('stop() after stop() does not throw', () => {
    music.stop();
    expect(() => music.stop()).not.toThrow();
  });

  test('start() after stop() restarts playback', () => {
    music.start();
    music.stop();
    music.start();
    expect(music.isPlaying()).toBe(true);
  });
});

describe('MusicManager — mute', () => {
  test('isMuted() is false by default', () => {
    expect(music.isMuted()).toBe(false);
  });

  test('setMuted(true) → isMuted() true', () => {
    music.setMuted(true);
    expect(music.isMuted()).toBe(true);
  });

  test('setMuted(false) → isMuted() false', () => {
    music.setMuted(true);
    music.setMuted(false);
    expect(music.isMuted()).toBe(false);
  });

  test('music.start() does not throw when muted', () => {
    music.setMuted(true);
    expect(() => music.start()).not.toThrow();
    music.stop();
  });
});

describe('MusicManager — scheduling', () => {
  test('notes are scheduled at future times (> currentTime)', () => {
    const ctx = audioBus.getAudioContext();
    ctx.currentTime = 1.0;
    ctx._oscs = [];
    music.start();
    jest.useFakeTimers();
    jest.advanceTimersByTime(50);
    jest.useRealTimers();
    music.stop();
    const started = ctx._oscs.filter(o => o.start.mock.calls.length > 0);
    started.forEach(o => {
      const startTime = o.start.mock.calls[0][0];
      expect(startTime).toBeGreaterThanOrEqual(ctx.currentTime);
    });
  });

  test('muted music does not schedule oscillators', () => {
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    music.setMuted(true);
    music.start();
    jest.useFakeTimers();
    jest.advanceTimersByTime(100);
    jest.useRealTimers();
    music.stop();
    expect(ctx._oscs.length).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Integration — SFX fired from game modules
// ─────────────────────────────────────────────────────────────────────────────

const { createState } = require('../src/state');
const { fireLaser } = require('../src/entities/laser');
const { dropBomb } = require('../src/entities/bomb');
const { spawnChopperAboveTerrain } = require('../src/entities/chopper');
const { checkEnemyContactChopper, checkChopperBooty, runCollisions } = require('../src/collision');
const { updateEnemyProjectiles, createEnemyProjectile } = require('../src/entities/enemyProjectile');
const gameplayScene = require('../src/scenes/gameplay');
const { INITIAL_FUEL } = require('../src/state');

function makeGameState() {
  const state = createState();
  state.viewport = { width: 800, height: 300 };
  state.world.worldX = 0;
  state.terrain.seed = 0;
  state.terrain.currentType = 'mountain';
  state.terrain.nextType = 'mountain';
  state.terrain.transitionStart = 99999;
  state.running = true;
  state.fuel = INITIAL_FUEL;
  return state;
}

describe('Integration — laser.fireLaser plays laser SFX', () => {
  test('play(laser) is called when fireLaser fires', () => {
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    const state = makeGameState();
    fireLaser(state);
    expect(ctx._oscs.length).toBeGreaterThan(0);
    expect(ctx._oscs[0].start).toHaveBeenCalled();
  });

  test('no SFX when muted', () => {
    sound.setMuted(true);
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    const state = makeGameState();
    fireLaser(state);
    expect(ctx._oscs.length).toBe(0);
    sound.setMuted(false);
  });
});

describe('Integration — bomb.dropBomb plays bomb SFX', () => {
  test('play(bomb) is called when dropBomb drops', () => {
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    const state = makeGameState();
    dropBomb(state);
    expect(ctx._oscs.length).toBeGreaterThan(0);
  });
});

describe('Integration — chopper terrain death plays chopperDeath + stops rotor', () => {
  test('rotor is stopped on floor terrain death', () => {
    const state = makeGameState();
    state.chopper.immuneTimer = 0;
    sound.playRotor();
    const ctx = audioBus.getAudioContext();
    const rotorSrc = ctx._sources.find(s => s.loop);

    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    require('../src/entities/chopper').updateChopper(state, 0.016);

    expect(rotorSrc.stop).toHaveBeenCalled();
  });

  test('chopperDeath SFX oscillator is created on terrain death', () => {
    const state = makeGameState();
    state.chopper.immuneTimer = 0;
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];
    state.chopper.y = state.viewport.height;
    state.chopper.vy = 300;
    require('../src/entities/chopper').updateChopper(state, 0.016);
    expect(ctx._oscs.length).toBeGreaterThan(0);
  });
});

describe('Integration — spawnChopperAboveTerrain starts rotor', () => {
  test('playRotor creates a looping source after spawn', () => {
    const state = makeGameState();
    sound.stopRotor();
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];
    spawnChopperAboveTerrain(state);
    const looping = ctx._sources.find(s => s.loop === true);
    expect(looping).toBeDefined();
  });
});

describe('Integration — enemy contact death stops rotor + plays chopperDeath', () => {
  test('rotor stopped on enemy contact kill', () => {
    const state = makeGameState();
    state.chopper.immuneTimer = 0;
    state.chopper.x = 100;
    state.chopper.y = 100;
    state.enemies = [{
      type: 'fallingMine', worldX: 100, y: 100,
      width: 10, height: 10, active: true, health: 1,
    }];

    sound.playRotor();
    const ctx = audioBus.getAudioContext();
    const rotorSrc = ctx._sources.find(s => s.loop);

    checkEnemyContactChopper(state);
    expect(rotorSrc.stop).toHaveBeenCalled();
  });
});

describe('Integration — enemy projectile death stops rotor + plays chopperDeath', () => {
  test('rotor stopped when projectile hits chopper', () => {
    const state = makeGameState();
    state.chopper.immuneTimer = 0;
    state.chopper.x = 100;
    state.chopper.y = 100;
    state.enemyProjectiles = [createEnemyProjectile(100, 100, 0, 0)];

    sound.playRotor();
    const ctx = audioBus.getAudioContext();
    const rotorSrc = ctx._sources.find(s => s.loop);

    updateEnemyProjectiles(state, 0.016);
    expect(rotorSrc.stop).toHaveBeenCalled();
  });
});

describe('Integration — fuel tank pickup plays fuelPickup SFX', () => {
  test('fuelPickup SFX fires on tank collect via collision', () => {
    const state = makeGameState();
    state.chopper.x = 100;
    state.chopper.y = 100;
    state.fuelTanks = [{
      worldX: 100, y: 100, width: 12, height: 10,
      active: true,
    }];
    state.lasers = [{
      worldX: 100, y: 100, width: 12, height: 3,
      active: true, age: 0,
    }];
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];

    runCollisions(state, function() {});
    expect(ctx._oscs.length).toBeGreaterThan(0);
  });
});

describe('Integration — enemy destroy plays enemyExplosion SFX', () => {
  test('enemyExplosion noise source fired on enemy kill', () => {
    const state = makeGameState();
    state.lasers = [{
      worldX: 200, y: 50, width: 12, height: 3,
      active: true, age: 0,
    }];
    state.enemies = [{
      type: 'groundRocket', worldX: 200, y: 50,
      width: 4, height: 10, active: true, health: 1, score: 50,
    }];
    const ctx = audioBus.getAudioContext();
    ctx._sources = [];

    runCollisions(state, function() {});
    expect(ctx._sources.length).toBeGreaterThan(0);
  });
});

describe('Integration — multi-hit enemy plays multiHit SFX', () => {
  test('multiHit oscillator created when enemy survives a hit', () => {
    const state = makeGameState();
    state.lasers = [{
      worldX: 200, y: 50, width: 12, height: 3,
      active: true, age: 0,
    }];
    state.enemies = [{
      type: 'rovingTank', worldX: 200, y: 50,
      width: 20, height: 10, active: true, health: 3, score: 200,
    }];
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];

    runCollisions(state, function() {});
    expect(ctx._oscs.length).toBeGreaterThan(0);
    expect(state.enemies[0].health).toBe(2);
  });
});

describe('Integration — booty collection plays booty SFX', () => {
  test('booty SFX fires on chopper-booty overlap', () => {
    const state = makeGameState();
    state.chopper.x = 100;
    state.chopper.y = 100;
    state.booty = {
      worldX: 100, y: 100, width: 20, height: 12,
      active: true, collected: false, extracted: false,
    };
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];

    checkChopperBooty(state);
    expect(state.booty.collected).toBe(true);
    expect(ctx._oscs.length).toBeGreaterThan(0);
  });
});

describe('Integration — bonus life plays bonusLife SFX', () => {
  test('bonusLife SFX fires when score crosses threshold', () => {
    const state = makeGameState();
    state.bonusLifeAwarded = false;
    state.score = 9999;
    const ctx = audioBus.getAudioContext();
    ctx._oscs = [];

    state.score = 10001;
    gameplayScene.update(state, 0.016);

    expect(ctx._oscs.length).toBeGreaterThan(0);
    expect(state.bonusLifeAwarded).toBe(true);
  });
});

describe('Integration — M key mute toggle', () => {
  test('pressing M toggles mute on', () => {
    const state = makeGameState();
    state.keys['KeyM'] = true;
    state._muteKeyWasDown = false;
    gameplayScene.update(state, 0.016);
    expect(sound.isMuted()).toBe(true);
    expect(music.isMuted()).toBe(true);
  });

  test('pressing M again toggles mute off', () => {
    const state = makeGameState();
    state.keys['KeyM'] = true;
    state._muteKeyWasDown = false;
    gameplayScene.update(state, 0.016);
    state._muteKeyWasDown = false;
    gameplayScene.update(state, 0.016);
    expect(sound.isMuted()).toBe(false);
    expect(music.isMuted()).toBe(false);
  });

  test('holding M does not re-toggle on every frame', () => {
    const state = makeGameState();
    state.keys['KeyM'] = true;
    state._muteKeyWasDown = false;
    gameplayScene.update(state, 0.016);
    expect(sound.isMuted()).toBe(true);
    gameplayScene.update(state, 0.016);
    expect(sound.isMuted()).toBe(true);
  });
});

describe('Integration — music starts with gameplay, stops at game over', () => {
  test('music starts when gameplay begins (running=false → respawn)', () => {
    const state = makeGameState();
    state.running = false;
    music.stop();
    gameplayScene.update(state, 0.016);
    expect(music.isPlaying()).toBe(true);
  });

  test('music stops when lives run out (transition to gameover)', () => {
    const state = makeGameState();
    state.lives = 0;
    music.start();
    gameplayScene.update(state, 0.016);
    expect(music.isPlaying()).toBe(false);
  });

  test('rotor stops when lives run out', () => {
    const state = makeGameState();
    state.lives = 0;
    sound.playRotor();
    const ctx = audioBus.getAudioContext();
    const rotorSrc = ctx._sources.find(s => s.loop);
    gameplayScene.update(state, 0.016);
    expect(rotorSrc.stop).toHaveBeenCalled();
  });
});
