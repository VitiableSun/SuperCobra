'use strict';

var GAUGE_X = 50;
var GAUGE_Y = 48;
var GAUGE_W = 120;
var GAUGE_H = 8;
var INITIAL_FUEL = require('./state').INITIAL_FUEL;
var getMilestoneMessage = require('./milestone').getMilestoneMessage;
var getAreaMessage = require('./areaManager').getAreaMessage;
var getCurrentAreaName = require('./areaManager').getCurrentAreaName;

function fuelBarColor(fuelRatio) {
  if (fuelRatio > 0.5) return '#00ff00';
  if (fuelRatio > 0.2) return '#ffff00';
  return '#ff0000';
}

function renderHUD(ctx, state) {
  var vp = state.viewport;

  ctx.font = '14px monospace';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#ffffff';
  ctx.fillText('SCORE  ' + state.score, 10, 20);

  ctx.fillStyle = '#ffffff';
  ctx.fillText('LIVES  ' + state.lives, 10, 40);

  ctx.fillStyle = '#aaaaaa';
  ctx.fillText('FUEL', 10, 58);

  var fuelRatio = Math.max(0, Math.min(1, state.fuel / INITIAL_FUEL));

  var flashing = fuelRatio < 0.1 && Math.floor(Date.now() / 300) % 2 === 0;

  ctx.fillStyle = '#333333';
  ctx.fillRect(GAUGE_X, GAUGE_Y, GAUGE_W, GAUGE_H);

  var fillW = Math.floor(GAUGE_W * fuelRatio);
  if (!flashing && fillW > 0) {
    ctx.fillStyle = fuelBarColor(fuelRatio);
    ctx.fillRect(GAUGE_X, GAUGE_Y, fillW, GAUGE_H);
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillText(Math.floor(state.fuel), GAUGE_X + GAUGE_W + 6, 58);

  if (state.area) {
    var areaName = getCurrentAreaName(state.area);
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(areaName, vp.width - 10, 20);
    ctx.textAlign = 'left';
    ctx.font = '14px monospace';
  }

  if (state.booty && state.booty.collected && !state.booty.extracted) {
    var bootyFlash = Math.floor(Date.now() / 250) % 2 === 0;
    ctx.font = '12px monospace';
    ctx.fillStyle = bootyFlash ? '#ffd700' : '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText('BOOTY SECURED', vp.width - 10, 36);
    ctx.textAlign = 'left';
    ctx.font = '14px monospace';
  }

  var areaMsg = state.area ? getAreaMessage(state.area) : '';
  var milestoneMsg = getMilestoneMessage(state.milestone);
  var msg = areaMsg || milestoneMsg;
  if (msg) {
    ctx.font = '20px monospace';
    ctx.fillStyle = areaMsg ? '#ffff00' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(msg, Math.floor(vp.width / 2), Math.floor(vp.height * 0.3));
    ctx.textAlign = 'left';
  }
}

module.exports = {
  renderHUD,
  fuelBarColor,
  GAUGE_X,
  GAUGE_Y,
  GAUGE_W,
  GAUGE_H,
};
