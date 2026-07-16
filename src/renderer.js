'use strict';

function clear(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
}

function fillBackground(ctx, width, height, color) {
  ctx.fillStyle = color || '#000000';
  ctx.fillRect(0, 0, width, height);
}

function drawText(ctx, text, x, y, opts) {
  const options = opts || {};
  ctx.font = options.font || '16px monospace';
  ctx.fillStyle = options.color || '#ffffff';
  ctx.textAlign = options.align || 'left';
  ctx.fillText(text, x, y);
}

function drawRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color || '#ffffff';
  ctx.fillRect(x, y, w, h);
}

function drawSprite(ctx, imageData, x, y) {
  ctx.putImageData(imageData, x, y);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { clear, fillBackground, drawText, drawRect, drawSprite };
}
