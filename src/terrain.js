'use strict';

const TERRAIN_TYPES = {
  MOUNTAIN: 'mountain',
  CAVERN: 'cavern',
  CITY: 'city',
};

const TERRAIN_PARAMS = {
  [TERRAIN_TYPES.MOUNTAIN]: {
    amplitude: 55,
    frequency: 0.008,
    baseHeight: 60,
    color: '#3a5c1a',
    edgeColor: '#6a9c3a',
    detailColor: '#2a4010',
  },
  [TERRAIN_TYPES.CAVERN]: {
    amplitude: 30,
    frequency: 0.018,
    baseHeight: 50,
    color: '#2a2020',
    edgeColor: '#4a3535',
    detailColor: '#1a1010',
    minGap: 90,
    gapVariance: 40,
    gapFrequency: 0.011,
  },
  [TERRAIN_TYPES.CITY]: {
    amplitude: 40,
    frequency: 0.04,
    baseHeight: 45,
    color: '#334433',
    edgeColor: '#556655',
    detailColor: '#1a2211',
  },
};

const CHOPPER_SAFE_HEIGHT = 20;

function pseudoRandom(x) {
  const x_scaled = x * 0.123456789;
  return (Math.sin(x_scaled) * 10000) % 1;
}

function getNoise(x, freq, amp) {
  return Math.sin(x * freq) * amp;
}

function getOctaveNoise(x, freq, amp, octaves, phaseShift) {
  const ph = phaseShift || 0;
  let total = 0;
  const n = octaves || 4;
  for (let i = 0; i < n; i++) {
    total += getNoise(x + ph * (i + 1), freq * Math.pow(2.1, i), amp / Math.pow(2, i));
  }
  return total;
}

function getTerrainHeight(type, x) {
  const p = TERRAIN_PARAMS[type];
  if (!p) return 100;

  switch (type) {
    case TERRAIN_TYPES.MOUNTAIN: {
      const baseNoise = getOctaveNoise(x, p.frequency, p.amplitude, 4, 0);
      const slowWave = getNoise(x, p.frequency * 0.3, p.amplitude * 0.6);
      return p.baseHeight + baseNoise + slowWave;
    }
    case TERRAIN_TYPES.CAVERN: {
      const baseNoise = getOctaveNoise(x, p.frequency, p.amplitude, 4, 17);
      return p.baseHeight + baseNoise;
    }
    case TERRAIN_TYPES.CITY: {
      const baseNoise = getOctaveNoise(x, p.frequency, p.amplitude, 3, 43);
      const raw = p.baseHeight + baseNoise;
      return Math.floor(raw / 16) * 16;
    }
    default:
      return p.baseHeight;
  }
}

function getCeilingHeight(type, x, floorHeight) {
  if (type !== TERRAIN_TYPES.CAVERN) return null;
  const p = TERRAIN_PARAMS[TERRAIN_TYPES.CAVERN];
  // Gap varies independently of floor, but is always >= minGap
  // Math.abs ensures the noise only widens the gap, never narrows it below minGap
  const gapNoise = Math.abs(getOctaveNoise(x, p.gapFrequency, p.gapVariance, 4, 83));
  const gap = p.minGap + gapNoise;
  return floorHeight + gap;
}

const TERRAIN_ORDER = [
  TERRAIN_TYPES.MOUNTAIN,
  TERRAIN_TYPES.CITY,
  TERRAIN_TYPES.CAVERN,
  TERRAIN_TYPES.CITY,
  TERRAIN_TYPES.MOUNTAIN,
];

const SECTOR_SIZE = 3000;
const BLEND_SIZE = 600;

function seededType(seed, sector) {
  const types = Object.values(TERRAIN_TYPES);
  const hash = Math.abs(Math.sin(seed * 9301 + sector * 49297 + 233) * 1000000) | 0;
  return types[hash % types.length];
}

function createTerrainManager(seed) {
  const s = seed !== undefined ? seed : (typeof Date !== 'undefined' ? Date.now() % 999983 : 0);
  return {
    currentType: seededType(s, 0),
    nextType: seededType(s, 1),
    transitionStart: SECTOR_SIZE - BLEND_SIZE,
    transitionEnd: SECTOR_SIZE,
    lastSector: 0,
    seed: s,
    areaOverride: null,
    areaConfigs: null,
  };
}

