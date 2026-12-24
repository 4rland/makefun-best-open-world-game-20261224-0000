// The overlay: the task card, a compass strip, a corner of map, the prompt pill, and the toasts.

import { VIEW_W, VIEW_H, PAL, TITLE, PLACES } from './config.js';
import { toScreen } from './camera.js';
import { clamp, angleDelta } from './rng.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, radius = 14, fill = 'rgba(26, 32, 22, 0.84)') {
  ctx.fillStyle = 'rgba(12, 16, 10, 0.35)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 4, w, h, radius);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6, radius);
  ctx.stroke();
}

export function drawHud(ctx, state) {
  const { quest, world, player, buggy, cam, time, mapOpen } = state;
  if (mapOpen) return;
  drawQuestCard(ctx, quest, world, time);
  drawCompass(ctx, state);
  drawMinimap(ctx, state);
  drawModeChip(ctx, state);
  drawPrompt(ctx, quest);
  drawToasts(ctx, quest);
  drawObjectiveMarker(ctx, state);
  drawWinBanner(ctx, state);
  drawControlsHint(ctx, state);
}

function drawQuestCard(ctx, quest, world, time) {
  const x = 26;
  const y = 24;
  const w = 336;
  const h = 186;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 11px ${SANS}`;
  ctx.fillText('T H E   L O N G   D U S K', x + 20, y + 30);
  ctx.fillStyle = 'rgba(246, 236, 210, 0.96)';
  ctx.font = `600 21px ${SERIF}`;
  ctx.fillText('Wake the three beacons', x + 20, y + 56);
  ctx.fillStyle = 'rgba(226, 212, 180, 0.62)';
  ctx.font = `13px ${SANS}`;
  ctx.fillText('Gather Sun Shards, then light each tower', x + 20, y + 75);
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.2)';
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 86);
  ctx.lineTo(x + w - 20, y + 86);
  ctx.stroke();

  world.beacons.forEach((b, i) => {
    const ry = y + 106 + i * 24;
    const lit = quest.litIds.has(b.id);
    ctx.fillStyle = lit ? PAL.gold : 'rgba(246, 236, 210, 0.25)';
    ctx.beginPath();
    ctx.arc(x + 27, ry - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.strokeStyle = `rgba(255, 210, 120, ${0.4 + 0.25 * Math.sin(time * 3 + i)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + 27, ry - 4, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = lit ? 'rgba(255, 236, 190, 0.98)' : 'rgba(236, 224, 196, 0.8)';
    ctx.font = `${lit ? '600 ' : ''}14px ${SANS}`;
    ctx.fillText(b.name, x + 42, ry);
    ctx.fillStyle = lit ? PAL.gold : 'rgba(220, 204, 170, 0.45)';
    ctx.font = `11px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(lit ? 'BURNING' : 'DARK', x + w - 20, ry);
    ctx.textAlign = 'left';
  });

  // Sun shard pips in the footer.
  const fy = y + h - 20;
  for (let i = 0; i < 3; i++) {
    const sx = x + 26 + i * 22;
    const have = i < quest.shards;
    ctx.fillStyle = have ? PAL.gold : 'rgba(246, 236, 210, 0.18)';
    ctx.beginPath();
    ctx.moveTo(sx, fy - 9);
    ctx.lineTo(sx + 7, fy);
    ctx.lineTo(sx, fy + 7);
    ctx.lineTo(sx - 7, fy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(236, 224, 196, 0.72)';
  ctx.font = `12px ${SANS}`;
  ctx.fillText('Sun Shards carried', x + 96, fy + 4);
  ctx.textAlign = 'right';
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText(`${quest.shards} / 3`, x + w - 20, fy + 4);
  ctx.textAlign = 'left';
}

function drawCompass(ctx, state) {
  const { player, buggy, quest, world } = state;
  const w = 460;
  const h = 38;
  const x = VIEW_W / 2 - w / 2;
  const y = 24;
  panel(ctx, x, y, w, h, 12, 'rgba(26, 32, 22, 0.78)');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 2, w - 12, h - 4, 9);
  ctx.clip();

  const facing = player.driving ? buggy.angle : player.facing;
  const heading = Math.atan2(Math.sin(facing), Math.cos(facing));
  const pxPerRad = 120;
  const cardinal = [
    { a: -Math.PI / 2, label: 'N' },
    { a: 0, label: 'E' },
    { a: Math.PI / 2, label: 'S' },
    { a: Math.PI, label: 'W' },
  ];
  ctx.textAlign = 'center';
  for (const c of cardinal) {
    const d = angleDelta(heading, c.a);
    if (Math.abs(d) > 1.5) continue;
    const px = VIEW_W / 2 + d * pxPerRad;
    ctx.fillStyle = c.label === 'N' ? PAL.gold : 'rgba(240, 228, 200, 0.62)';
    ctx.font = `600 ${c.label === 'N' ? 15 : 13}px ${SANS}`;
    ctx.fillText(c.label, px, y + 25);
  }
  for (let i = -6; i <= 6; i++) {
    const px = VIEW_W / 2 + i * 28;
    ctx.strokeStyle = 'rgba(240, 228, 200, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, y + 28);
    ctx.lineTo(px, y + 34);
    ctx.stroke();
  }
  // Landmark ticks and the objective marker.
  for (const p of world.places) {
    const a = Math.atan2(p.y - (buggy.y), p.x - (buggy.x));
    const d = angleDelta(heading, a);
    if (Math.abs(d) > 1.5) continue;
    const px = VIEW_W / 2 + d * pxPerRad;
    ctx.fillStyle = 'rgba(240, 228, 200, 0.45)';
    ctx.beginPath();
    ctx.moveTo(px, y + 8);
    ctx.lineTo(px + 4, y + 12);
    ctx.lineTo(px, y + 16);
    ctx.lineTo(px - 4, y + 12);
    ctx.closePath();
    ctx.fill();
  }
  if (quest.objective) {
    const o = quest.objective;
    const cx = player.driving ? buggy.x : player.x;
    const cy = player.driving ? buggy.y : player.y;
    const a = Math.atan2(o.y - cy, o.x - cx);
    const d = angleDelta(heading, a);
    if (Math.abs(d) < 1.45) {
      const px = VIEW_W / 2 + d * pxPerRad;
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.moveTo(px, y + 4);
      ctx.lineTo(px + 7, y + 13);
      ctx.lineTo(px - 7, y + 13);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2, y + h - 2);
  ctx.lineTo(VIEW_W / 2 - 5, y + h + 5);
  ctx.lineTo(VIEW_W / 2 + 5, y + h + 5);
  ctx.closePath();
  ctx.fill();
}

function drawMinimap(ctx, state) {
  const { cam, world, quest, terrain, player, buggy } = state;
  const size = 184;
  const x = 26;
  const y = VIEW_H - size - 26;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 10, 0.35)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 4, size, size, 16);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 16);
  ctx.clip();

  const span = 1500; // world px shown across the minimap
  const cx = player.driving ? buggy.x : player.x;
  const cy = player.driving ? buggy.y : player.y;
  const sx = ((cx - span / 2) / world.w) * terrain.width;
  const sy = ((cy - span / 2) / world.h) * terrain.height;
  const sw = (span / world.w) * terrain.width;
  const sh = (span / world.h) * terrain.height;
  ctx.drawImage(terrain, sx, sy, sw, sh, x, y, size, size);

  const mapX = (wx) => x + ((wx - (cx - span / 2)) / span) * size;
  const mapY = (wy) => y + ((wy - (cy - span / 2)) / span) * size;

  // Objective route on the minimap.
  if (quest.objective?.route) {
    ctx.strokeStyle = 'rgba(255, 206, 110, 0.9)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    quest.objective.route.forEach((p, i) => {
      if (i === 0) ctx.moveTo(mapX(p[0]), mapY(p[1]));
      else ctx.lineTo(mapX(p[0]), mapY(p[1]));
    });
    ctx.stroke();
  }
  for (const b of world.beacons) {
    const lit = quest.litIds.has(b.id);
    const bx = mapX(b.x);
    const by = mapY(b.y);
    if (bx < x || by < y || bx > x + size || by > y + size) continue;
    ctx.fillStyle = lit ? PAL.gold : 'rgba(255, 240, 210, 0.65)';
    ctx.beginPath();
    ctx.arc(bx, by, lit ? 4.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.shards) {
    if (quest.taken.has(s.id)) continue;
    const mx = mapX(s.x);
    const my = mapY(s.y);
    if (mx < x || my < y || mx > x + size || my > y + size) continue;
    ctx.fillStyle = 'rgba(255, 224, 140, 0.95)';
    ctx.beginPath();
    ctx.moveTo(mx, my - 5);
    ctx.lineTo(mx + 4.5, my);
    ctx.lineTo(mx, my + 5);
    ctx.lineTo(mx - 4.5, my);
    ctx.closePath();
    ctx.fill();
  }
  const facing = player.driving ? buggy.angle : player.facing;
  ctx.save();
  ctx.translate(mapX(cx), mapY(cy));
  ctx.rotate(facing);
  ctx.fillStyle = '#fff3d4';
  ctx.strokeStyle = 'rgba(30, 24, 14, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, 5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const grad = ctx.createLinearGradient(x, y + size - 46, x, y + size);
  grad.addColorStop(0, 'rgba(18, 24, 16, 0)');
  grad.addColorStop(1, 'rgba(18, 24, 16, 0.72)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + size - 46, size, 46);
  ctx.restore();

  ctx.strokeStyle = 'rgba(232, 204, 140, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, size - 2, size - 2, 16);
  ctx.stroke();
  ctx.fillStyle = 'rgba(246, 234, 204, 0.9)';
  ctx.font = `600 11px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY', x + 16, y + size - 14);
  ctx.fillStyle = 'rgba(240, 228, 200, 0.55)';
  ctx.font = `11px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText('M — map', x + size - 14, y + size - 14);
  ctx.textAlign = 'left';
}

function drawModeChip(ctx, state) {
  const { player, buggy, quest } = state;
  const w = 232;
  const h = 58;
  const x = VIEW_W - w - 26;
  const y = VIEW_H - h - 26;
  panel(ctx, x, y, w, h, 14);
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 11px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(player.driving ? 'ON BOARD' : 'ON FOOT', x + 18, y + 22);
  ctx.fillStyle = 'rgba(246, 236, 210, 0.95)';
  ctx.font = `600 19px ${SERIF}`;
  if (player.driving) {
    const kmh = Math.round(Math.abs(buggy.speed) * 0.26);
    ctx.fillText(`Sand buggy · ${kmh} km/h`, x + 18, y + 44);
  } else {
    ctx.fillText('The long road', x + 18, y + 44);
  }
  // Breath bar.
  const bx = x + w - 70;
  const by = y + 34;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(240, 228, 200, 0.16)';
  ctx.fillRect(0, 0, 46, 6);
  ctx.fillStyle = player.stamina > 25 ? '#7fc4a8' : '#d4764a';
  ctx.fillRect(0, 0, 46 * (player.stamina / 100), 6);
  ctx.restore();
  ctx.fillStyle = 'rgba(230, 218, 190, 0.55)';
  ctx.font = `10px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('BREATH', bx + 3, by + 18);
  ctx.textAlign = 'left';
  void quest;
}

function drawPrompt(ctx, quest) {
  if (!quest.prompt) return;
  const label = quest.prompt.label;
  const key = quest.prompt.text;
  ctx.font = `600 16px ${SANS}`;
  const tw = ctx.measureText(label).width;
  const w = tw + 84;
  const h = 48;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 118;
  panel(ctx, x, y, w, h, 24, 'rgba(22, 28, 18, 0.92)');
  ctx.fillStyle = quest.prompt.kind === 'beacon-locked' ? '#7b6a4a' : PAL.gold;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 10, 28, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#221a0e';
  ctx.font = `700 17px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(key, x + 26, y + 30);
  ctx.fillStyle = 'rgba(248, 238, 212, 0.96)';
  ctx.font = `600 16px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 50, y + 30);
}

function drawToasts(ctx, quest) {
  let y = 84;
  for (const t of [...quest.toasts].reverse()) {
    const tIn = clamp(t.t / 0.28, 0, 1);
    const tOut = clamp((4.2 - t.t) / 0.5, 0, 1);
    const alpha = Math.min(tIn, tOut);
    const w = 268;
    const x = VIEW_W - w - 26 + (1 - tIn) * 30;
    ctx.save();
    ctx.globalAlpha = alpha;
    panel(ctx, x, y, w, 56, 12, 'rgba(24, 30, 20, 0.86)');
    ctx.fillStyle = PAL.gold;
    ctx.font = `600 10px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(t.text.toUpperCase(), x + 16, y + 21);
    ctx.fillStyle = 'rgba(246, 236, 210, 0.95)';
    ctx.font = `600 16px ${SERIF}`;
    ctx.fillText(t.sub, x + 16, y + 42);
    ctx.restore();
    y += 64;
  }
}

function drawObjectiveMarker(ctx, state) {
  const { quest, cam, player, buggy, time } = state;
  if (!quest.objective || quest.won) return;
  const o = quest.objective;
  const sp = toScreen(cam, o.x, o.y);
  const cx = player.driving ? buggy.x : player.x;
  const cy = player.driving ? buggy.y : player.y;
  const d = Math.round(Math.hypot(o.x - cx, o.y - cy) / 12); // metres
  const onScreen = sp.x > 40 && sp.x < VIEW_W - 40 && sp.y > 90 && sp.y < VIEW_H - 90;
  if (onScreen) {
    const bob = Math.sin(time * 3.2) * 5;
    ctx.save();
    ctx.translate(sp.x, sp.y - 78 + bob);
    ctx.fillStyle = 'rgba(255, 206, 110, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(10, -4);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(24, 26, 18, 0.66)';
    ctx.font = `600 12px ${SANS}`;
    const label = o.kind === 'shard' ? 'Sun Shard' : o.name;
    const tw = ctx.measureText(label).width;
    ctx.beginPath();
    ctx.roundRect(-tw / 2 - 9, -26, tw + 18, 20, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(248, 236, 206, 0.95)';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -12);
    ctx.restore();
  } else {
    const ang = Math.atan2(sp.y - VIEW_H / 2, sp.x - VIEW_W / 2);
    const rx = VIEW_W / 2 - 90;
    const ry = VIEW_H / 2 - 90;
    const px = VIEW_W / 2 + Math.cos(ang) * rx;
    const py = VIEW_H / 2 + Math.sin(ang) * ry;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255, 206, 110, 0.95)';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, 10);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(248, 236, 206, 0.9)';
    ctx.font = `600 12px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${d} m`, px, py + 28);
  }
  ctx.textAlign = 'left';
}

function drawWinBanner(ctx, state) {
  const { quest, time } = state;
  if (!quest.won) return;
  const age = time - quest.wonAt;
  const slide = clamp(age / 0.6, 0, 1);
  const w = 560;
  const h = 132;
  const x = VIEW_W / 2 - w / 2;
  const y = 170 - (1 - slide) * 40;
  ctx.save();
  ctx.globalAlpha = slide;
  panel(ctx, x, y, w, h, 18, 'rgba(28, 32, 20, 0.92)');
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.goldHot;
  ctx.font = `600 30px ${SERIF}`;
  ctx.fillText('The vale glows again', VIEW_W / 2, y + 50);
  ctx.fillStyle = 'rgba(240, 228, 198, 0.85)';
  ctx.font = `15px ${SANS}`;
  ctx.fillText('Three beacons burning. The long dusk turns back.', VIEW_W / 2, y + 78);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.75)';
  ctx.font = `13px ${SANS}`;
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`Crossed in ${mins}m ${String(secs).padStart(2, '0')}s · ${Math.round(state.distance / 12)} m travelled`, VIEW_W / 2, y + 104);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawControlsHint(ctx, state) {
  if (state.hintAge > 18) return;
  const alpha = clamp(1 - (state.hintAge - 14) / 4, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const text = 'WASD move · Shift run · E use · M map · drag the map with the mouse';
  ctx.font = `13px ${SANS}`;
  const tw = ctx.measureText(text).width;
  const x = VIEW_W / 2 - tw / 2 - 16;
  const y = VIEW_H - 22;
  ctx.fillStyle = 'rgba(20, 26, 18, 0.7)';
  ctx.beginPath();
  ctx.roundRect(x, y - 20, tw + 32, 30, 15);
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 230, 204, 0.85)';
  ctx.fillText(text, x + 16, y);
  ctx.restore();
}

export function drawTitle(ctx, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, 'rgba(20, 26, 18, 0.78)');
  grad.addColorStop(0.5, 'rgba(20, 26, 18, 0.42)');
  grad.addColorStop(1, 'rgba(20, 26, 18, 0.86)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 14px ${SANS}`;
  ctx.fillText('A  V A L E  A T  D U S K', VIEW_W / 2, 260);
  ctx.fillStyle = '#fbeccd';
  ctx.font = `700 84px ${SERIF}`;
  ctx.fillText(TITLE, VIEW_W / 2, 348);
  ctx.fillStyle = 'rgba(240, 228, 200, 0.85)';
  ctx.font = `19px ${SANS}`;
  ctx.fillText('Gather the Sun Shards. Wake the three beacons before night.', VIEW_W / 2, 396);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.9)';
  ctx.font = `600 17px ${SANS}`;
  ctx.fillText('Press Enter or click to begin', VIEW_W / 2, 470);
  ctx.fillStyle = 'rgba(226, 212, 180, 0.6)';
  ctx.font = `13px ${SANS}`;
  ctx.fillText(`${PLACES.length} named places · walk or drive · one seed, one valley`, VIEW_W / 2, 500);
  ctx.restore();
  ctx.textAlign = 'left';
}
