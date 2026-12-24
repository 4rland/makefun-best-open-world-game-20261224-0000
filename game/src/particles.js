// Small lives of the vale: fireflies over the water, dust behind the buggy, sparks when
// a shard lifts or a beacon catches.

import { makeRng, clamp } from './rng.js';

export function createParticles(world) {
  const rng = makeRng(77123);
  const fireflies = [];
  for (let i = 0; i < 190; i++) {
    const zone = world.places[rng.int(0, world.places.length - 1)];
    const a = rng.range(0, Math.PI * 2);
    const rr = rng.range(40, 420);
    fireflies.push({
      x: zone.x + Math.cos(a) * rr,
      y: zone.y + Math.sin(a) * rr,
      phase: rng.range(0, 6.28),
      speed: rng.range(0.4, 1.3),
      drift: rng.range(10, 34),
      size: rng.range(1.6, 3.1),
    });
  }
  return { fireflies, dust: [], sparks: [] };
}

export function spawnDust(particles, x, y, angle, speed) {
  const back = angle + Math.PI + (Math.random() - 0.5) * 0.6;
  particles.dust.push({
    x: x + Math.cos(back) * 34,
    y: y + Math.sin(back) * 34,
    vx: Math.cos(back) * (20 + speed * 0.12),
    vy: Math.sin(back) * (20 + speed * 0.12) - 8,
    life: 0,
    max: 0.72,
    r: 4 + Math.random() * 5,
  });
  if (particles.dust.length > 160) particles.dust.shift();
}

export function spawnSpark(particles, x, y, hue = 0) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 70 + Math.random() * 150;
    particles.sparks.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      life: 0,
      max: 0.7 + Math.random() * 0.6,
      hue,
      size: 2 + Math.random() * 2.4,
    });
  }
  if (particles.sparks.length > 420) particles.sparks.splice(0, 80);
}

export function spawnEmber(particles, x, y) {
  for (let i = 0; i < 54; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const sp = 80 + Math.random() * 220;
    particles.sparks.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0,
      max: 0.9 + Math.random() * 0.9,
      hue: 1,
      size: 2.4 + Math.random() * 3,
    });
  }
  if (particles.sparks.length > 520) particles.sparks.splice(0, 120);
}

export function updateParticles(particles, dt) {
  for (const d of particles.dust) {
    d.life += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= 1 - 1.6 * dt;
    d.vy *= 1 - 1.6 * dt;
    d.r += dt * 14;
  }
  particles.dust = particles.dust.filter((d) => d.life < d.max);
  for (const s of particles.sparks) {
    s.life += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 190 * dt;
    s.vx *= 1 - 1.1 * dt;
  }
  particles.sparks = particles.sparks.filter((s) => s.life < s.max);
}

export function drawParticles(ctx, particles, view, time) {
  const { x: vx, y: vy, w: vw, h: vh } = view;
  // Fireflies drift with the evening air.
  for (const f of particles.fireflies) {
    if (f.x < vx - 30 || f.x > vx + vw + 30 || f.y < vy - 30 || f.y > vy + vh + 30) continue;
    const fx = f.x + Math.sin(time * f.speed + f.phase) * f.drift;
    const fy = f.y + Math.cos(time * f.speed * 0.7 + f.phase) * f.drift * 0.6;
    const pulse = Math.max(0, Math.sin(time * 1.8 + f.phase * 3));
    const alpha = 0.25 + 0.65 * pulse;
    ctx.fillStyle = `rgba(255, 226, 140, ${alpha})`;
    ctx.beginPath();
    ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 200, 90, ${alpha * 0.22})`;
    ctx.beginPath();
    ctx.arc(fx, fy, f.size * 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of particles.dust) {
    const a = clamp(1 - d.life / d.max, 0, 1);
    ctx.fillStyle = `rgba(214, 190, 146, ${a * 0.42})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of particles.sparks) {
    const a = clamp(1 - s.life / s.max, 0, 1);
    ctx.fillStyle = s.hue === 1 ? `rgba(255, 168, 84, ${a})` : `rgba(255, 226, 150, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}
