'use strict';

var audio = require('./audio');

var _muted = false;
var _rotorSource = null;
var _rotorGain = null;

function _ctx() { return audio.getAudioContext(); }
function _master() { return audio.getMasterGain(); }

function setMuted(val) {
  _muted = !!val;
  if (_rotorGain) {
    _rotorGain.gain.value = _muted ? 0 : 0.18;
  }
}

function isMuted() { return _muted; }

function _makeGain(gainValue, time) {
  var ctx = _ctx();
  if (!ctx) return null;
  var g = ctx.createGain();
  g.gain.setValueAtTime(gainValue, time);
  g.connect(_master());
  return g;
}

function _osc(type, freq, startTime, g) {
  var ctx = _ctx();
  if (!ctx) return null;
  var o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, startTime);
  o.connect(g);
  return o;
}

function _lfsr17Noise(ctx, duration) {
  var sampleRate = ctx.sampleRate;
  var bufLen = Math.ceil(sampleRate * duration);
  var buf = ctx.createBuffer(1, bufLen, sampleRate);
  var data = buf.getChannelData(0);
  var reg = 0x1FFFF;
  for (var i = 0; i < bufLen; i++) {
    var bit = ((reg >> 16) ^ (reg >> 13)) & 1;
    reg = ((reg << 1) | bit) & 0x1FFFF;
    data[i] = (reg & 1) ? 0.8 : -0.8;
  }
  return buf;
}

function _noiseSource(duration, startTime, gainValue, decayType) {
  var ctx = _ctx();
  if (!ctx) return;
  var g = ctx.createGain();
  g.gain.setValueAtTime(gainValue, startTime);
  if (decayType === 'exp') {
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  } else {
    g.gain.linearRampToValueAtTime(0, startTime + duration);
  }
  g.connect(_master());
  var src = ctx.createBufferSource();
  src.buffer = _lfsr17Noise(ctx, duration);
  src.connect(g);
  src.start(startTime);
  src.stop(startTime + duration);
}

function _steppedSweep(osc, startFreq, endFreq, startTime, duration, steps) {
  var ctx = _ctx();
  if (!ctx) return;
  for (var i = 0; i <= steps; i++) {
    var t = startTime + (i / steps) * duration;
    var freq = startFreq + (endFreq - startFreq) * (i / steps);
    osc.frequency.setValueAtTime(freq, t);
  }
}

var SFX = {
  laser: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.10;
    var g = _makeGain(0.35, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 1800, t, g);
    _steppedSweep(o, 1800, 380, t, dur, 8);
    o.start(t);
    o.stop(t + dur);
  },

  bomb: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.36;
    var g = _makeGain(0.28, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 880, t, g);
    _steppedSweep(o, 880, 110, t, dur, 14);
    o.start(t);
    o.stop(t + dur);
  },

  explosion: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.55;
    _noiseSource(dur, t, 0.6, 'exp');
    var g = _makeGain(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = _osc('square', 200, t, g);
    _steppedSweep(o, 200, 28, t, dur, 10);
    o.start(t);
    o.stop(t + dur);
  },

  enemyExplosion: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.28;
    _noiseSource(dur, t, 0.42, 'exp');
    var g = _makeGain(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = _osc('square', 180, t, g);
    _steppedSweep(o, 180, 40, t, dur, 7);
    o.start(t);
    o.stop(t + dur);
  },

  multiHit: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.06;
    var g = _makeGain(0.22, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 620, t, g);
    o.start(t);
    o.stop(t + dur);
  },

  chopperDeath: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.72;
    _noiseSource(dur, t, 0.7, 'exp');
    var g = _makeGain(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var o = _osc('square', 160, t, g);
    _steppedSweep(o, 160, 22, t, dur, 12);
    o.start(t);
    o.stop(t + dur);
  },

  fuelPickup: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [880, 1108, 1397];
    var noteDur = 0.065;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.32, nt);
      g.gain.setValueAtTime(0.32, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  groundFire: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.09;
    var g = _makeGain(0.18, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 260, t, g);
    _steppedSweep(o, 260, 520, t, dur * 0.5, 4);
    o.frequency.setValueAtTime(280, t + dur * 0.5);
    o.start(t);
    o.stop(t + dur);
  },

  airborneFire: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.08;
    var g = _makeGain(0.20, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 1100, t, g);
    _steppedSweep(o, 1100, 750, t, dur, 5);
    o.start(t);
    o.stop(t + dur);
  },

  arcFire: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var dur = 0.22;
    var g = _makeGain(0.22, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    var o = _osc('square', 900, t, g);
    var steps = 10;
    for (var i = 0; i <= steps; i++) {
      var st = t + (i / steps) * dur;
      var freq = (i % 2 === 0) ? 900 : 620;
      o.frequency.setValueAtTime(freq, st);
    }
    o.start(t);
    o.stop(t + dur);
  },

  booty: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659, 784, 1047, 1319];
    var noteDur = 0.08;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.38, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  milestone: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [440, 554, 659];
    var noteDur = 0.07;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.28, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  bonusLife: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659, 784, 1047];
    var noteDur = 0.08;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.38, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  titleStart: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [261, 329, 392];
    var noteDur = 0.12;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.45, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  gameOver: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [440, 349, 261];
    var noteDur = 0.20;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.45, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },

  areaStart: function() {
    var ctx = _ctx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659];
    var noteDur = 0.08;
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * noteDur;
      var g = _makeGain(0.28, nt);
      g.gain.linearRampToValueAtTime(0, nt + noteDur);
      var o = _osc('square', notes[i], nt, g);
      o.start(nt);
      o.stop(nt + noteDur);
    }
  },
};

function play(name) {
  if (_muted) return;
  var fn = SFX[name];
  if (fn) fn();
}

function playRotor() {
  var ctx = _ctx();
  if (!ctx) return;
  if (_rotorSource) return;

  var dur = 0.18;
  var sampleRate = ctx.sampleRate;
  var bufLen = Math.ceil(sampleRate * dur);
  var buf = ctx.createBuffer(1, bufLen, sampleRate);
  var data = buf.getChannelData(0);
  var reg = 0x1FFFF;
  for (var i = 0; i < bufLen; i++) {
    var bit = ((reg >> 16) ^ (reg >> 13)) & 1;
    reg = ((reg << 1) | bit) & 0x1FFFF;
    data[i] = (reg & 1) ? 0.55 : -0.55;
  }

  _rotorGain = ctx.createGain();
  _rotorGain.gain.value = _muted ? 0 : 0.18;

  var filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = 120;
  filt.Q.value = 0.8;

  _rotorSource = ctx.createBufferSource();
  _rotorSource.buffer = buf;
  _rotorSource.loop = true;
  _rotorSource.connect(filt);
  filt.connect(_rotorGain);
  _rotorGain.connect(_master());
  _rotorSource.start();
}

function stopRotor() {
  if (_rotorSource) {
    try { _rotorSource.stop(); } catch (e) {}
    _rotorSource = null;
    _rotorGain = null;
  }
}

module.exports = {
  play: play,
  playRotor: playRotor,
  stopRotor: stopRotor,
  setMuted: setMuted,
  isMuted: isMuted,
  _SFX: SFX,
};
