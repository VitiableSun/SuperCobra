'use strict';

const { createState } = require('./state');
const { initInput } = require('./input');
const { createSceneManager } = require('./scenes/index');
const { createGame } = require('./game');
const titleScene = require('./scenes/title');
const gameplayScene = require('./scenes/gameplay');
const gameoverScene = require('./scenes/gameover');
const { resumeAudio } = require('./audio');

const CANVAS_WIDTH = 768;
const CANVAS_HEIGHT = 400;

function init() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Canvas element #game-canvas not found');
    return;
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const state = createState();
  // Keep viewport dimensions in state for game logic
  state.viewport.width = canvas.width;
  state.viewport.height = canvas.height;

  initInput(state);
  document.addEventListener('keydown', resumeAudio, { once: true });

  const sceneManager = createSceneManager();
  sceneManager.register('title', titleScene);
  sceneManager.register('gameplay', gameplayScene);
  sceneManager.register('gameover', gameoverScene);
  sceneManager.switchTo('title', state);

  const game = createGame(canvas, state, sceneManager);
  game.start();

  window.__superCobra = { game, state, sceneManager };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}
