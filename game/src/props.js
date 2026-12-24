// Everything that stands on the ground: trees, boulders, reeds, the buildings of Cinderpost,
// the landmarks, the beacons, the sun shards, the buggy and the walker. All drawn with a
// low golden sun from the north-west, so shadows fall to the south-east.

import { PAL } from './config.js';
import { hash2, clamp } from './rng.js';

export function drawRoute(ctx, world, route, time) {
  if (!route || route.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255, 198, 92, 0.16)';
  ctx.lineWidth = 26;
  tracePath(ctx, route);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.85)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 20]);
  ctx.lineDashOffset = -((time * 42) % 36);
  tracePath(ctx, route);
  ctx.stroke();
  ctx.setLineDash([]);
  // Arrowheads flowing along the route.
  for (let i = 0; i < route.length - 1; i++) {
    const [ax, ay] = route[i];
    const [bx, by] = route[i + 1];
    const ang = Math.atan2(by - ay, bx - ax);
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = 60; d < len; d += 240) {
      const t = d / len;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(255, 236, 190, 0.9)';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-6, 8);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function tracePath(ctx, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
}

function inView(x, y, view, pad = 80) {
  return (
    x > view.x - pad &&
    x < view.x + view.w + pad &&
    y > view.y - pad &&
    y < view.y + view.h + pad
  );
}

