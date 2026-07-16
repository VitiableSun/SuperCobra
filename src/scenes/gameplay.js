'use strict';

const sound = require('../sound');
const music = require('../music');
const { updateWorld } = require('../world');
const { updateChopper, renderChopper, spawnChopperAboveTerrain } = require('../entities/chopper');
const { updateTerrainManager, clearSky, renderTerrain } = require('../terrain');
const { updateLasers, renderLasers } = require('../entities/laser');
const { updateBombs, renderBombs } = require('../entities/bomb');
const { updateTargets, renderTargets } = require('../entities/targets');
const { updateFuelTanks, renderFuelTanks } = require('../entities/fueltank');
const { renderBooty } = require('../entities/booty');
const { updateEnemies, renderEnemies } = require('../entities/enemies/index');
const { updateEnemyProjectiles, renderEnemyProjectiles } = require('../entities/enemyProjectile');
const { runCollisions } = require('../collision');
const { updateParticles, renderParticles, spawnParticles } = require('../particles');
const { updateMilestone } = require('../milestone');
const { updateAreaManager } = require('../areaManager');
const { renderHUD } = require('../hud');
const { FUEL_DRAIN_RATE, INITIAL_FUEL, BONUS_LIFE_THRESHOLD, resetRound } = require('../state');
const { resumeAudio, pauseAudio } = require('../audio');

function getDifficultyMultiplier(level) {
  return 1 + (level - 1) * 0.2;
}

const STAR_COUNT = 48;

function _generateStars(vw, vh) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const baseX = Math.abs(Math.sin(i * 7.391 + 3.14) * vw * 3.7) % vw;
    const sy = Math.abs(Math.sin(i * 13.17 + 1.61) * vh * 3.3) % vh;
    const parallax = 0.05 + (i % 5) * 0.04;
    const size = (i % 3 === 0) ? 2 : 1;
    stars.push({ baseX: baseX | 0, y: sy | 0, size: size, parallax: parallax });
  }
  return stars;
}

function _updateStars(state) {
  if (!state.stars || state.stars.length === 0) return;
  const vw = state.viewport.width;
  const wx = state.world.worldX;
  const stars = state.stars;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    s.screenX = (((s.baseX - wx * s.parallax) % vw) + vw) % vw;
  }
}

function _renderStars(ctx, state) {
  if (!state.stars || state.stars.length === 0) return;
  ctx.fillStyle = '#ffffff';
  const stars = state.stars;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const x = s.screenX !== undefined ? s.screenX | 0 : s.baseX;
    ctx.fillRect(x, s.y, s.size, s.size);
  }
}

function _renderPauseOverlay(ctx, state) {
  const vp = state.viewport;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, vp.width, vp.height);
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', vp.width / 2, vp.height / 2 - 10);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#aaaaaa';
  ctx.fillText('PRESS ENTER TO CONTINUE', vp.width / 2, vp.height / 2 + 18);
  ctx.textAlign = 'left';
}

const gameplayScene = {
  name: 'gameplay',

  update(state, dt) {
    const muteKeyDown = state.keys['KeyM'] === true;
    if (muteKeyDown && !state._muteKeyWasDown) {
      const nowMuted = !sound.isMuted();
      sound.setMuted(nowMuted);
      music.setMuted(nowMuted);
    }
    state._muteKeyWasDown = muteKeyDown;

    const pauseKeyDown = state.keys['Enter'] === true;
    if (pauseKeyDown && !state._pauseKeyWasDown && state.running) {
      state.paused = !state.paused;
      if (state.paused) {
        pauseAudio();
      } else {
        resumeAudio();
      }
    }
    state._pauseKeyWasDown = pauseKeyDown;

    if (state.paused) return;

    if (!state.stars || state.stars.length === 0) {
      state.stars = _generateStars(state.viewport.width, state.viewport.height);
    }

    if (state.lives <= 0) {
      if (state.score > state.highScore) state.highScore = state.score;
      music.stop();
      sound.stopRotor();
      state.scene = 'gameover';
      return;
    }

    if (state.pendingLoopReset) {
      updateAreaManager(state.area, state, dt);
      updateMilestone(state.milestone, state.world.worldX, dt);
      return;
    }

    if (!state.running) {
      resetRound(state);
      spawnChopperAboveTerrain(state);
      if (!music.isPlaying()) music.start();
      return;
    }

    if (!state.bonusLifeAwarded && state.score >= BONUS_LIFE_THRESHOLD) {
      state.lives++;
      state.bonusLifeAwarded = true;
      sound.play('bonusLife');
    }

    const mult = getDifficultyMultiplier(state.level);
    state.fuel -= FUEL_DRAIN_RATE * mult * dt;
    if (state.fuel < 0) state.fuel = 0;
    if (state.fuel <= 0) {
      state.lives--;
      state.running = false;
      return;
    }

    updateWorld(state.world, dt, state.viewport);
    updateTerrainManager(state.terrain, state.world.worldX);
    _updateStars(state);
    updateChopper(state, dt);
    updateLasers(state, dt);
    updateBombs(state, dt);
    updateTargets(state, dt);
    updateFuelTanks(state, dt);
    updateEnemies(state, dt);
    updateEnemyProjectiles(state, dt);
    runCollisions(state, function(x, y, type) {
      spawnParticles(state.particles, x, y, type);
    });
    if (state.chopperDied) {
      spawnParticles(state.particles, state.chopperDied.x, state.chopperDied.y, 'crash');
      state.chopperDied = null;
    }
    updateParticles(state.particles, dt);
    updateMilestone(state.milestone, state.world.worldX, dt);
    updateAreaManager(state.area, state, dt);
  },

  render(ctx, state) {
    clearSky(ctx, state.viewport);
    _renderStars(ctx, state);
    renderTerrain(ctx, state.terrain, state.world, state.viewport);
    renderTargets(ctx, state);
    renderFuelTanks(ctx, state);
    renderBooty(ctx, state);
    renderEnemies(ctx, state);
    renderEnemyProjectiles(ctx, state);
    renderLasers(ctx, state);
    renderBombs(ctx, state);
    renderParticles(ctx, state.particles);
    renderChopper(ctx, state);
    renderHUD(ctx, state);
    if (state.paused) _renderPauseOverlay(ctx, state);
  },
};

gameplayScene.getDifficultyMultiplier = getDifficultyMultiplier;
module.exports = gameplayScene;
