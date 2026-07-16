'use strict';

const TARGET_FPS = 60;
const FRAME_MS = 1000 / TARGET_FPS;

function createGame(canvas, state, sceneManager) {
  const ctx = canvas.getContext('2d');
  let intervalId = null;
  let lastTime = null;

  function tick() {
    const now = Date.now();
    const dt = lastTime !== null ? (now - lastTime) / 1000 : 0;
    lastTime = now;
    sceneManager.update(state, dt);
    sceneManager.render(ctx, state);
  }

  function start() {
    if (intervalId !== null) return;
    state.running = true;
    lastTime = null;
    intervalId = setInterval(tick, FRAME_MS);
  }

  function stop() {
    if (intervalId === null) return;
    clearInterval(intervalId);
    intervalId = null;
    state.running = false;
  }

  function isRunning() {
    return intervalId !== null;
  }

  return { start, stop, tick, isRunning };
}

module.exports = { createGame, TARGET_FPS, FRAME_MS };
