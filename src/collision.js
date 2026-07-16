'use strict';

const sound = require('./sound');
const { getSampledHeight, getSampledCeilingHeight } = require('./terrain');
const { INITIAL_FUEL } = require('./state');
const { TARGET_SCORE } = require('./entities/targets');
const { FUEL_TANK_REFUEL, FUEL_TANK_SCORE } = require('./entities/fueltank');
const { pickMysteryScore } = require('./entities/enemies/gunBattery');

function rectOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function getProjectileScreenRect(proj, worldX) {
  return {
    x: proj.worldX - worldX,
    y: proj.y,
    width: proj.width,
    height: proj.height,
  };
}

function getEntityScreenRect(entity, worldX) {
  return {
    x: entity.worldX - worldX,
    y: entity.y,
    width: entity.width,
    height: entity.height,
  };
}

function checkProjectileTerrain(proj, terrain, world, viewport) {
  const vh = viewport.height;
  const sampleWorldX = proj.worldX + proj.width / 2;
  const terrainH = getSampledHeight(terrain, sampleWorldX, vh);
  const screenX = proj.worldX - world.worldX;

  if (screenX + proj.width < 0 || screenX > viewport.width) {
    return { hit: false };
  }

  const floorY = vh - terrainH;
  if (proj.y + proj.height >= floorY) {
    return { hit: true, x: screenX + proj.width / 2, y: floorY };
  }

  const ceilH = getSampledCeilingHeight(terrain, sampleWorldX, vh);
  if (ceilH !== null) {
    const ceilY = vh - ceilH;
    if (proj.y <= ceilY) {
      return { hit: true, x: screenX + proj.width / 2, y: ceilY };
    }
  }

  return { hit: false };
}

function resolveEnemyScore(enemy) {
  if (enemy.type === 'gunBattery') return pickMysteryScore();
  return enemy.score || 0;
}

function handleProjectileHit(proj, projRect, state, spawn, particleType) {
  const targets = state.targets;
  const fuelTanks = state.fuelTanks || [];
  const enemies = state.enemies || [];
  const worldX = state.world.worldX;

  if (state.booty && state.booty.active && !state.booty.collected) {
    const bootyRect = getEntityScreenRect(state.booty, worldX);
    if (rectOverlap(projRect, bootyRect)) {
      proj.active = false;
      state.booty.active = false;
      spawn(bootyRect.x + state.booty.width / 2, bootyRect.y + state.booty.height / 2, 'destroy');
      state.booty.active = true;
      return;
    }
  }

  for (let j = 0; j < targets.length; j++) {
    const target = targets[j];
    if (!target.active) continue;
    const targetRect = getEntityScreenRect(target, worldX);
    if (rectOverlap(projRect, targetRect)) {
      proj.active = false;
      target.health -= 1;
      if (target.health <= 0) {
        target.active = false;
        state.score += TARGET_SCORE;
        spawn(targetRect.x + target.width / 2, targetRect.y + target.height / 2, 'destroy');
      } else {
        spawn(targetRect.x + target.width / 2, targetRect.y + target.height / 2, particleType);
      }
      return;
    }
  }

  for (let j = 0; j < fuelTanks.length; j++) {
    const tank = fuelTanks[j];
    if (!tank.active) continue;
    const tankRect = getEntityScreenRect(tank, worldX);
    if (rectOverlap(projRect, tankRect)) {
      proj.active = false;
      tank.active = false;
      state.fuel = Math.min(INITIAL_FUEL, state.fuel + FUEL_TANK_REFUEL);
      state.score += FUEL_TANK_SCORE;
      spawn(tankRect.x + tank.width / 2, tank.y + tank.height / 2, 'destroy');
      sound.play('fuelPickup');
      return;
    }
  }

  for (let j = 0; j < enemies.length; j++) {
    const enemy = enemies[j];
    if (!enemy.active) continue;
    const enemyRect = getEntityScreenRect(enemy, worldX);
    if (rectOverlap(projRect, enemyRect)) {
      proj.active = false;
      enemy.health -= 1;
      if (enemy.health <= 0) {
        enemy.active = false;
        state.score += resolveEnemyScore(enemy);
        spawn(enemyRect.x + enemy.width / 2, enemyRect.y + enemy.height / 2, 'destroy');
        sound.play('enemyExplosion');
      } else {
        spawn(enemyRect.x + enemy.width / 2, enemyRect.y + enemy.height / 2, particleType);
        sound.play('multiHit');
      }
      return;
    }
  }
}

function checkEnemyContactChopper(state) {
  if (!state.running) return;
  const chopper = state.chopper;
  if (chopper.immuneTimer > 0) return;
  const worldX = state.world.worldX;
  const chopRect = {
    x: chopper.x,
    y: chopper.y,
    width: chopper.width,
    height: chopper.height,
  };

  const CONTACT_TYPES = { fallingMine: true, greenMeteor: true, smartBomb: true };

  const enemies = state.enemies || [];
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (!enemy.active) continue;
    if (!CONTACT_TYPES[enemy.type]) continue;
    const enemyRect = getEntityScreenRect(enemy, worldX);
    if (rectOverlap(chopRect, enemyRect)) {
      if (enemy.type !== 'greenMeteor') {
        enemy.active = false;
      }
      sound.stopRotor();
      sound.play('chopperDeath');
      state.chopperDied = { x: chopper.x + chopper.width / 2, y: chopper.y + chopper.height / 2 };
      state.lives--;
      state.running = false;
      return;
    }
  }
}

function checkChopperBooty(state) {
  if (!state.running) return;
  const booty = state.booty;
  if (!booty || !booty.active || booty.collected || booty.extracted) return;

  const chopper = state.chopper;
  const worldX = state.world.worldX;
  const chopRect = {
    x: chopper.x,
    y: chopper.y,
    width: chopper.width,
    height: chopper.height,
  };
  const bootyRect = getEntityScreenRect(booty, worldX);
  if (rectOverlap(chopRect, bootyRect)) {
    booty.collected = true;
    sound.play('booty');
  }
}

function runCollisions(state, onParticle) {
  const world = state.world;
  const terrain = state.terrain;
  const vp = state.viewport;
  const spawn = onParticle || function() {};

  for (let i = 0; i < state.lasers.length; i++) {
    const laser = state.lasers[i];
    if (!laser.active) continue;

    const result = checkProjectileTerrain(laser, terrain, world, vp);
    if (result.hit) {
      laser.active = false;
      spawn(result.x, result.y, 'laser');
      continue;
    }

    const projRect = getProjectileScreenRect(laser, world.worldX);
    handleProjectileHit(laser, projRect, state, spawn, 'laser');
  }

  for (let i = 0; i < state.bombs.length; i++) {
    const bomb = state.bombs[i];
    if (!bomb.active) continue;

    const result = checkProjectileTerrain(bomb, terrain, world, vp);
    if (result.hit) {
      bomb.active = false;
      spawn(result.x, result.y, 'bomb');
      continue;
    }

    const projRect = getProjectileScreenRect(bomb, world.worldX);
    handleProjectileHit(bomb, projRect, state, spawn, 'bomb');
  }

  checkEnemyContactChopper(state);
  checkChopperBooty(state);
}

module.exports = {
  rectOverlap,
  checkProjectileTerrain,
  runCollisions,
  checkEnemyContactChopper,
  checkChopperBooty,
  resolveEnemyScore,
};