export function drawShadow(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.fillStyle = `rgba(18, 24, 18, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function pine(ctx, x, y, s, hue) {
  drawShadow(ctx, x + 9 * s, y + 5 * s, 14 * s, 6 * s, 0.26);
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(x - 2.2 * s, y - 14 * s, 4.4 * s, 16 * s);
  const dark = hue > 0.5 ? '#2c4a33' : '#314f2f';
  const mid = hue > 0.5 ? '#3d6240' : '#436539';
  const light = hue > 0.5 ? '#5c8452' : '#62874b';
  for (let i = 0; i < 3; i++) {
    const w = (20 - i * 4.4) * s;
    const yy = y - (12 + i * 13) * s;
    ctx.fillStyle = i === 2 ? light : i === 1 ? mid : dark;
    ctx.beginPath();
    ctx.moveTo(x, yy - 22 * s);
    ctx.lineTo(x - w, yy + 4 * s);
    ctx.lineTo(x + w, yy + 4 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(214, 226, 150, 0.30)';
  ctx.beginPath();
  ctx.moveTo(x, y - 52 * s);
  ctx.lineTo(x - 6 * s, y - 32 * s);
  ctx.lineTo(x - 1 * s, y - 34 * s);
  ctx.closePath();
  ctx.fill();
}

function oak(ctx, x, y, s, hue, time) {
  const sway = Math.sin(time * 0.9 + x * 0.01) * 1.6 * s;
  drawShadow(ctx, x + 15 * s, y + 6 * s, 22 * s, 9 * s, 0.27);
  ctx.strokeStyle = '#5b4127';
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 1 * s + sway * 0.3, y - 18 * s);
  ctx.stroke();
  const blobs = [
    [-13, -30, 15],
    [12, -32, 16],
    [0, -44, 18],
    [-2, -24, 17],
  ];
  const tones = hue > 0.5 ? ['#3f6034', '#4f753c', '#628c46', '#79a154'] : ['#47612f', '#5a7738', '#6f8c45', '#8aa355'];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br] = blobs[i];
    ctx.fillStyle = tones[i === 3 ? 1 : i];
    ctx.beginPath();
    ctx.arc(x + bx * s + sway, y + by * s, br * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = tones[3];
  ctx.beginPath();
  ctx.arc(x - 7 * s + sway, y - 44 * s, 9.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232, 240, 168, 0.35)';
  ctx.beginPath();
  ctx.arc(x - 11 * s + sway, y - 48 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
}

function birch(ctx, x, y, s, hue, time) {
  const sway = Math.sin(time * 1.25 + x * 0.013) * 2.2 * s;
  drawShadow(ctx, x + 10 * s, y + 4 * s, 14 * s, 6 * s, 0.24);
  ctx.strokeStyle = '#e4dcc2';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 2 * s, y - 22 * s, x + sway, y - 42 * s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60, 52, 40, 0.6)';
  ctx.lineWidth = 1.4 * s;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, y - (6 + i * 9) * s);
    ctx.lineTo(x + 2 * s, y - (7 + i * 9) * s);
    ctx.stroke();
  }
  const tones = hue > 0.5 ? ['#7d9b4e', '#93b25c', '#aec86d'] : ['#8a9a48', '#a4b357', '#c2cc70'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = tones[i];
    ctx.beginPath();
    ctx.ellipse(x + sway + (i - 1) * 9 * s, y - (46 + i * 5) * s, 12 * s, 9 * s, 0.3 * i, 0, Math.PI * 2);
    ctx.fill();
  }
}

function rock(ctx, r) {
  const s = r.size;
  ctx.fillStyle = 'rgba(18, 24, 18, 0.26)';
  ctx.beginPath();
  ctx.ellipse(r.x + s * 0.35, r.y + s * 0.28, s * 0.95, s * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const base = r.tone > 0.5 ? '#8e8a80' : '#7d7a72';
  const light = r.tone > 0.5 ? '#bdb6a5' : '#aaa395';
  const dark = '#5a5750';
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.moveTo(r.x - s, r.y + s * 0.2);
  ctx.lineTo(r.x - s * 0.55, r.y - s * 0.7);
  ctx.lineTo(r.x + s * 0.15, r.y - s * 0.95);
  ctx.lineTo(r.x + s * 0.85, r.y - s * 0.3);
  ctx.lineTo(r.x + s * 0.75, r.y + s * 0.35);
  ctx.lineTo(r.x - s * 0.2, r.y + s * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(r.x - s * 0.55, r.y - s * 0.7);
  ctx.lineTo(r.x + s * 0.15, r.y - s * 0.95);
  ctx.lineTo(r.x + s * 0.42, r.y - s * 0.42);
  ctx.lineTo(r.x - s * 0.32, r.y - s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(r.x + s * 0.2, r.y - s * 0.1);
  ctx.lineTo(r.x + s * 0.85, r.y - s * 0.3);
  ctx.lineTo(r.x + s * 0.75, r.y + s * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function reed(ctx, r, time) {
  const sway = Math.sin(time * 1.6 + r.sway) * 2.2;
  ctx.strokeStyle = '#7d8a45';
  ctx.lineWidth = 1.8;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + i * 3, r.y);
    ctx.quadraticCurveTo(r.x + i * 3 + sway * 0.4, r.y - r.h * 0.6, r.x + i * 3 + sway, r.y - r.h);
    ctx.stroke();
    ctx.fillStyle = '#8f6b3a';
    ctx.beginPath();
    ctx.ellipse(r.x + i * 3 + sway, r.y - r.h, 2, 5, 0.1 * i, 0, Math.PI * 2);
    ctx.fill();
  }
}

function building(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.rot);
  ctx.fillStyle = 'rgba(18, 24, 18, 0.3)';
  ctx.fillRect(-b.w / 2 + 10, -b.h / 2 + 10, b.w, b.h);
  ctx.fillStyle = b.wall;
  ctx.fillRect(-b.w / 2, -b.h / 2 + 8, b.w, b.h - 12);
  // Roof: two slopes that meet at a ridge line.
  const ridgeY = -b.h / 2;
  const g = ctx.createLinearGradient(0, ridgeY, 0, b.h / 2);
  g.addColorStop(0, shade(b.roof, 26));
  g.addColorStop(0.55, b.roof);
  g.addColorStop(1, shade(b.roof, -26));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-b.w / 2 - 5, -b.h / 2 + 10);
  ctx.lineTo(0, ridgeY - 16);
  ctx.lineTo(b.w / 2 + 5, -b.h / 2 + 10);
  ctx.lineTo(b.w / 2 + 3, b.h / 2 - 2);
  ctx.lineTo(-b.w / 2 - 3, b.h / 2 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 22, 14, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, ridgeY - 16);
  ctx.lineTo(0, b.h / 2 - 2);
  ctx.stroke();
  ctx.fillStyle = '#5c5044';
  ctx.fillRect(b.w * 0.22, ridgeY - 20, 8, 12);
  ctx.fillStyle = 'rgba(255, 222, 150, 0.85)';
  ctx.fillRect(-b.w * 0.3, -2, 9, 9);
  ctx.fillStyle = '#3c2c1e';
  ctx.fillRect(b.w * 0.08, 4, 11, b.h / 2 - 8);
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
}

function standingStone(ctx, s, index) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.lean);
  ctx.fillStyle = 'rgba(18, 24, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(s.h * 0.35, 4, s.w * 0.9, s.w * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(-s.w / 2, -s.h, s.w / 2, 0);
  g.addColorStop(0, '#b6b1a4');
  g.addColorStop(0.55, '#8b877c');
  g.addColorStop(1, '#625f58');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-s.w / 2, 2);
  ctx.lineTo(-s.w / 2 + 2, -s.h + 8);
  ctx.lineTo(0, -s.h);
  ctx.lineTo(s.w / 2 - 1, -s.h + 10);
  ctx.lineTo(s.w / 2, 2);
  ctx.closePath();
  ctx.fill();
  if (s.carved) {
    ctx.strokeStyle = 'rgba(255, 198, 92, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -s.h * 0.58, 4, 0, Math.PI * 2);
    ctx.moveTo(0, -s.h * 0.72);
    ctx.lineTo(0, -s.h * 0.42);
    ctx.moveTo(-4, -s.h * 0.5);
    ctx.lineTo(4, -s.h * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function millTower(ctx, x, y, time) {
  drawShadow(ctx, x + 22, y + 12, 34, 16, 0.3);
  ctx.fillStyle = '#cbbd9a';
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 10);
  ctx.lineTo(x - 20, y - 46);
  ctx.lineTo(x + 20, y - 46);
  ctx.lineTo(x + 24, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90, 76, 52, 0.25)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 22 + i * 12, y - 44, 3, 52);
  ctx.fillStyle = '#7a4c31';
  ctx.beginPath();
  ctx.moveTo(x - 28, y - 44);
  ctx.lineTo(x, y - 72);
  ctx.lineTo(x + 28, y - 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d2c1d';
  ctx.beginPath();
  ctx.arc(x, y - 20, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 7, y - 20, 14, 12);
  // Sails turning in the wind.
  ctx.save();
  ctx.translate(x, y - 34);
  ctx.rotate(time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(60, 42, 26, 0.85)';
    ctx.fillRect(4, -2, 44, 4);
    ctx.fillStyle = 'rgba(238, 226, 196, 0.9)';
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(46, -4);
    ctx.lineTo(42, -16);
    ctx.lineTo(12, -13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 96, 64, 0.7)';
    ctx.lineWidth = 1.2;
    for (let k = 14; k < 44; k += 7) {
      ctx.beginPath();
      ctx.moveTo(k, -4);
      ctx.lineTo(k - 2, -14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function signalMast(ctx, x, y, time) {
  drawShadow(ctx, x + 26, y + 6, 36, 8, 0.26);
  ctx.strokeStyle = '#4a4036';
  ctx.lineWidth = 3;
  const w = 16;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x - 2, y - 120);
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + 2, y - 120);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#6b5d4c';
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const half = w * (1 - t) + 2 * t;
    const yy = y - 120 * t;
    ctx.beginPath();
    ctx.moveTo(x - half, yy);
    ctx.lineTo(x + half, yy);
    ctx.stroke();
    if (i < 8) {
      const t2 = (i + 1) / 9;
      const half2 = w * (1 - t2) + 2 * t2;
      ctx.beginPath();
      ctx.moveTo(x - half, yy);
      ctx.lineTo(x + half2, y - 120 * t2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#c9b27e';
  ctx.beginPath();
  ctx.arc(x, y - 122, 5, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  ctx.fillStyle = `rgba(255, 96, 64, ${0.45 + pulse * 0.5})`;
  ctx.beginPath();
  ctx.arc(x, y - 122, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 130, 90, ${0.28 * (1 - pulse)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 122, 10 + pulse * 14, 0, Math.PI * 2);
  ctx.stroke();
}

function bellTower(ctx, x, y) {
  drawShadow(ctx, x + 12, y + 8, 30, 14, 0.22);
  ctx.fillStyle = 'rgba(30, 62, 70, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 44, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(x - 20, y - 70, x + 20, y);
  g.addColorStop(0, '#b7b2a4');
  g.addColorStop(0.6, '#8a8578');
  g.addColorStop(1, '#5f5b52');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 4);
  ctx.lineTo(x - 16, y - 54);
  ctx.lineTo(x + 16, y - 54);
  ctx.lineTo(x + 22, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4d5a55';
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 52);
  ctx.lineTo(x, y - 72);
  ctx.lineTo(x + 20, y - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d4844';
  ctx.beginPath();
  ctx.arc(x, y - 28, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 9, y - 28, 18, 16);
  const swing = Math.sin(1.1) * 0.12;
  ctx.save();
  ctx.translate(x, y - 34);
  ctx.rotate(swing);
  ctx.fillStyle = '#d9b56a';
  ctx.beginPath();
  ctx.moveTo(-7, 10);
  ctx.quadraticCurveTo(-9, 22, 0, 24);
  ctx.quadraticCurveTo(9, 22, 7, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6a2e';
  ctx.beginPath();
  ctx.arc(0, 25, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(180, 214, 200, 0.5)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x - 20 + i * 20, y + 10, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function beaconTower(ctx, b, time) {
  const lit = b.lit > 0;
  const x = b.x;
  const y = b.y;
  drawShadow(ctx, x + 20, y + 8, 32, 14, 0.3);
  if (lit) {
    const glow = ctx.createRadialGradient(x, y - 34, 6, x, y - 34, 230);
    glow.addColorStop(0, 'rgba(255, 186, 96, 0.55)');
    glow.addColorStop(0.4, 'rgba(255, 150, 70, 0.22)');
    glow.addColorStop(1, 'rgba(255, 130, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 34, 230, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stone plinth.
  ctx.fillStyle = '#6d665c';
  ctx.beginPath();
  ctx.ellipse(x, y, 30, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f8879';
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stacked tower body.
  ctx.fillStyle = '#a79e8b';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 4);
  ctx.lineTo(x - 13, y - 58);
  ctx.lineTo(x + 13, y - 58);
  ctx.lineTo(x + 18, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(60, 54, 44, 0.35)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 15 + i * 8, y - 56, 2.5, 52);
  ctx.fillStyle = '#5b5449';
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 56);
  ctx.lineTo(x + 20, y - 56);
  ctx.lineTo(x + 15, y - 70);
  ctx.lineTo(x - 15, y - 70);
  ctx.closePath();
  ctx.fill();
  // Iron brazier bowl.
  ctx.fillStyle = '#3f3a34';
  ctx.beginPath();
  ctx.ellipse(x, y - 72, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    for (let i = 0; i < 4; i++) {
      const ph = time * (5 + i * 1.3) + i * 1.7;
      const fx = x + Math.sin(ph) * (4 + i * 1.5);
      const fh = 18 + Math.sin(ph * 1.7) * 7 + i * 3;
      ctx.fillStyle = i === 0 ? '#ffe6a3' : i < 2 ? '#ffb24f' : 'rgba(255, 122, 54, 0.85)';
      ctx.beginPath();
      ctx.ellipse(fx, y - 78 - fh * 0.5, 7 - i, fh * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.6 + i * 0.27) % 1;
      ctx.fillStyle = `rgba(255, 200, 120, ${0.9 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(time * 2 + i * 2.1) * (8 + t * 16), y - 86 - t * 70, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#453b30';
    ctx.beginPath();
    ctx.ellipse(x, y - 73, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sunShard(ctx, s, time) {
  const bob = Math.sin(time * 2.1 + s.x * 0.01) * 5;
  const x = s.x;
  const y = s.y - 26 + bob;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.1);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 78);
  glow.addColorStop(0, 'rgba(255, 222, 140, 0.75)');
  glow.addColorStop(0.5, 'rgba(255, 190, 90, 0.25)');
  glow.addColorStop(1, 'rgba(255, 170, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 226, 160, ${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y + 2, 26 + pulse * 6, 10 + pulse * 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd77a';
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x + 10, y);
  ctx.lineTo(x, y + 16);
  ctx.lineTo(x - 10, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x + 4, y - 2);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x - 3, y - 3);
  ctx.closePath();
  ctx.fill();
}

function buggySprite(ctx, v, time) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.fillStyle = 'rgba(18, 24, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(8, 8, 34, 18, v.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(v.angle);
  // Wheels.
  ctx.fillStyle = '#2b2a28';
  for (const [wx, wy] of [[-20, -20], [-20, 20], [22, -20], [22, 20]]) {
    ctx.beginPath();
    ctx.roundRect(wx - 11, wy - 7, 22, 14, 5);
    ctx.fill();
  }
  // Chassis.
  const body = ctx.createLinearGradient(0, -18, 0, 18);
  body.addColorStop(0, '#e58a3f');
  body.addColorStop(1, '#b5552a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, -15);
  ctx.lineTo(20, -16);
  ctx.quadraticCurveTo(34, -12, 36, 0);
  ctx.quadraticCurveTo(34, 12, 20, 16);
  ctx.lineTo(-30, 15);
  ctx.closePath();
  ctx.fill();
  // Bonnet stripe and roll cage.
  ctx.fillStyle = '#f3d9a8';
  ctx.fillRect(-6, -5, 40, 10);
  ctx.strokeStyle = '#3a352f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -16);
  ctx.lineTo(-14, 16);
  ctx.moveTo(4, -16);
  ctx.lineTo(4, 16);
  ctx.stroke();
  ctx.fillStyle = '#2c2a27';
  ctx.beginPath();
  ctx.roundRect(-16, -10, 20, 20, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.beginPath();
  ctx.arc(-24, -11, 4, 0, Math.PI * 2);
  ctx.arc(-24, 11, 4, 0, Math.PI * 2);
  ctx.fill();
  // Front lamps.
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(35, -10, 4, 0, Math.PI * 2);
  ctx.arc(35, 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (Math.abs(v.speed) > 60) {
    const alpha = clamp(Math.abs(v.speed) / 500, 0, 0.8);
    for (let i = 0; i < 3; i++) {
      const t = (time * 3 + i * 0.33) % 1;
      const bx = v.x - Math.cos(v.angle) * (40 + t * 70);
      const by = v.y - Math.sin(v.angle) * (40 + t * 70);
      ctx.fillStyle = `rgba(206, 182, 138, ${(1 - t) * alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(bx, by, 6 + t * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function walker(ctx, p, time) {
  const bob = p.moving ? Math.sin(time * 11) * 1.5 : 0;
  const x = p.x;
  const y = p.y;
  drawShadow(ctx, x + 7, y + 5, 14, 7, 0.34);
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  // Legs.
  const stride = p.moving ? Math.sin(time * 11) * 5 : 0;
  ctx.strokeStyle = '#3d3126';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -4);
  ctx.lineTo(-3 + stride * 0.6, 4);
  ctx.moveTo(3, -4);
  ctx.lineTo(4 - stride * 0.6, 4);
  ctx.stroke();
  // Coat.
  const coat = ctx.createLinearGradient(0, -24, 0, -2);
  coat.addColorStop(0, '#f0d49a');
  coat.addColorStop(0.5, '#dcae63');
  coat.addColorStop(1, '#a8713c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-9, -20);
  ctx.quadraticCurveTo(0, -26, 9, -20);
  ctx.lineTo(10, -2);
  ctx.lineTo(-10, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 54, 26, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, -3);
  ctx.stroke();
  // Scarf, trailing to the wind.
  ctx.fillStyle = '#c84f2c';
  ctx.beginPath();
  ctx.ellipse(0, -21, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const wind = Math.sin(time * 7) * 3;
  ctx.beginPath();
  ctx.moveTo(4, -22);
  ctx.quadraticCurveTo(16, -20 + wind, 24, -14 + wind);
  ctx.lineTo(22, -10 + wind);
  ctx.quadraticCurveTo(12, -15, 3, -19);
  ctx.closePath();
  ctx.fill();
  // Head and hair.
  ctx.fillStyle = '#f0c193';
  ctx.beginPath();
  ctx.arc(0, -28, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath();
  ctx.arc(0, -30, 7.4, Math.PI * 1.05, Math.PI * 2.05);
  ctx.fill();
  // Traveller's lamp at the hip.
  ctx.fillStyle = 'rgba(255, 214, 130, 0.95)';
  ctx.beginPath();
  ctx.arc(-8, -8, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEntities(ctx, state) {
  const { world, view, time, buggy, player } = state;
  const sorted = [];
  for (const t of world.trees) if (inView(t.x, t.y, view)) sorted.push({ y: t.y, kind: 'tree', o: t });
  for (const r of world.rocks) if (inView(r.x, r.y, view)) sorted.push({ y: r.y, kind: 'rock', o: r });
  for (const r of world.reeds) if (inView(r.x, r.y, view)) sorted.push({ y: r.y, kind: 'reed', o: r });
  for (const f of world.flowers) if (inView(f.x, f.y, view)) sorted.push({ y: f.y, kind: 'flower', o: f });
  for (const b of world.buildings) if (inView(b.x, b.y, view)) sorted.push({ y: b.y + 40, kind: 'building', o: b });
  for (const s of world.stones) if (inView(s.x, s.y, view)) sorted.push({ y: s.y, kind: 'stone', o: s });
  for (const b of world.beacons) if (inView(b.x, b.y, view, 240)) sorted.push({ y: b.y, kind: 'beacon', o: b });
  for (const s of world.shards) if (!s.taken && inView(s.x, s.y, view)) sorted.push({ y: s.y, kind: 'shard', o: s });
  const mill = world.places.find((p) => p.id === 'mill');
  if (inView(mill.x, mill.y, view)) sorted.push({ y: mill.y, kind: 'mill', o: mill });
  const mast = world.places.find((p) => p.id === 'mast');
  if (inView(mast.x, mast.y, view, 160)) sorted.push({ y: mast.y, kind: 'mast', o: mast });
  const bell = world.places.find((p) => p.id === 'bell');
  if (inView(bell.x, bell.y, view)) sorted.push({ y: bell.y, kind: 'bell', o: bell });
  if (inView(buggy.x, buggy.y, view)) sorted.push({ y: buggy.y + (player.driving ? 0 : 0), kind: 'buggy', o: buggy });
  if (!player.driving && inView(player.x, player.y, view)) sorted.push({ y: player.y, kind: 'player', o: player });

  sorted.sort((a, b) => a.y - b.y);
  for (const item of sorted) {
    const o = item.o;
    switch (item.kind) {
      case 'tree':
        if (o.kind === 'pine') pine(ctx, o.x, o.y, o.size, o.hue);
        else if (o.kind === 'oak') oak(ctx, o.x, o.y, o.size, o.hue, time);
        else birch(ctx, o.x, o.y, o.size, o.hue, time);
        break;
      case 'rock':
        rock(ctx, o);
        break;
      case 'reed':
        reed(ctx, o, time);
        break;
      case 'flower': {
        const cols = ['#f2e6a0', '#e8927c', '#c8b6e0'];
        ctx.fillStyle = cols[o.c];
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'building':
        building(ctx, o);
        break;
      case 'stone':
        standingStone(ctx, o);
        break;
      case 'beacon':
        beaconTower(ctx, o, time);
        break;
      case 'shard':
        sunShard(ctx, o, time);
        break;
      case 'mill':
        millTower(ctx, o.x, o.y, time);
        break;
      case 'mast':
        signalMast(ctx, o.x, o.y, time);
        break;
      case 'bell':
        bellTower(ctx, o.x, o.y);
        break;
      case 'buggy':
        buggySprite(ctx, o, time);
        break;
      case 'player':
        walker(ctx, o, time);
        break;
    }
  }
  drawPlaceLabels(ctx, state);
}

function drawPlaceLabels(ctx, state) {
  const { world, view } = state;
  ctx.save();
  ctx.textAlign = 'center';
  for (const p of world.places) {
    if (!inView(p.x, p.y, view, 120)) continue;
    const alpha = p.seen ? 0.92 : 0.55;
    const text = p.name.toUpperCase();
    ctx.font = '600 15px Georgia, "Times New Roman", serif';
    const width = ctx.measureText(text).width;
    const y = p.y - (p.kind === 'mast' ? 148 : p.kind === 'mill' ? 104 : p.kind === 'bell' ? 96 : 88);
    ctx.fillStyle = `rgba(24, 26, 18, ${0.56 * alpha})`;
    ctx.beginPath();
    ctx.roundRect(p.x - width / 2 - 12, y - 15, width + 24, 24, 8);
    ctx.fill();
    ctx.fillStyle = `rgba(246, 232, 198, ${alpha})`;
    ctx.fillText(text, p.x, y + 2);
  }
  ctx.restore();
  void hash2;
}
