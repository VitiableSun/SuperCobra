'use strict';

var BOOTY_WIDTH = 20;
var BOOTY_HEIGHT = 12;
var BOOTY_COLOR = '#ffd700';

var BUILDING_WIDTH = 28;
var BUILDING_HEIGHT = 48;
var BUILDING_COLOR = '#555566';
var SIGN_HEIGHT = 6;
var SIGN_COLOR = '#ffaa00';

function createBooty(worldX, y) {
  return {
    worldX: worldX,
    y: y,
    width: BOOTY_WIDTH,
    height: BOOTY_HEIGHT,
    active: true,
    collected: false,
    extracted: false,
    type: 'booty',
    originWorldX: worldX,
    originY: y,
  };
}

function renderBooty(ctx, state) {
  var booty = state.booty;
  if (!booty) return;

  var worldX = state.world.worldX;
  var vp = state.viewport;

  var bldWorldX = booty.originWorldX - BUILDING_WIDTH - 8;
  var bldScreenX = bldWorldX - worldX;

  if (bldScreenX + BUILDING_WIDTH >= 0 && bldScreenX <= vp.width) {
    var bldY = booty.originY + booty.height - BUILDING_HEIGHT;
    ctx.fillStyle = BUILDING_COLOR;
    ctx.fillRect(Math.floor(bldScreenX), Math.floor(bldY), BUILDING_WIDTH, BUILDING_HEIGHT);

    ctx.fillStyle = SIGN_COLOR;
    ctx.fillRect(Math.floor(bldScreenX), Math.floor(bldY - SIGN_HEIGHT), BUILDING_WIDTH, SIGN_HEIGHT);

    ctx.font = '5px monospace';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.fillText('BOOTY', Math.floor(bldScreenX + BUILDING_WIDTH / 2), Math.floor(bldY - 1));
    ctx.textAlign = 'left';
  }

  if (!booty.active || booty.collected) return;

  var screenX = booty.worldX - worldX;
  if (screenX + booty.width < 0 || screenX > vp.width) return;

  var flash = Math.floor(Date.now() / 200) % 2 === 0;
  ctx.fillStyle = flash ? BOOTY_COLOR : '#ffffff';
  ctx.fillRect(Math.floor(screenX), Math.floor(booty.y), booty.width, booty.height);
}

module.exports = {
  createBooty,
  renderBooty,
  BOOTY_WIDTH,
  BOOTY_HEIGHT,
  BOOTY_COLOR,
  BUILDING_WIDTH,
  BUILDING_HEIGHT,
  BUILDING_COLOR,
  SIGN_HEIGHT,
  SIGN_COLOR,
};
