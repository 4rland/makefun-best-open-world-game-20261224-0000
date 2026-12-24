// Builds the painted ground once: meadows, highland crags, the Tarnmere lake, the Sallow Run,
// farm fields and the roads, into one offscreen canvas the camera blits from.

import { WORLD_W, WORLD_H, PAL } from './config.js';
import { makeRng, hash2 } from './rng.js';
import { distToPath, lakePointIn } from './world.js';

export function buildTerrain(world) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(4411);

  ctx.fillStyle = PAL.grassA;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Broad colour drifts: olive to the south, grey-green across the north heights.
  const tones = [PAL.grassB, PAL.grassC, PAL.moss, '#68854a', '#587447', '#6f8b4e'];
  for (let i = 0; i < 520; i++) {
    const x = rng.range(-100, WORLD_W + 100);
    const y = rng.range(-60, WORLD_H + 60);
    const rx = rng.range(90, 340);
    const ry = rx * rng.range(0.5, 0.9);
    let tone = rng.pick(tones);
    if (y < 860) tone = rng.pick(['#6b7a55', '#75815b', '#5f6f4f', '#7f8360']);
    if (y > 2150) tone = rng.pick(['#6f7d4d', '#8a8c58', '#5f7247', '#7d8450']);
    ctx.globalAlpha = rng.range(0.16, 0.38);
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rng.range(0, Math.PI), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  paintHills(ctx, world, rng);
  paintFields(ctx, world);
  paintRiver(ctx, world, rng);
  paintLake(ctx, world, rng);
  paintRoads(ctx, world, rng);
  paintGroundDetail(ctx, world, rng);
  return canvas;
}

