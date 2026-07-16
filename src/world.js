"use strict";

function createWorld(overrides) {
  return Object.assign({
    worldX: 0,       // absolute ever-increasing world position (px)
    scrollSpeed: 60, // px/s
    groundHeight: 48,
    gridSize: 32,
  }, overrides || {});
}

function updateWorld(world, dt) {
  world.worldX += world.scrollSpeed * dt;
}

function renderWorld(ctx, world, viewport) {
  const w = viewport.width;
  const h = viewport.height;
  const groundY = h - world.groundHeight;

  // sky background
  ctx.fillStyle = '#000033';
  ctx.fillRect(0, 0, w, h);

  // ground band
  ctx.fillStyle = '#052b0b';
  ctx.fillRect(0, groundY, w, world.groundHeight);

  // simple scrolling grid over the ground
  const gs = world.gridSize;
  const offset = world.worldX % gs;
  ctx.fillStyle = '#0a4a13';
  // vertical stripes
  for (let x = -offset; x < w; x += gs) {
    ctx.fillRect(Math.floor(x), groundY, 2, world.groundHeight);
  }
  // horizontal lines inside ground
  for (let y = groundY; y < h; y += Math.max(12, Math.floor(world.groundHeight / 4))) {
    ctx.fillRect(0, Math.floor(y), w, 2);
  }
}

module.exports = { createWorld, updateWorld, renderWorld };
