'use strict';

const AREA_LENGTH_NORMAL  = 6000;
const AREA_LENGTH_SHORT   = 3000;
const AREA_CLEAR_DURATION = 3.0;

const AREA_CONFIG = [
  {
    index: 0,
    name: 'Area 1',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 6,
    targetSpacing: 900,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 900, offset: 400, canFire: true },
      { type: 'groundRocket', variant: 'fast', interval: 1400, offset: 800, canFire: true },
    ],
  },
  {
    index: 1,
    name: 'Area 2',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1200, offset: 300, canFire: true },
      { type: 'sidewinder',   interval: 800,  offset: 500 },
    ],
  },
  {
    index: 2,
    name: 'Area 3',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 2,
    fuelSpacing: 2500,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1000, offset: 300, canFire: false },
      { type: 'smartBomb',    count: 4, groupSpacing: 80, interval: 1200, offset: 600 },
    ],
  },
  {
    index: 3,
    name: 'Area 4',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 2,
    fuelSpacing: 2500,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'fast', interval: 1000, offset: 200, canFire: false },
      { type: 'smartBomb',    count: 1, interval: 700,  offset: 400 },
    ],
  },
  {
    index: 4,
    name: 'Area 5',
    length: AREA_LENGTH_NORMAL,
    terrain: 'cavern',
    fuelCount: 4,
    fuelSpacing: 1200,
    targetCount: 4,
    targetSpacing: 1400,
    spawns: [
      { type: 'fallingMine',  interval: 500,  offset: 250, fromCeiling: true },
    ],
  },
  {
    index: 5,
    name: 'Area 6',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'rovingTank',   interval: 900,  offset: 500 },
      { type: 'groundRocket', variant: 'slow', interval: 1800, offset: 200, canFire: true },
    ],
  },
  {
    index: 6,
    name: 'Area 7',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 5,
    targetSpacing: 1100,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1000, offset: 300, canFire: false },
      { type: 'meteor',       interval: 600,  offset: 200 },
      { type: 'greenMeteor',  once: true,     offset: 1000 },
    ],
  },
  {
    index: 7,
    name: 'Area 8',
    length: AREA_LENGTH_NORMAL,
    terrain: 'mountain',
    fuelCount: 3,
    fuelSpacing: 1800,
    targetCount: 6,
    targetSpacing: 900,
    spawns: [
      { type: 'groundRocket', variant: 'slow', interval: 1200, offset: 400, canFire: false },
      { type: 'rovingTank',   interval: 2000, offset: 800, canFire: false },
      { type: 'ufo',          interval: 1400, offset: 600 },
    ],
  },
  {
    index: 8,
    name: 'Area 9',
    length: AREA_LENGTH_SHORT,
    terrain: 'city',
    fuelCount: 2,
    fuelSpacing: 1200,
    targetCount: 4,
    targetSpacing: 700,
    spawns: [
      { type: 'sidewinder',   interval: 600,  offset: 300 },
    ],
  },
  {
    index: 9,
    name: 'Area 10',
    length: AREA_LENGTH_NORMAL,
    terrain: 'city',
    fuelCount: 2,
    fuelSpacing: 2000,
    targetCount: 8,
    targetSpacing: 700,
    spawns: [
      { type: 'groundRocket', variant: 'fast', interval: 500, offset: 200, canFire: true },
    ],
  },
  {
    index: 10,
    name: 'Base',
    length: 4000,
    terrain: 'city',
    fuelCount: 0,
    fuelSpacing: 1,
    targetCount: 0,
    targetSpacing: 1,
    isBase: true,
    spawns: [
      { type: 'smartBomb', count: 2, groupSpacing: 80, interval: 600, offset: 400 },
      { type: 'rovingTank', interval: 500, offset: 200, canFire: true },
    ],
  },
];

function getAreaStartX(areaIndex) {
  let x = 0;
  for (let i = 0; i < areaIndex && i < AREA_CONFIG.length; i++) {
    x += AREA_CONFIG[i].length;
  }
  return x;
}

function getAreaAtX(worldX) {
  let x = 0;
  for (let i = 0; i < AREA_CONFIG.length; i++) {
    const end = x + AREA_CONFIG[i].length;
    if (worldX < end) return i;
    x = end;
  }
  return AREA_CONFIG.length - 1;
}

function getTotalLength() {
  let total = 0;
  for (let i = 0; i < AREA_CONFIG.length; i++) total += AREA_CONFIG[i].length;
  return total;
}

var BASE_AREA_INDEX = 10;

module.exports = {
  AREA_CONFIG,
  AREA_LENGTH_NORMAL,
  AREA_LENGTH_SHORT,
  AREA_CLEAR_DURATION,
  BASE_AREA_INDEX,
  getAreaStartX,
  getAreaAtX,
  getTotalLength,
};