function paintHills(ctx, world, rng) {
  for (const hill of world.hills) {
    const inner = hill.r * 0.28;
    const grad = ctx.createRadialGradient(hill.x, hill.y, inner, hill.x, hill.y, hill.r);
    grad.addColorStop(0, hill.name === 'crag' ? 'rgba(180,172,152,0.85)' : 'rgba(146,150,106,0.55)');
    grad.addColorStop(0.55, 'rgba(112,118,88,0.34)');
    grad.addColorStop(1, 'rgba(60,72,50,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(hill.x, hill.y, hill.r, hill.r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    // Contour rings read as height on a survey map.
    ctx.strokeStyle = 'rgba(58, 68, 46, 0.20)';
    ctx.lineWidth = 2;
    for (let k = 1; k <= 4; k++) {
      const rr = hill.r * (0.24 + k * 0.17);
      ctx.beginPath();
      let started = false;
      for (let a = 0; a <= 64; a++) {
        const ang = (a / 64) * Math.PI * 2;
        const wobble = 1 + 0.12 * Math.sin(ang * 3 + hill.x * 0.01) + 0.05 * (hash2(k, a, 3) - 0.5);
        const px = hill.x + Math.cos(ang) * rr * wobble;
        const py = hill.y + Math.sin(ang) * rr * 0.82 * wobble;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    if (hill.name === 'crag') {
      for (let i = 0; i < 70; i++) {
        const a = rng.range(0, Math.PI * 2);
        const rr = Math.sqrt(rng.next()) * hill.r * 0.92;
        const x = hill.x + Math.cos(a) * rr;
        const y = hill.y + Math.sin(a) * rr * 0.82;
        ctx.fillStyle = rng.chance(0.5) ? 'rgba(196,189,172,0.5)' : 'rgba(120,114,104,0.45)';
        ctx.beginPath();
        ctx.ellipse(x, y, rng.range(6, 22), rng.range(4, 12), rng.range(0, 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function paintFields(ctx, world) {
  for (const f of world.fields) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.fillStyle = 'rgba(206, 184, 118, 0.92)';
    ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
    const stripe = f.crop === 'cabbage' ? '#5f8044' : f.crop === 'flax' ? '#8f9bb0' : '#d8b95e';
    for (let y = -f.h / 2 + 6; y < f.h / 2 - 4; y += 9) {
      ctx.fillStyle = stripe;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(-f.w / 2 + 4, y, f.w - 8, 4);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#7b6540';
    ctx.lineWidth = 3;
    ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
    ctx.restore();
  }
}

function paintRiver(ctx, world, rng) {
  const river = world.river;
  strokePath(ctx, river, 150, '#c3ad7c');
  strokePath(ctx, river, 122, PAL.waterShallow);
  strokePath(ctx, river, 92, PAL.waterMid);
  strokePath(ctx, river, 58, PAL.waterDeep);
  ctx.strokeStyle = 'rgba(223, 244, 234, 0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const seg = rng.int(0, river.length - 2);
    const t = rng.next();
    const x = river[seg][0] + (river[seg + 1][0] - river[seg][0]) * t + rng.range(-40, 40);
    const y = river[seg][1] + (river[seg + 1][1] - river[seg][1]) * t + rng.range(-40, 40);
    ctx.beginPath();
    ctx.arc(x, y, rng.range(3, 9), 0.2, 1.6);
    ctx.stroke();
  }
}

function lakeShape(rng) {
  const pts = [];
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const wobble = 1 + 0.09 * Math.sin(a * 3 + 0.7) + 0.05 * Math.sin(a * 5 + 1.3) + 0.035 * (hash2(i, 9, 5) - 0.5);
    pts.push([Math.cos(a) * wobble, Math.sin(a) * wobble]);
  }
  return pts;
}

function paintLake(ctx, world, rng) {
  const shape = lakeShape(rng);
  const draw = (scale, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < shape.length; i++) {
      const px = world.lake.x + shape[i][0] * world.lake.rx * scale;
      const py = world.lake.y + shape[i][1] * world.lake.ry * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  draw(1.13, '#c3ad7c');
  draw(1.05, PAL.sand);
  draw(0.99, PAL.waterShallow);
  draw(0.93, PAL.waterMid);
  draw(0.78, PAL.waterDeep);
  draw(0.38, '#25505f');

  // Ripples.
  ctx.strokeStyle = 'rgba(220, 242, 232, 0.42)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, Math.PI * 2);
    const rr = Math.sqrt(rng.next()) * 0.88;
    const x = world.lake.x + Math.cos(a) * world.lake.rx * rr * 0.95;
    const y = world.lake.y + Math.sin(a) * world.lake.ry * rr * 0.95;
    ctx.beginPath();
    ctx.arc(x, y, rng.range(4, 13), 0.1, 2.1);
    ctx.stroke();
  }

  // The Bell islet and its old stone causeway.
  ctx.fillStyle = '#c3ad7c';
  ctx.beginPath();
  ctx.ellipse(2950, 2330, 66, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a914f';
  ctx.beginPath();
  ctx.ellipse(2950, 2330, 54, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  const cw = [[2900, 2150], [2870, 2210], [2916, 2280], [2950, 2330]];
  strokePath(ctx, cw, 34, '#6f6a60');
  strokePath(ctx, cw, 28, '#a8a091');
  ctx.strokeStyle = 'rgba(60, 56, 50, 0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < cw.length - 1; i++) {
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = cw[i][0] + (cw[i + 1][0] - cw[i][0]) * t;
      const y = cw[i][1] + (cw[i + 1][1] - cw[i][1]) * t;
      ctx.beginPath();
      ctx.moveTo(x - 14, y - 6);
      ctx.lineTo(x + 14, y + 6);
      ctx.stroke();
    }
  }
}

function paintRoads(ctx, world, rng) {
  for (const road of world.roads) {
    if (road.kind === 'causeway') continue;
    const isTrail = road.kind === 'trail';
    strokePath(ctx, road.pts, road.width + 12, isTrail ? '#7c633f' : PAL.roadEdge);
    strokePath(ctx, road.pts, road.width, isTrail ? PAL.trail : PAL.road);
    if (!isTrail) {
      ctx.save();
      ctx.setLineDash([16, 20]);
      ctx.lineCap = 'round';
      strokePath(ctx, road.pts, 3, 'rgba(240, 224, 183, 0.75)');
      ctx.restore();
    }
    // Wheel ruts and grit.
    ctx.strokeStyle = 'rgba(94, 72, 42, 0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < road.pts.length - 1; i++) {
      const a = road.pts[i];
      const b = road.pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.floor(len / 34);
      for (let k = 0; k < n; k++) {
        if (rng.chance(0.55)) continue;
        const t = (k + rng.next()) / n;
        const x = a[0] + (b[0] - a[0]) * t + rng.range(-road.width * 0.3, road.width * 0.3);
        const y = a[1] + (b[1] - a[1]) * t + rng.range(-road.width * 0.3, road.width * 0.3);
        ctx.beginPath();
        ctx.ellipse(x, y, rng.range(2, 5), rng.range(1, 2.4), rng.range(0, 3), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(120, 96, 60, 0.35)';
        ctx.fill();
      }
    }
  }
}

function paintGroundDetail(ctx, world, rng) {
  // Grass tufts, pebbles and damp patches at map scale.
  for (let i = 0; i < 2600; i++) {
    const x = rng.range(0, WORLD_W);
    const y = rng.range(0, WORLD_H);
    if (lakePointIn(x, y)) continue;
    const shade = rng.chance(0.5) ? 'rgba(58, 79, 42, 0.4)' : 'rgba(142, 160, 90, 0.34)';
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng.range(-3, 3), y - rng.range(3, 7));
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 4 + rng.range(-2, 2), y - rng.range(2, 6));
    ctx.stroke();
  }
  for (let i = 0; i < 380; i++) {
    const x = rng.range(0, WORLD_W);
    const y = rng.range(0, WORLD_H);
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(190, 184, 168, 0.5)' : 'rgba(96, 92, 82, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, rng.range(1.5, 4), 0, Math.PI * 2);
    ctx.fill();
  }
}

function strokePath(ctx, pts, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();
}

export function distToRoad(world, x, y) {
  let best = Infinity;
  for (const road of world.roads) {
    const d = distToPath(x, y, road.pts) - road.width * 0.5;
    if (d < best) best = d;
  }
  return best;
}
