// The vale itself: roads, water, hills, landmarks, and the scattered trees and rocks,
// all laid out from one seed so every run builds the same world.

import { WORLD_W, WORLD_H, PLACES, BEACONS, SHARDS, BUGGY_HOME } from './config.js';
import { makeRng, hash2 } from './rng.js';

export const RING = [
  [1780, 1460],
  [1300, 1180],
  [900, 1000],
  [760, 800],
  [900, 560],
  [1500, 440],
  [2300, 420],
  [3000, 500],
  [3310, 650],
  [3560, 1000],
  [3660, 1505],
  [3400, 1900],
  [2900, 2150],
  [2300, 2260],
  [1780, 2300],
  [1610, 2510],
  [1700, 2000],
  [1780, 1460],
];

const STONES_SPUR = [[1780, 1460], [1672, 1252], [1560, 1035]];
const FARM_SPUR = [[1780, 1460], [1548, 1600], [1400, 1690]];
const CAUSEWAY = [[2900, 2150], [2870, 2210], [2916, 2280], [2950, 2330]];
const MILL_TRAIL = [[760, 800], [722, 716], [720, 660]];
const RIVER = [[60, -40], [170, 420], [300, 900], [470, 1420], [700, 1900], [1180, 2380], [1420, 3160]];
const LAKE = { x: 2940, y: 2420, rx: 520, ry: 350 };

