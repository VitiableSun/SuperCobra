'use strict';

var _ctx = null;
var _master = null;

function _getCtxClass() {
  if (typeof AudioContext !== 'undefined') return AudioContext;
  if (typeof webkitAudioContext !== 'undefined') return webkitAudioContext;
  return null;
}

function getAudioContext() {
  if (_ctx) return _ctx;
  var Cls = _getCtxClass();
  if (!Cls) return null;
  try {
    _ctx = new Cls();
  } catch (e) {
    return null;
  }
  return _ctx;
}

function getMasterGain() {
  if (_master) return _master;
  var ctx = getAudioContext();
  if (!ctx) return null;
  _master = ctx.createGain();
  _master.gain.value = 0.5;
  _master.connect(ctx.destination);
  return _master;
}

function resumeAudio() {
  var ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume();
  }
}

function pauseAudio() {
  var ctx = getAudioContext();
  if (ctx && ctx.state === 'running') {
    ctx.suspend();
  }
}

function _reset() {
  _ctx = null;
  _master = null;
}

module.exports = {
  getAudioContext: getAudioContext,
  getMasterGain: getMasterGain,
  resumeAudio: resumeAudio,
  pauseAudio: pauseAudio,
  _reset: _reset,
};
