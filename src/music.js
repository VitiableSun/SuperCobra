'use strict';

var audio = require('./audio');

var _muted = false;
var _playing = false;
var _timerId = null;
var _beatIndex = 0;
var _nextBeatTime = 0;

var BPM = 132;
var BEAT = 60 / BPM;
var S = BEAT / 2;
var E = BEAT / 4;

var A2 = 110.00;
var B2 = 123.47;
var C3 = 130.81;
var D3 = 146.83;
var E3 = 164.81;
var F3 = 174.61;
var G3 = 196.00;
var A3 = 220.00;
var B3 = 246.94;
var C4 = 261.63;
var D4 = 293.66;
var E4 = 329.63;
var F4 = 349.23;
var G4 = 392.00;
var A4 = 440.00;

var R = 0;

var BASS = [
  [A2, S], [A2, E], [E3, E], [A2, S], [A2, E], [E3, E],
  [A2, S], [G2, E], [F3, E], [E3, S], [E3, E], [B2, E],
  [A2, S], [A2, E], [E3, E], [A2, S], [A2, E], [E3, E],
  [D3, S], [D3, E], [A2, E], [E3, S], [E3, E], [B2, E],
];

var G2 = 98.00;
var F2 = 87.31;

BASS[10] = [G2, E];
BASS[11] = [F2, E];

var MELODY = [
  [A4, E], [A4, E], [G4, E], [A4, E],
  [E4, E], [F4, E], [G4, E], [A4, E],
  [B3, E], [C4, E], [D4, E], [E4, E],
  [F4, E], [E4, E], [D4, E], [C4, E],
  [A3, E], [A3, E], [G3, E], [A3, E],
  [E3, E], [F3, E], [G3, E], [A3, E],
  [B3, E], [A3, E], [G3, E], [F3, E],
  [E3, S], [R,  S],
];

var LOOKAHEAD = 0.12;
var SCHEDULE_INTERVAL = 30;

function _scheduleNote(freq, dur, startTime, gainVal) {
  var ctx = audio.getAudioContext();
  if (!ctx) return;
  var master = audio.getMasterGain();
  if (!master) return;
  if (!isFinite(startTime) || !isFinite(dur) || dur <= 0) return;

  var attackEnd = startTime + 0.005;
  var releaseStart = startTime + Math.max(0.006, dur - 0.020);
  var noteEnd = startTime + dur;

  var g = ctx.createGain();
  g.gain.setValueAtTime(0, startTime);
  g.gain.linearRampToValueAtTime(gainVal, attackEnd);
  g.gain.setValueAtTime(gainVal, releaseStart);
  g.gain.linearRampToValueAtTime(0, noteEnd);
  g.connect(master);

  var o = ctx.createOscillator();
  o.type = 'square';
  o.frequency.setValueAtTime(freq, startTime);
  o.connect(g);
  o.start(startTime);
  o.stop(noteEnd);
}

function _tick() {
  var ctx = audio.getAudioContext();
  if (!ctx || !_playing) return;

  if (_nextBeatTime < ctx.currentTime - 0.5) {
    _nextBeatTime = ctx.currentTime;
  }

  var horizon = ctx.currentTime + LOOKAHEAD;

  while (_nextBeatTime < horizon) {
    var startTime = Math.max(_nextBeatTime, ctx.currentTime);

    if (!_muted) {
      var bNote = BASS[_beatIndex % BASS.length];
      var mNote = MELODY[_beatIndex % MELODY.length];

      if (bNote && bNote[0] !== R) {
        _scheduleNote(bNote[0], bNote[1] * 0.85, startTime, 0.28);
      }
      if (mNote && mNote[0] !== R) {
        _scheduleNote(mNote[0], mNote[1] * 0.80, startTime, 0.18);
      }
    }

    var dur = BASS[_beatIndex % BASS.length][1];
    _nextBeatTime += dur;
    _beatIndex++;
  }
}

function start() {
  var ctx = audio.getAudioContext();
  if (!ctx) return;
  if (_playing) return;
  _playing = true;
  _beatIndex = 0;
  _nextBeatTime = ctx.currentTime;
  _timerId = setInterval(_tick, SCHEDULE_INTERVAL);
}

function stop() {
  _playing = false;
  _beatIndex = 0;
  _nextBeatTime = 0;
  if (_timerId !== null) {
    clearInterval(_timerId);
    _timerId = null;
  }
}

function setMuted(val) {
  _muted = !!val;
}

function isMuted() { return _muted; }
function isPlaying() { return _playing; }

module.exports = {
  start: start,
  stop: stop,
  setMuted: setMuted,
  isMuted: isMuted,
  isPlaying: isPlaying,
};
