// The survey map screen: the whole vale, the road ring, every landmark named, the active route,
// a legend, and the quest log. Drag it with the mouse, wheel to zoom, click to drop a pin.

import { VIEW_W, VIEW_H, PAL, TITLE } from './config.js';
import { clamp } from './rng.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", "Segoe UI", sans-serif';
const MAP_BOX = { x: 64, y: 92, w: 800, h: 600 };

export function createMapView() {
  return { zoom: 1, ox: 0, oy: 0, dragging: false, pin: null };
}

export function updateMapView(state, input, dt) {
  const map = state.mapView;
  const p = input.pointer;
  if (input.wasPressed('back') || input.wasPressed('map')) {
    state.mapOpen = false;
    map.dragging = false;
    return;
  }
  if (p.down && p.x > MAP_BOX.x && p.x < MAP_BOX.x + MAP_BOX.w && p.y > MAP_BOX.y && p.y < MAP_BOX.y + MAP_BOX.h) {
    map.dragging = true;
  }
  if (!p.down) map.dragging = false;
  if (map.dragging && (p.dragX !== 0 || p.dragY !== 0)) {
    const scale = baseScale() * map.zoom;
    map.ox = clamp(map.ox - p.dragX / scale, -600, 600);
    map.oy = clamp(map.oy - p.dragY / scale, -600, 600);
    p.dragX = 0;
    p.dragY = 0;
  }
  const click = input.takeClick();
  if (click && !click.dragged && inBox(click.x, click.y) && map.pinAge !== 0) {
    const w = screenToWorld(map, click.x, click.y);
    map.pin = { x: w.x, y: w.y, t: 0 };
  }
  if (map.pin) map.pin.t += dt;
  void state;
  void VIEW_H;
}

function baseScale() {
  return Math.min(MAP_BOX.w / 4096, MAP_BOX.h / 3072);
}

function inBox(x, y) {
  return x > MAP_BOX.x && x < MAP_BOX.x + MAP_BOX.w && y > MAP_BOX.y && y < MAP_BOX.y + MAP_BOX.h;
}

function worldToScreen(map, wx, wy) {
  const s = baseScale() * map.zoom;
  const cx = 2048 + map.ox;
  const cy = 1536 + map.oy;
  return {
    x: MAP_BOX.x + MAP_BOX.w / 2 + (wx - cx) * s,
    y: MAP_BOX.y + MAP_BOX.h / 2 + (wy - cy) * s,
  };
}

function screenToWorld(map, sx, sy) {
  const s = baseScale() * map.zoom;
  const cx = 2048 + map.ox;
  const cy = 1536 + map.oy;
  return {
    x: (sx - MAP_BOX.x - MAP_BOX.w / 2) / s + cx,
    y: (sy - MAP_BOX.y - MAP_BOX.h / 2) / s + cy,
  };
}

