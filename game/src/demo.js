// Demo setups for the four record shots. Each one poses the valley deterministically, then the
// main loop runs a fixed number of frames so dust, fireflies and the camera settle.

import { TUNE } from './config.js';
import { pushToast } from './quest.js';

export const SHOT_NAMES = ['valley', 'map', 'drive', 'beacon'];

function walkInput(facing, sprint = false) {
  return {
    pointer: { x: 0, y: 0, down: false, dragged: false, dragX: 0, dragY: 0 },
    axis: () => ({ x: Math.cos(facing), y: Math.sin(facing) }),
    isDown: (a) => (sprint ? a === 'sprint' : false),
    wasPressed: () => false,
    takeClick: () => null,
    endFrame: () => {},
  };
}

export function driveInput() {
  return {
    pointer: { x: 0, y: 0, down: false, dragged: false, dragX: 0, dragY: 0 },
    axis: () => ({ x: 0, y: -1 }),
    isDown: (a) => a === 'sprint',
    wasPressed: () => false,
    takeClick: () => null,
    endFrame: () => {},
  };
}

export function applyShot(state, name) {
  const { world, quest, player, buggy } = state;
  state.mode = 'play';
  state.hintAge = 999;
  state.mapOpen = false;
  const cfg = { frames: 50, fakeInput: null, freezeCam: null };

  if (name === 'valley') {
    player.x = 1636;
    player.y = 1150;
    player.facing = -2.02;
    player.moving = true;
    player.stamina = 72;
    buggy.x = 1400;
    buggy.y = 1690;
    cfg.frames = 26;
    cfg.fakeInput = walkInput(-2.02);
    state.cam.zoom = TUNE.zoomFoot;
  } else if (name === 'map') {
    player.x = 1560;
    player.y = 1128;
    player.facing = -1.2;
    quest.taken.add('shard-stones');
    quest.shards = 1;
    quest.litIds.add('beacon-mill');
    world.beacons.find((b) => b.id === 'beacon-mill').lit = 1;
    quest.lit = 1;
    for (const p of world.places) {
      p.seen = true;
      quest.seen.add(p.id);
    }
    quest.discoveredCount = world.places.length;
    state.distance = 9480;
    state.elapsed = 611;
    state.mapOpen = true;
    state.mapView.zoom = 1;
    state.mapView.ox = 6;
    state.mapView.oy = -10;
    state.mapView.pin = { x: 3310, y: 650 };
    cfg.frames = 24;
  } else if (name === 'drive') {
    const b = world.buggyHome;
    buggy.x = 2300;
    buggy.y = 2262;
    buggy.angle = 2.76;
    buggy.speed = 90;
    player.driving = true;
    player.x = buggy.x;
    player.y = buggy.y;
    quest.taken.add('shard-stones');
    quest.taken.add('shard-mast');
    quest.shards = 1;
    quest.litIds.add('beacon-mill');
    world.beacons.find((x) => x.id === 'beacon-mill').lit = 1;
    quest.lit = 1;
    world.places.find((p) => p.id === 'spire').seen = true;
    quest.seen.add('spire');
    quest.discoveredCount = 2;
    state.distance = 4120;
    state.elapsed = 268;
    cfg.frames = 58;
    cfg.fakeInput = driveInput();
    state.cam.zoom = TUNE.zoomDrive;
    void b;
  } else if (name === 'beacon') {
    for (const b of world.beacons) b.lit = 1;
    for (const b of world.beacons) quest.litIds.add(b.id);
    quest.lit = 3;
    quest.shards = 0;
    quest.won = true;
    quest.wonAt = -1.4;
    for (const p of world.places) {
      p.seen = true;
      quest.seen.add(p.id);
    }
    quest.discoveredCount = world.places.length;
    player.x = 3244;
    player.y = 762;
    player.facing = -1.02;
    player.driving = false;
    state.distance = 8640;
    state.elapsed = 743;
    state.flash = 0.55;
    cfg.frames = 66;
    cfg.freezeCam = { x: 3310, y: 584, zoom: 1.0 };
    pushToast(quest, 'Crag Beacon wakes', '3 of 3 beacons burning');
  }
  return cfg;
}