export function buildWorld() {
  const rng = makeRng(20261224);
  const world = {
    w: WORLD_W,
    h: WORLD_H,
    ring: RING,
    roads: [
      { pts: RING, width: 34, kind: 'road' },
      { pts: STONES_SPUR, width: 26, kind: 'road' },
      { pts: FARM_SPUR, width: 24, kind: 'road' },
      { pts: CAUSEWAY, width: 30, kind: 'causeway' },
      { pts: MILL_TRAIL, width: 18, kind: 'trail' },
    ],
    river: RIVER,
    lake: LAKE,
    causeway: CAUSEWAY,
    fields: [
      { x: 1260, y: 1360, w: 200, h: 130, rot: -0.52, crop: 'wheat' },
      { x: 1470, y: 1520, w: 170, h: 110, rot: -0.42, crop: 'cabbage' },
      { x: 870, y: 900, w: 170, h: 120, rot: 0.4, crop: 'wheat' },
      { x: 1930, y: 1330, w: 150, h: 100, rot: 0.2, crop: 'flax' },
    ],
    hills: [
      { x: 3310, y: 650, r: 420, h: 1.0, name: 'crag' },
      { x: 740, y: 760, r: 260, h: 0.55, name: 'mill' },
      { x: 3660, y: 1505, r: 280, h: 0.6, name: 'mast' },
      { x: 1610, y: 2510, r: 230, h: 0.45, name: 'spire' },
      { x: 1560, y: 1035, r: 190, h: 0.35, name: 'stones' },
      { x: 2950, y: 2330, r: 180, h: 0.3, name: 'bell' },
    ],
    places: PLACES.map((p) => ({ ...p, seen: false })),
    beacons: BEACONS.map((b) => ({ ...b, lit: 0 })),
    shards: SHARDS.map((s) => ({ ...s, taken: false })),
    buggyHome: BUGGY_HOME,
    buildings: [
      { x: 1836, y: 1408, w: 78, h: 56, rot: -0.18, roof: '#8a4b32', wall: '#d9c39a' },
      { x: 1728, y: 1392, w: 64, h: 48, rot: 0.12, roof: '#5f6f7a', wall: '#e2d2ae' },
      { x: 1880, y: 1512, w: 70, h: 50, rot: 0.22, roof: '#91432e', wall: '#d4bd93' },
      { x: 1700, y: 1534, w: 58, h: 46, rot: -0.3, roof: '#7c5a3a', wall: '#e6d6b4' },
      { x: 1372, y: 1748, w: 94, h: 62, rot: -0.42, roof: '#a1492e', wall: '#e8d7b2' },
      { x: 786, y: 828, w: 62, h: 54, rot: 0.35, roof: '#6d5334', wall: '#dcc79d' },
      { x: 3010, y: 2432, w: 34, h: 30, rot: 0.5, roof: '#4c5a5f', wall: '#b9ad97' },
    ],
    trees: [],
    rocks: [],
    reeds: [],
    flowers: [],
    stones: [],
  };

  const onRoad = (x, y) => {
    for (const road of world.roads) {
      if (distToPath(x, y, road.pts) < road.width * 0.9 + 6) return true;
    }
    return false;
  };
  const nearPlace = (x, y, pad) => {
    for (const p of world.places) {
      if (Math.hypot(x - p.x, y - p.y) < p.r + pad) return true;
    }
    return false;
  };
  const reserved = (x, y, pad) => {
    if (onRoad(x, y) || nearPlace(x, y, pad)) return true;
    if (isWaterRaw(world, x, y, 26)) return true;
    if (Math.hypot(x - BUGGY_HOME.x, y - BUGGY_HOME.y) < 90) return true;
    for (const b of world.buildings) {
      if (Math.hypot(x - b.x, y - b.y) < 80) return true;
    }
    return false;
  };

  // Forest groves: pines on the north slopes, oaks in the meadows, birches by the water.
  const groves = [
    { x: 520, y: 420, r: 330, kind: 'pine', n: 42 },
    { x: 2080, y: 620, r: 360, kind: 'pine', n: 44 },
    { x: 2680, y: 560, r: 280, kind: 'pine', n: 30 },
    { x: 1150, y: 1280, r: 260, kind: 'oak', n: 26 },
    { x: 2380, y: 1500, r: 340, kind: 'oak', n: 38 },
    { x: 3050, y: 1180, r: 250, kind: 'oak', n: 22 },
    { x: 1180, y: 1950, r: 300, kind: 'oak', n: 26 },
    { x: 2520, y: 1980, r: 260, kind: 'oak', n: 22 },
    { x: 760, y: 1560, r: 280, kind: 'birch', n: 20 },
    { x: 3480, y: 2250, r: 300, kind: 'pine', n: 28 },
    { x: 1980, y: 1050, r: 200, kind: 'oak', n: 14 },
    { x: 400, y: 1880, r: 250, kind: 'birch', n: 16 },
  ];
  for (const g of groves) {
    for (let i = 0; i < g.n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const rr = Math.sqrt(rng.next()) * g.r;
      const x = g.x + Math.cos(a) * rr;
      const y = g.y + Math.sin(a) * rr * 0.82;
      if (x < 30 || y < 30 || x > WORLD_W - 30 || y > WORLD_H - 30) continue;
      if (reserved(x, y, 24)) continue;
      world.trees.push({
        x,
        y,
        kind: g.kind,
        size: rng.range(0.8, 1.35),
        hue: rng.range(0, 1),
        solid: rng.chance(0.45),
        sway: rng.range(0, Math.PI * 2),
      });
    }
  }

  // Lone trees along roads and water give the road edges rhythm.
  for (let i = 0; i < 260; i++) {
    const x = rng.range(60, WORLD_W - 60);
    const y = rng.range(60, WORLD_H - 60);
    if (reserved(x, y, 30)) continue;
    if (hash2(x | 0, y | 0, 7) < 0.55) continue;
    world.trees.push({
      x,
      y,
      kind: rng.pick(['oak', 'birch', 'pine']),
      size: rng.range(0.7, 1.15),
      hue: rng.next(),
      solid: rng.chance(0.3),
      sway: rng.range(0, Math.PI * 2),
    });
  }

  // Crag boulders on the north heights and around landmarks.
  const rockZones = [
    { x: 3310, y: 650, r: 330, n: 46, big: 1 },
    { x: 2900, y: 480, r: 260, n: 26, big: 0.8 },
    { x: 3560, y: 1000, r: 220, n: 20, big: 0.7 },
    { x: 740, y: 760, r: 190, n: 16, big: 0.55 },
    { x: 1560, y: 1035, r: 230, n: 18, big: 0.5 },
  ];
  for (const z of rockZones) {
    for (let i = 0; i < z.n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const rr = z.r * (0.25 + 0.75 * rng.next());
      const x = z.x + Math.cos(a) * rr;
      const y = z.y + Math.sin(a) * rr * 0.8;
      if (reserved(x, y, 18)) continue;
      world.rocks.push({ x, y, size: rng.range(9, 26) * z.big, tone: rng.range(0, 1), solid: true });
    }
  }

  // Marsh reeds around the lake and the Sallow Run.
  for (let i = 0; i < 420; i++) {
    const x = rng.range(40, WORLD_W - 40);
    const y = rng.range(40, WORLD_H - 40);
    const nearLake = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
    const nearRiver = distToPath(x, y, RIVER) < 130;
    if (!(nearLake > 0.86 && nearLake < 1.18) && !nearRiver) continue;
    if (onRoad(x, y) || nearPlace(x, y, 10)) continue;
    if (isWaterRaw(world, x, y, 0)) continue;
    world.reeds.push({ x, y, h: rng.range(10, 22), sway: rng.range(0, 6.28) });
  }

  // Small flower drifts in the open meadows.
  for (let i = 0; i < 360; i++) {
    const x = rng.range(60, WORLD_W - 60);
    const y = rng.range(400, WORLD_H - 60);
    if (reserved(x, y, 14)) continue;
    world.flowers.push({ x, y, c: rng.int(0, 2), s: rng.range(1.4, 2.6) });
  }

  // The Nine Listeners: a ring of standing stones at the old shrine.
  const sc = PLACES.find((p) => p.id === 'stones');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.18;
    world.stones.push({
      x: sc.x + Math.cos(a) * 74,
      y: sc.y + Math.sin(a) * 62,
      h: 30 + ((i * 7) % 4) * 6,
      w: 14 + ((i * 5) % 3) * 3,
      lean: ((i % 3) - 1) * 0.08,
      carved: i % 3 === 0,
    });
  }

  world.solids = buildSolids(world);
  world.routes = buildRoutes(world);
  return world;
}

