'use strict';

const {
  createParticleSystem,
  spawnParticles,
  updateParticles,
  renderParticles,
  PARTICLE_CONFIGS,
} = require('../src/particles');

function makeMockCtx() {
  return {
    fillStyle: null,
    globalAlpha: 1,
    fillRect: jest.fn(),
  };
}

describe('createParticleSystem', () => {
  test('returns object with empty particles array', () => {
    const ps = createParticleSystem();
    expect(ps).toHaveProperty('particles');
    expect(Array.isArray(ps.particles)).toBe(true);
    expect(ps.particles.length).toBe(0);
  });
});

describe('spawnParticles', () => {
  test('laser type adds particles', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 100, 200, 'laser');
    expect(ps.particles.length).toBe(PARTICLE_CONFIGS.laser.count);
  });

  test('bomb type adds more particles than laser', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 100, 200, 'bomb');
    expect(ps.particles.length).toBe(PARTICLE_CONFIGS.bomb.count);
    expect(PARTICLE_CONFIGS.bomb.count).toBeGreaterThan(PARTICLE_CONFIGS.laser.count);
  });

  test('destroy type adds even more particles', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 100, 200, 'destroy');
    expect(ps.particles.length).toBe(PARTICLE_CONFIGS.destroy.count);
    expect(PARTICLE_CONFIGS.destroy.count).toBeGreaterThanOrEqual(PARTICLE_CONFIGS.bomb.count);
  });

  test('particles start at given x, y position', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 300, 150, 'laser');
    for (const p of ps.particles) {
      expect(p.x).toBe(300);
      expect(p.y).toBe(150);
    }
  });

  test('all spawned particles start active', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    for (const p of ps.particles) {
      expect(p.active).toBe(true);
    }
  });

  test('particles have positive life', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'bomb');
    for (const p of ps.particles) {
      expect(p.life).toBeGreaterThan(0);
    }
  });

  test('particles have non-zero velocity', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'destroy');
    const anyMoving = ps.particles.some(p => p.vx !== 0 || p.vy !== 0);
    expect(anyMoving).toBe(true);
  });

  test('laser particles use yellow/white colors', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    const colors = ps.particles.map(p => p.color);
    const laserColors = PARTICLE_CONFIGS.laser.colors;
    for (const c of colors) {
      expect(laserColors).toContain(c);
    }
  });

  test('multiple spawns accumulate particles', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    spawnParticles(ps, 10, 10, 'laser');
    expect(ps.particles.length).toBe(PARTICLE_CONFIGS.laser.count * 2);
  });
});

describe('updateParticles', () => {
  test('particles move each frame', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 100, 100, 'laser');
    const x0 = ps.particles[0].x;
    const y0 = ps.particles[0].y;
    updateParticles(ps, 0.1);
    const moved = ps.particles.some(p => p.x !== x0 || p.y !== y0);
    expect(moved).toBe(true);
  });

  test('particles life decreases each frame', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    const life0 = ps.particles[0].life;
    updateParticles(ps, 0.1);
    if (ps.particles.length > 0) {
      expect(ps.particles[0].life).toBeLessThan(life0);
    }
  });

  test('particles deactivate when life runs out', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    updateParticles(ps, PARTICLE_CONFIGS.laser.life + 0.1);
    expect(ps.particles.length).toBe(0);
  });

  test('dead particles removed from array', () => {
    const ps = createParticleSystem();
    ps.particles.push({
      x: 0, y: 0, vx: 0, vy: 0,
      life: 0.01, maxLife: 0.3,
      color: '#fff', size: 2, active: true,
    });
    updateParticles(ps, 0.1);
    expect(ps.particles.length).toBe(0);
  });

  test('live particles survive update', () => {
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    updateParticles(ps, 0.01);
    expect(ps.particles.length).toBeGreaterThan(0);
  });
});

describe('renderParticles', () => {
  test('calls fillRect for each active particle', () => {
    const ctx = makeMockCtx();
    const ps = createParticleSystem();
    spawnParticles(ps, 100, 100, 'laser');
    renderParticles(ctx, ps);
    expect(ctx.fillRect).toHaveBeenCalledTimes(PARTICLE_CONFIGS.laser.count);
  });

  test('resets globalAlpha to 1 after rendering', () => {
    const ctx = makeMockCtx();
    const ps = createParticleSystem();
    spawnParticles(ps, 0, 0, 'laser');
    renderParticles(ctx, ps);
    expect(ctx.globalAlpha).toBe(1);
  });

  test('does not draw inactive particles', () => {
    const ctx = makeMockCtx();
    const ps = createParticleSystem();
    ps.particles.push({
      x: 0, y: 0, vx: 0, vy: 0,
      life: 0, maxLife: 0.3,
      color: '#fff', size: 2, active: false,
    });
    renderParticles(ctx, ps);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
