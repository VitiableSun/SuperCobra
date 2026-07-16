'use strict';

const PARTICLE_CONFIGS = {
  laser: {
    count: 4,
    colors: ['#ffff00', '#ffffff', '#ffee44'],
    speed: 120,
    life: 0.3,
    size: 2,
  },
  bomb: {
    count: 8,
    colors: ['#ff6600', '#ff2200', '#ffaa00', '#ffffff'],
    speed: 160,
    life: 0.5,
    size: 3,
  },
  destroy: {
    count: 10,
    colors: ['#ff2222', '#ff6600', '#ffff00', '#ffffff'],
    speed: 200,
    life: 0.6,
    size: 3,
  },
  crash: {
    count: 16,
    colors: ['#ff4400', '#ff8800', '#ffcc00', '#ffffff', '#ff2200'],
    speed: 220,
    life: 0.7,
    size: 4,
  },
};

function createParticleSystem() {
  return { particles: [] };
}

function spawnParticles(ps, x, y, type) {
  const cfg = PARTICLE_CONFIGS[type] || PARTICLE_CONFIGS.laser;
  for (let i = 0; i < cfg.count; i++) {
    const angle = (i / cfg.count) * Math.PI * 2;
    const speed = cfg.speed * (0.5 + Math.random() * 0.5);
    ps.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: cfg.life,
      maxLife: cfg.life,
      color: cfg.colors[i % cfg.colors.length],
      size: cfg.size,
      active: true,
    });
  }
}

function updateParticles(ps, dt) {
  for (let i = 0; i < ps.particles.length; i++) {
    const p = ps.particles[i];
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
    }
  }
  let w = 0;
  for (let r = 0; r < ps.particles.length; r++) {
    if (ps.particles[r].active) ps.particles[w++] = ps.particles[r];
  }
  ps.particles.length = w;
}

function renderParticles(ctx, ps) {
  for (let i = 0; i < ps.particles.length; i++) {
    const p = ps.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.floor(p.x - p.size / 2), Math.floor(p.y - p.size / 2), p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

module.exports = {
  createParticleSystem,
  spawnParticles,
  updateParticles,
  renderParticles,
  PARTICLE_CONFIGS,
};