export function drawMapView(ctx, state) {
  const { world, quest, terrain, player, buggy, mapView: map, time } = state;
  const px = player.driving ? buggy.x : player.x;
  const py = player.driving ? buggy.y : player.y;

  ctx.fillStyle = 'rgba(12, 16, 11, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const bx = 36;
  const by = 20;
  const bw = VIEW_W - 72;
  const bh = VIEW_H - 40;
  ctx.fillStyle = 'rgba(30, 36, 24, 0.96)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx + 1, by + 1, bw - 2, bh - 2, 20);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText('S U R V E Y   O F   T H E   V A L E', bx + 30, by + 36);
  ctx.fillStyle = '#fbeccd';
  ctx.font = `600 30px ${SERIF}`;
  ctx.fillText(TITLE, bx + 30, by + 68);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(236, 224, 196, 0.6)';
  ctx.font = `12px ${SANS}`;
  ctx.fillText('drag to pan · wheel-free survey sheet · M to close', bx + bw - 30, by + 62);
  ctx.textAlign = 'left';

  // Map window.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(MAP_BOX.x, MAP_BOX.y, MAP_BOX.w, MAP_BOX.h, 12);
  ctx.clip();
  ctx.fillStyle = '#141a11';
  ctx.fillRect(MAP_BOX.x, MAP_BOX.y, MAP_BOX.w, MAP_BOX.h);

  const s = baseScale() * map.zoom;
  const cx = 2048 + map.ox;
  const cy = 1536 + map.oy;
  const dx = MAP_BOX.x + MAP_BOX.w / 2 - cx * s;
  const dy = MAP_BOX.y + MAP_BOX.h / 2 - cy * s;
  ctx.drawImage(terrain, dx, dy, terrain.width * s, terrain.height * s);

  // Every road drawn crisp on top of the survey texture.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const road of world.roads) {
    ctx.strokeStyle = road.kind === 'causeway' ? 'rgba(214, 204, 176, 0.8)' : 'rgba(238, 214, 158, 0.85)';
    ctx.lineWidth = Math.max(1.6, road.width * 0.16 * s * 2);
    ctx.beginPath();
    road.pts.forEach((pt, i) => {
      const p = worldToScreen(map, pt[0], pt[1]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Active route.
  if (quest.objective?.route) {
    ctx.strokeStyle = 'rgba(255, 198, 92, 0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -((time * 26) % 18);
    ctx.beginPath();
    quest.objective.route.forEach((pt, i) => {
      const p = worldToScreen(map, pt[0], pt[1]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Landmark glyphs and names.
  for (const place of world.places) {
    const p = worldToScreen(map, place.x, place.y);
    if (!inside(p, 40)) continue;
    ctx.fillStyle = place.seen ? PAL.gold : 'rgba(240, 226, 196, 0.62)';
    ctx.strokeStyle = 'rgba(20, 24, 16, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (place.kind === 'town') ctx.rect(p.x - 5, p.y - 5, 10, 10);
    else if (place.kind === 'stones') {
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    } else if (place.kind === 'bell') {
      ctx.moveTo(p.x, p.y - 6);
      ctx.lineTo(p.x + 6, p.y + 5);
      ctx.lineTo(p.x - 6, p.y + 5);
      ctx.closePath();
    } else {
      ctx.moveTo(p.x, p.y - 6);
      ctx.lineTo(p.x + 6, p.y);
      ctx.lineTo(p.x, p.y + 6);
      ctx.lineTo(p.x - 6, p.y);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.font = `600 12.5px ${SANS}`;
    ctx.textAlign = 'left';
    const tw = ctx.measureText(place.name).width;
    ctx.fillStyle = 'rgba(18, 22, 14, 0.72)';
    ctx.beginPath();
    ctx.roundRect(p.x + 10, p.y - 12, tw + 12, 19, 6);
    ctx.fill();
    ctx.fillStyle = place.seen ? 'rgba(250, 240, 214, 0.98)' : 'rgba(230, 218, 190, 0.7)';
    ctx.fillText(place.name, p.x + 16, p.y + 2);
  }

  // Beacons and shards status.
  for (const b of world.beacons) {
    const p = worldToScreen(map, b.x, b.y);
    const lit = quest.litIds.has(b.id);
    ctx.beginPath();
    ctx.arc(p.x, p.y, lit ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PAL.gold : 'rgba(90, 82, 62, 0.95)';
    ctx.fill();
    ctx.strokeStyle = lit ? 'rgba(255, 240, 200, 0.95)' : 'rgba(230, 214, 180, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (lit) {
      ctx.strokeStyle = `rgba(255, 200, 100, ${0.4 + 0.3 * Math.sin(time * 3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const sh of world.shards) {
    if (quest.taken.has(sh.id)) continue;
    const p = worldToScreen(map, sh.x, sh.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(255, 224, 150, 0.95)';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }

  // Pin dropped with the mouse.
  if (map.pin) {
    const p = worldToScreen(map, map.pin.x, map.pin.y);
    ctx.strokeStyle = 'rgba(255, 120, 90, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 12, 6, 0, Math.PI * 2);
    ctx.moveTo(p.x, p.y - 6);
    ctx.lineTo(p.x, p.y + 8);
    ctx.stroke();
  }

  // You.
  const you = worldToScreen(map, px, py);
  ctx.save();
  ctx.translate(you.x, you.y);
  ctx.rotate(player.driving ? buggy.angle : player.facing);
  ctx.fillStyle = '#fff3d4';
  ctx.strokeStyle = 'rgba(30, 24, 14, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-7, 7);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-7, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 243, 212, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(you.x, you.y, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Frame around the map window.
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(MAP_BOX.x, MAP_BOX.y, MAP_BOX.w, MAP_BOX.h, 12);
  ctx.stroke();

  drawSidePanel(ctx, state, bx + bw - 300, by + 92, 270, 600);

  // Scale bar and compass rose under the map.
  const barY = MAP_BOX.y + MAP_BOX.h + 16;
  ctx.strokeStyle = 'rgba(240, 228, 200, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MAP_BOX.x, barY);
  ctx.lineTo(MAP_BOX.x + 500 * baseScale() * map.zoom * 4, barY);
  ctx.moveTo(MAP_BOX.x, barY - 5);
  ctx.lineTo(MAP_BOX.x, barY + 5);
  ctx.moveTo(MAP_BOX.x + 500 * baseScale() * map.zoom * 4, barY - 5);
  ctx.lineTo(MAP_BOX.x + 500 * baseScale() * map.zoom * 4, barY + 5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240, 228, 200, 0.7)';
  ctx.font = `12px ${SANS}`;
  ctx.fillText('2 000 m', MAP_BOX.x + 500 * baseScale() * map.zoom * 4 + 10, barY + 4);
  drawRose(ctx, MAP_BOX.x + MAP_BOX.w - 44, MAP_BOX.y + MAP_BOX.h + 34);
}

function inside(p, pad) {
  return p.x > MAP_BOX.x - pad && p.x < MAP_BOX.x + MAP_BOX.w + pad && p.y > MAP_BOX.y - pad && p.y < MAP_BOX.y + MAP_BOX.h + pad;
}

function drawSidePanel(ctx, state, x, y, w, h) {
  const { world, quest, player, buggy } = state;
  ctx.fillStyle = 'rgba(20, 26, 16, 0.85)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let cy = y + 30;
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 11px ${SANS}`;
  ctx.fillText('T H E   L O N G   D U S K', x + 18, cy);
  cy += 26;
  ctx.fillStyle = '#f8ead0';
  ctx.font = `600 19px ${SERIF}`;
  ctx.fillText('Wake the three beacons', x + 18, cy);
  cy += 26;

  for (const b of world.beacons) {
    const lit = quest.litIds.has(b.id);
    ctx.fillStyle = lit ? PAL.gold : 'rgba(240, 228, 200, 0.2)';
    ctx.beginPath();
    ctx.arc(x + 26, cy - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit ? 'rgba(255, 238, 198, 0.98)' : 'rgba(236, 224, 196, 0.78)';
    ctx.font = `${lit ? '600 ' : ''}13.5px ${SANS}`;
    ctx.fillText(b.name, x + 40, cy);
    ctx.textAlign = 'right';
    ctx.fillStyle = lit ? PAL.gold : 'rgba(226, 212, 180, 0.45)';
    ctx.font = `11px ${SANS}`;
    ctx.fillText(lit ? 'BURNING' : 'DARK', x + w - 18, cy);
    ctx.textAlign = 'left';
    cy += 26;
  }
  cy += 6;
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.2)';
  ctx.beginPath();
  ctx.moveTo(x + 18, cy - 10);
  ctx.lineTo(x + w - 18, cy - 10);
  ctx.stroke();

  ctx.fillStyle = PAL.gold;
  ctx.font = `600 11px ${SANS}`;
  ctx.fillText('L E G E N D', x + 18, cy + 8);
  cy += 30;
  const legend = [
    ['#fff3d4', 'You, and the way you face'],
    ['rgba(255, 198, 92, 0.95)', 'Route to the next objective'],
    [PAL.gold, 'Beacon — lit or still dark'],
    ['rgba(255, 224, 150, 0.95)', 'Sun Shard, unclaimed'],
    ['rgba(240, 226, 196, 0.62)', 'Named place, seen or rumoured'],
  ];
  for (const [col, label] of legend) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + 24, cy - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(236, 224, 196, 0.85)';
    ctx.font = `12.5px ${SANS}`;
    ctx.fillText(label, x + 38, cy);
    cy += 22;
  }
  cy += 6;
  ctx.strokeStyle = 'rgba(232, 204, 140, 0.2)';
  ctx.beginPath();
  ctx.moveTo(x + 18, cy - 10);
  ctx.lineTo(x + w - 18, cy - 10);
  ctx.stroke();

  ctx.fillStyle = PAL.gold;
  ctx.font = `600 11px ${SANS}`;
  ctx.fillText('J O U R N E Y', x + 18, cy + 8);
  cy += 30;
  const rows = [
    ['Distance walked', `${Math.round(state.distance / 12)} m`],
    ['Places found', `${quest.discoveredCount} / ${world.places.length}`],
    ['Shards carried', `${quest.shards} / 3`],
    ['Beacons burning', `${quest.lit} / 3`],
    ['Mode', player.driving ? 'Sand buggy' : 'On foot'],
  ];
  for (const [k, v] of rows) {
    ctx.fillStyle = 'rgba(226, 212, 180, 0.62)';
    ctx.font = `12.5px ${SANS}`;
    ctx.fillText(k, x + 18, cy);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(250, 240, 214, 0.95)';
    ctx.font = `600 12.5px ${SANS}`;
    ctx.fillText(v, x + w - 18, cy);
    ctx.textAlign = 'left';
    cy += 22;
  }
}

function drawRose(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(240, 228, 200, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 4);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 228, 200, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(5, 0);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.font = `600 11px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -22);
  ctx.restore();
  ctx.textAlign = 'left';
}
