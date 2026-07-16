'use strict';

const { drawText, fillBackground } = require('../renderer');
const { spawnChopperAboveTerrain } = require('../entities/chopper');
const { resetGame } = require('../state');
const { loadHighScore } = require('../highScore');
const sound = require('../sound');
const music = require('../music');

const titleScene = {
  name: 'title',

  update(state, dt) {
    const persisted = loadHighScore();
    if (persisted > state.highScore) state.highScore = persisted;

    if (state.keys['Enter'] || state.keys['Space']) {
      resetGame(state);
      state.highScore = Math.max(state.highScore, persisted);
      state.scene = 'gameplay';
      state.running = true;
      spawnChopperAboveTerrain(state);
      sound.play('titleStart');
      music.start();
    }
  },

  render(ctx, state) {
    fillBackground(ctx, ctx.canvas.width, ctx.canvas.height, '#000000');
    drawText(ctx, 'SUPER COBRA', ctx.canvas.width / 2, ctx.canvas.height / 2 - 40, {
      font: '32px monospace',
      color: '#ffffff',
      align: 'center',
    });
    drawText(ctx, 'PRESS ENTER TO START', ctx.canvas.width / 2, ctx.canvas.height / 2 + 10, {
      font: '16px monospace',
      color: '#ffff00',
      align: 'center',
    });
    drawText(ctx, 'HI-SCORE  ' + state.highScore, ctx.canvas.width / 2, 30, {
      font: '16px monospace',
      color: '#ffffff',
      align: 'center',
    });
  },
};

module.exports = titleScene;