function _resolveAreaTypes(areaConfigs, worldX) {
  let x = 0;
  for (let i = 0; i < areaConfigs.length; i++) {
    const cfg = areaConfigs[i];
    const startX = x;
    const endX = x + cfg.length;
    if (worldX < endX || i === areaConfigs.length - 1) {
      const prevType = i > 0 ? areaConfigs[i - 1].terrain : cfg.terrain;
      const nextType = i < areaConfigs.length - 1 ? areaConfigs[i + 1].terrain : cfg.terrain;
      const distFromStart = worldX - startX;
      const distFromEnd = endX - worldX;
      if (distFromStart < BLEND_SIZE) {
        const t = 1 - distFromStart / BLEND_SIZE;
        return { current: cfg.terrain, next: prevType, t: t };
      }
      if (distFromEnd < BLEND_SIZE) {
        const t = 1 - distFromEnd / BLEND_SIZE;
        return { current: cfg.terrain, next: nextType, t: t };
      }
      return { current: cfg.terrain, next: cfg.terrain, t: 0 };
    }
    x = endX;
  }
  return { current: areaConfigs[0].terrain, next: areaConfigs[0].terrain, t: 0 };
}

function _resolveTypes(tm, worldX) {
  if (tm.areaConfigs) {
    return _resolveAreaTypes(tm.areaConfigs, worldX);
  }

  const ov = tm.areaOverride;
  if (!ov) return { current: tm.currentType, next: tm.nextType, t: blendFactor(tm, worldX) };

  const AREA_BLEND = BLEND_SIZE;
  const inZone = worldX >= ov.startX && worldX < ov.endX;
  const nearStart = worldX >= ov.startX - AREA_BLEND && worldX < ov.startX;
  const nearEnd = worldX >= ov.endX - AREA_BLEND && worldX < ov.endX;

  if (nearStart) {
    const t = (worldX - (ov.startX - AREA_BLEND)) / AREA_BLEND;
    return { current: tm.currentType, next: ov.type, t: t };
  }
  if (nearEnd) {
    const t = (worldX - (ov.endX - AREA_BLEND)) / AREA_BLEND;
    return { current: ov.type, next: tm.nextType, t: t };
  }
  if (inZone) {
    return { current: ov.type, next: ov.type, t: 0 };
  }
  return { current: tm.currentType, next: tm.nextType, t: blendFactor(tm, worldX) };
}

function getTerrainHeightAt(tm, worldX, vh) {
  const resolved = _resolveTypes(tm, worldX);
  const sx = worldX + tm.seed;
  const hCurrent = getTerrainHeight(resolved.current, sx);
  const raw = resolved.t === 0 ? hCurrent : hCurrent * (1 - resolved.t) + getTerrainHeight(resolved.next, sx) * resolved.t;
  const maxH = vh ? vh * MAX_TERRAIN_HEIGHT_RATIO : 9999;
  return Math.max(MIN_TERRAIN_HEIGHT, Math.min(maxH, raw));
}

function updateTerrainManager(tm, worldX) {
  const sector = Math.floor(worldX / SECTOR_SIZE);

  if (sector > tm.lastSector) {
    tm.lastSector = sector;
    tm.currentType = tm.nextType;
    tm.nextType = seededType(tm.seed, sector + 1);
    tm.transitionStart = (sector + 1) * SECTOR_SIZE - BLEND_SIZE;
    tm.transitionEnd = (sector + 1) * SECTOR_SIZE;
  }
}

function blendFactor(tm, worldX) {
  const { transitionStart: start, transitionEnd: end } = tm;
  if (worldX < start) return 0;
  if (worldX >= end) return 1;
  return (worldX - start) / (end - start);
}

const MIN_TERRAIN_HEIGHT = 20;
const MAX_TERRAIN_HEIGHT_RATIO = 0.55;

function getSampledHeight(tm, worldX, vh) {
  const resolved = _resolveTypes(tm, worldX);
  const sx = worldX + tm.seed;
  const hCurrent = getTerrainHeight(resolved.current, sx);
  const raw = resolved.t === 0 ? hCurrent : hCurrent * (1 - resolved.t) + getTerrainHeight(resolved.next, sx) * resolved.t;
  const maxH = vh ? vh * MAX_TERRAIN_HEIGHT_RATIO : 9999;
  return Math.max(MIN_TERRAIN_HEIGHT, Math.min(maxH, raw));
}

