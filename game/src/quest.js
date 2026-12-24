// The task of the vale: gather three Sun Shards, wake the three beacons before the long dusk.

import { TUNE } from './config.js';
import { routeFor } from './world.js';

export function createQuest() {
  return {
    shards: 0,
    lit: 0,
    taken: new Set(),
    litIds: new Set(),
    seen: new Set(),
    toasts: [],
    prompt: null,
    won: false,
    wonAt: 0,
    objective: null,
    discoveredCount: 0,
  };
}

export function pushToast(quest, text, sub) {
  quest.toasts.push({ text, sub, t: 0 });
  if (quest.toasts.length > 4) quest.toasts.shift();
}

export function updateToasts(quest, dt) {
  for (const t of quest.toasts) t.t += dt;
  quest.toasts = quest.toasts.filter((t) => t.t < 4.2);
}

export function objectivesRemaining(quest, world) {
  return world.beacons.filter((b) => !quest.litIds.has(b.id)).length;
}

export function pickObjective(world, quest) {
  // While empty-handed, point at the nearest Sun Shard. With a shard in hand, point at the
  // nearest dark beacon. With the deed done, there is nothing left to chase.
  const px = quest.px ?? 1780;
  const py = quest.py ?? 1460;
  if (quest.lit >= 3) return null;
  if (quest.shards === 0) {
    let best = null;
    let bestD = Infinity;
    for (const s of world.shards) {
      if (quest.taken.has(s.id)) continue;
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < bestD) {
        bestD = d;
        best = { kind: 'shard', id: s.id, name: s.name, x: s.x, y: s.y, place: placeName(world, s.x, s.y) };
      }
    }
    if (best) {
      best.route = routeFor(world, best.id);
      return best;
    }
  }
  let best = null;
  let bestD = Infinity;
  for (const b of world.beacons) {
    if (quest.litIds.has(b.id)) continue;
    const d = Math.hypot(b.x - px, b.y - py);
    if (d < bestD) {
      bestD = d;
      best = { kind: 'beacon', id: b.id, name: b.name, x: b.x, y: b.y, place: b.name };
    }
  }
  if (best) best.route = routeFor(world, best.id);
  return best;
}

export function placeName(world, x, y) {
  let best = 'the vale';
  let bestD = Infinity;
  for (const p of world.places) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p.name;
    }
  }
  return best;
}

export function updateQuest(state, dt) {
  const { world, quest, player, buggy } = state;
  updateToasts(quest, dt);
  quest.px = player.driving ? buggy.x : player.x;
  quest.py = player.driving ? buggy.y : player.y;

  for (const p of world.places) {
    if (quest.seen.has(p.id)) {
      p.seen = true;
      continue;
    }
    if (Math.hypot(p.x - quest.px, p.y - quest.py) < TUNE.discoverRadius) {
      quest.seen.add(p.id);
      p.seen = true;
      quest.discoveredCount += 1;
      pushToast(quest, 'Discovered', p.name);
    }
  }

  quest.objective = pickObjective(world, quest);
  quest.prompt = findPrompt(state);
  if (!quest.won && quest.lit >= 3) {
    quest.won = true;
    quest.wonAt = state.time;
    pushToast(quest, 'The vale glows again', 'All three beacons are awake');
  }
}

function findPrompt(state) {
  const { world, quest, player, buggy } = state;
  const x = player.driving ? buggy.x : player.x;
  const y = player.driving ? buggy.y : player.y;
  const r = TUNE.interactRadius;

  if (player.driving) {
    return { kind: 'leave', text: 'E', label: 'Step out of the buggy' };
  }
  for (const s of world.shards) {
    if (quest.taken.has(s.id)) continue;
    if (Math.hypot(s.x - x, s.y - y) < r + 10) {
      return { kind: 'shard', id: s.id, text: 'E', label: 'Take the Sun Shard' };
    }
  }
  for (const b of world.beacons) {
    if (quest.litIds.has(b.id)) continue;
    if (Math.hypot(b.x - x, b.y - y) < r + 26) {
      if (quest.shards > 0) return { kind: 'beacon', id: b.id, text: 'E', label: 'Light the beacon' };
      return { kind: 'beacon-locked', id: b.id, text: '!', label: 'A Sun Shard would wake it' };
    }
  }
  if (Math.hypot(buggy.x - x, buggy.y - y) < r + 12) {
    return { kind: 'drive', text: 'E', label: 'Drive the buggy' };
  }
  return null;
}

export function tryInteract(state) {
  const prompt = state.quest.prompt;
  if (!prompt) return false;
  const { world, quest, player, buggy, audio } = state;
  if (prompt.kind === 'drive') {
    player.driving = true;
    buggy.angle = buggy.angle;
    audio?.blip('drive');
    pushToast(quest, 'Sand buggy', 'Roads are fast. Open ground is slower.');
    return true;
  }
  if (prompt.kind === 'leave') {
    player.driving = false;
    player.x = buggy.x;
    player.y = buggy.y;
    player.vx = 0;
    player.vy = 0;
    state.needsUnstick = true;
    audio?.blip('leave');
    return true;
  }
  if (prompt.kind === 'shard') {
    const shard = world.shards.find((s) => s.id === prompt.id);
    if (shard) {
      shard.taken = true;
      quest.taken.add(shard.id);
      quest.shards += 1;
      audio?.blip('pickup');
      pushToast(quest, 'Sun Shard gathered', `${quest.shards} of 3 in your pack`);
      if (state.sparkBurst) state.sparkBurst(shard.x, shard.y - 24);
    }
    return true;
  }
  if (prompt.kind === 'beacon') {
    const beacon = world.beacons.find((b) => b.id === prompt.id);
    if (beacon) {
      beacon.lit = 1;
      quest.litIds.add(beacon.id);
      quest.lit += 1;
      quest.shards -= 1;
      audio?.blip('beacon');
      pushToast(quest, `${beacon.name} wakes`, `${quest.lit} of 3 beacons burning`);
      if (state.beaconBurst) state.beaconBurst(beacon.x, beacon.y - 60);
      state.flash = 1;
    }
    return true;
  }
  return false;
}
