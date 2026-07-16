'use strict';

(function () {
  const _renderer = (typeof require !== 'undefined') ? require('../renderer') : window;
  const drawText = _renderer.drawText;
  const fillBackground = _renderer.fillBackground;
  const { saveHighScore } = (typeof require !== 'undefined') ? require('../highScore') : { saveHighScore: function() {} };
  const sound = (typeof require !== 'undefined') ? require('../sound') : { play: function() {} };
  var _gameoverSoundFired = false;

  const gameoverScene = {
    name: 'gameover',

    update(state, dt) {
      if (state.score > state.highScore) {
        state.highScore = state.score;
      }
      saveHighScore(state.highScore);
      if (!_gameoverSoundFired) {
        _gameoverSoundFired = true;
        sound.play('gameOver');
      }

      if (state.keys['Enter'] || state.keys['Space']) {
        _gameoverSoundFired = false;
        state.scene = 'title';
      }
    },

    render(ctx, state) {
      fillBackground(ctx, ctx.canvas.width, ctx.canvas.height, '#000000');
      drawText(ctx, 'GAME OVER', ctx.canvas.width / 2, ctx.canvas.height / 2 - 30, {
        font: '32px monospace',
        color: '#ff0000',
        align: 'center',
      });
      drawText(ctx, 'SCORE  ' + state.score, ctx.canvas.width / 2, ctx.canvas.height / 2 + 20, {
        font: '16px monospace',
        color: '#ffffff',
        align: 'center',
      });
      drawText(ctx, 'HI-SCORE  ' + state.highScore, ctx.canvas.width / 2, ctx.canvas.height / 2 - 5, {
        font: '16px monospace',
        color: '#ffff00',
        align: 'center',
      });
      drawText(ctx, 'PRESS ENTER TO CONTINUE', ctx.canvas.width / 2, ctx.canvas.height / 2 + 50, {
        font: '14px monospace',
        color: '#ffff00',
        align: 'center',
      });
    },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = gameoverScene;
  } else {
    window.gameoverScene = gameoverScene;
  }
}());