function buildSolids(world) {
  const out = [];
  for (const b of world.buildings) out.push({ x: b.x, y: b.y, r: Math.max(b.w, b.h) * 0.52 });
  for (const s of world.stones) out.push({ x: s.x, y: s.y, r: 12 });
  for (const t of world.trees) if (t.solid) out.push({ x: t.x, y: t.y, r: 9 * t.size });
  for (const r of world.rocks) if (r.size > 16) out.push({ x: r.x, y: r.y, r: r.size * 0.6 });
  out.push({ x: 786, y: 828, r: 46 }); // mill tower
  out.push({ x: 3660, y: 1505, r: 26 }); // mast base
  out.push({ x: 2950, y: 2330, r: 34 }); // bell tower
  return out;
}

// Guidance routes: the road from Cinderpost to each landmark, node by node.
function buildRoutes(world) {
  const ring = RING;
  const slice = (n) => ring.slice(0, n + 1);
  return {
    stones: STONES_SPUR,
    mill: slice(3),
    crag: slice(8),
    mast: slice(10),
    bell: CAUSEWAY,
    bellApproach: ring.slice(0, 13),
    spire: slice(15),
    town: [[1780, 1460]],
    buggy: FARM_SPUR,
  };
}

export function distToPath(x, y, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const ay = pts[i][1];
    const bx = pts[i + 1][0];
    const by = pts[i + 1][1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((x - ax) * dx + (y - ay) * dy) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t;
    const py = ay + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best) best = d;
  }
  return best;
}

export function lakePointIn(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

function isWaterRaw(world, x, y, pad) {
  if (lakePointIn(x, y)) return true;
  if (distToPath(x, y, RIVER) < 64 + pad) return true;
  return false;
}

export function isWater(world, x, y) {
  if (distToPath(x, y, CAUSEWAY) < 26) return false;
  return isWaterRaw(world, x, y, 0);
}

export function blocked(world, x, y, rad) {
  if (x < 24 + rad || y < 24 + rad || x > WORLD_W - 24 - rad || y > WORLD_H - 24 - rad) return true;
  if (isWater(world, x, y)) return true;
  for (const s of world.solids) {
    const dx = x - s.x;
    const dy = y - s.y;
    const rr = s.r + rad;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}

export function routeFor(world, targetId) {
  const r = world.routes;
  if (targetId === 'stones' || targetId.startsWith('shard-stones')) return r.stones;
  if (targetId.startsWith('shard-mast')) return r.mast;
  if (targetId.startsWith('shard-bell')) return r.bellApproach.concat(CAUSEWAY);
  if (targetId.includes('mill')) return r.mill;
  if (targetId.includes('crag')) return r.crag;
  if (targetId.includes('spire')) return r.spire;
  if (targetId.includes('mast')) return r.mast;
  return r.town;
}