function getSampledCeilingHeight(tm, worldX, vh) {
  const resolved = _resolveTypes(tm, worldX);
  const sx = worldX + tm.seed;
  const floorHeight = getSampledHeight(tm, worldX, vh);
  const vhSafe = vh || 400;
  const cCurrent = getCeilingHeight(resolved.current, sx, floorHeight);
  const cNext = getCeilingHeight(resolved.next, sx, floorHeight);

  if (resolved.t === 0) return cCurrent;
  if (resolved.t === 1) return cNext;

  const a = cCurrent !== null ? cCurrent : floorHeight + vhSafe;
  const b = cNext !== null ? cNext : floorHeight + vhSafe;

  return a * (1 - resolved.t) + b * resolved.t;
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

function lerpColor(colorA, colorB, t) {
  const [r1, g1, b1] = hexToRgb(colorA);
  const [r2, g2, b2] = hexToRgb(colorB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function _lerpTerrainColor(field, resolvedMid) {
  const paramA = TERRAIN_PARAMS[resolvedMid.current];
  const paramB = TERRAIN_PARAMS[resolvedMid.next];
  const cA = paramA[field];
  const cB = paramB[field];
  return resolvedMid.t > 0 ? lerpColor(cA, cB, resolvedMid.t) : cA;
}

function clearSky(ctx, viewport) {
  const { width: vw, height: vh } = viewport;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, vw, vh);
}

function renderTerrain(ctx, tm, world, viewport) {
  const { width: vw, height: vh } = viewport;
  const worldX = world.worldX;

  const midX = worldX + vw / 2;
  const midResolved = _resolveTypes(tm, midX);
  const fillColor = _lerpTerrainColor('color', midResolved);
  const edgeColor = _lerpTerrainColor('edgeColor', midResolved);

  const leftResolved = _resolveTypes(tm, worldX);
  const rightResolved = _resolveTypes(tm, worldX + vw);
  const isCavern = leftResolved.current === TERRAIN_TYPES.CAVERN || leftResolved.next === TERRAIN_TYPES.CAVERN ||
                   rightResolved.current === TERRAIN_TYPES.CAVERN || rightResolved.next === TERRAIN_TYPES.CAVERN;

  const isCity = midResolved.current === TERRAIN_TYPES.CITY || midResolved.next === TERRAIN_TYPES.CITY;

  const step = 2;
  const cols = Math.ceil(vw / step) + 1;
  const floorYs = new Int16Array(cols);
  const ceilYs = isCavern ? new Int16Array(cols) : null;

  for (let ci = 0; ci < cols; ci++) {
    const wx = worldX + ci * step;
    const h = getSampledHeight(tm, wx, vh);
    floorYs[ci] = (vh - h) | 0;
    if (isCavern) {
      const c = getSampledCeilingHeight(tm, wx, vh);
      ceilYs[ci] = c !== null ? ((vh - c) | 0) : 0;
    }
  }

  ctx.beginPath();
  ctx.moveTo(0, vh);
  for (let ci = 0; ci < cols; ci++) {
    ctx.lineTo(ci * step, floorYs[ci]);
  }
  ctx.lineTo(vw, vh);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();

  if (isCavern) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let ci = 0; ci < cols; ci++) {
      ctx.lineTo(ci * step, ceilYs[ci]);
    }
    ctx.lineTo(vw, 0);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
  }

  ctx.fillStyle = edgeColor;
  for (let ci = 0; ci < cols - 1; ci++) {
    const x = ci * step;
    const y = floorYs[ci];
    ctx.fillRect(x, y, step, 2);
  }
  if (isCavern) {
    for (let ci = 0; ci < cols - 1; ci++) {
      const x = ci * step;
      const y = ceilYs[ci];
      ctx.fillRect(x, y - 2, step, 2);
    }
  }

  if (isCity) {
    ctx.fillStyle = '#4a5544';
    const buildingSeed = Math.floor(worldX / 40) * 40;
    for (let bx = buildingSeed - 40; bx < worldX + vw + 40; bx += 40) {
      const bVariant = (Math.abs(Math.sin(bx * 0.031)) * 3) | 0;
      const bWidth = 24 + bVariant * 6;
      const bHeight = 8 + bVariant * 8;
      const ci = ((bx - worldX) / step) | 0;
      const floorY = (ci >= 0 && ci < cols) ? floorYs[ci] : (vh - 45);
      const bScreenX = bx - worldX;
      ctx.fillRect(bScreenX | 0, (floorY - bHeight) | 0, bWidth, bHeight);
      ctx.fillStyle = '#2a3322';
      for (let wx = bScreenX + 3; wx < bScreenX + bWidth - 3; wx += 7) {
        ctx.fillRect(wx | 0, (floorY - bHeight + 3) | 0, 4, 4);
      }
      ctx.fillStyle = '#4a5544';
    }
  }
}

module.exports = {
  TERRAIN_TYPES,
  TERRAIN_PARAMS,
  SECTOR_SIZE,
  BLEND_SIZE,
  createTerrainManager,
  updateTerrainManager,
  blendFactor,
  getSampledHeight,
  getSampledCeilingHeight,
  getCeilingHeight,
  getTerrainHeightAt,
  clearSky,
  renderTerrain,
  _resolveAreaTypes,
};
