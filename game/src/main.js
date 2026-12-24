// Emberlight Vale — boot, the frame loop, world updates and the painted screen.

import { VIEW_W, VIEW_H, PAL, TITLE, TUNE } from './config.js';
import { buildWorld, blocked, RING } from './world.js';
import { buildTerrain } from './terrain.js';
import { createInput } from './input.js';
import { createWalker, updateWalker, placeWalkerNearBuggy } from './player.js';
import { createBuggy, updateBuggy } from './vehicle.js';
import { createCamera, followCamera, viewRect } from './camera.js';
import { createQuest, updateQuest, tryInteract } from './quest.js';
import { drawHud, drawTitle } from './hud.js';
import { createMapView, updateMapView, drawMapView } from './mapview.js';
import { drawRoute, drawEntities } from './props.js';
import { createParticles, updateParticles, drawParticles, spawnDust, spawnSpark, spawnEmber } from './particles.js';
import { createAudio } from './audio.js';
import { applyShot } from './demo.js';

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = buildWorld();
const terrain = buildTerrain(world);

const state = {
  world,
  terrain,
  cam: createCamera(),
  player: createWalker(1698, 1548),
  buggy: createBuggy(world.buggyHome.x, world.buggyHome.y, world.buggyHome.angle),
  quest: createQuest(),
  particles: createParticles(world),
  mapView: createMapView(),
  input: createInput(canvas),
  audio: createAudio(),
  time: 0,
  elapsed: 0,
  distance: 0,
  mapOpen: false,
  mode: 'title',
  hintAge: 0,
  needsUnstick: false,
  flash: 0,
  shotDone: false,
  view: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
};

state.sparkBurst = (x, y) => spawnSpark(state.particles, x, y, 0);
state.beaconBurst = (x, y) => spawnEmber(state.particles, x, y);
state.cam.x = 1780;
state.cam.y = 1440;

function unlockAudio() {
  state.audio.unlock();
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && state.mode === 'title') begin();
  unlockAudio();
});
canvas.addEventListener('pointerdown', () => {
  if (state.mode === 'title') begin();
  unlockAudio();
});

function begin() {
  state.mode = 'play';
  state.hintAge = 0;
  state.cam.zoom = TUNE.zoomFoot;
  state.cam.x = state.player.x;
  state.cam.y = state.player.y;
}

function step(dt, inputOverride = null) {
  const input = inputOverride || state.input;
  state.time += dt;
  if (state.mode === 'title') {
    updateParticles(state.particles, dt);
    updateQuest(state, dt);
    bounceTitleCamera(dt);
    return;
  }

  if (state.mapOpen) {
    updateMapView(state, state.input, dt);
    updateQuest(state, dt);
    return;
  }

  state.hintAge += dt;
  state.elapsed += dt;

  const prevX = state.player.driving ? state.buggy.x : state.player.x;
  const prevY = state.player.driving ? state.buggy.y : state.player.y;

  if (state.player.driving) {
    updateBuggy(state.buggy, world, input, dt, true);
    state.audio.setEngine(state.buggy.speed, true);
    if (Math.abs(state.buggy.speed) > 90) {
      spawnDust(state.particles, state.buggy.x, state.buggy.y, state.buggy.angle, Math.abs(state.buggy.speed));
    }
    if (input.wasPressed('use')) tryInteract(state);
  } else {
    updateWalker(state.player, world, input, dt);
    state.audio.setEngine(0, false);
    if (state.needsUnstick) {
      placeWalkerNearBuggy(state.player, state.buggy, world);
      state.needsUnstick = false;
    }
    if (input.wasPressed('use')) tryInteract(state);
  }
  if (input.wasPressed('map')) {
    state.mapOpen = true;
    state.mapView.pin = null;
  }

  const nx = state.player.driving ? state.buggy.x : state.player.x;
  const ny = state.player.driving ? state.buggy.y : state.player.y;
  state.distance += Math.hypot(nx - prevX, ny - prevY);

  updateQuest(state, dt);
  updateParticles(state.particles, dt);
  followCamera(state.cam, {
    x: nx,
    y: ny,
    vx: state.player.driving ? state.buggy.vx : state.player.vx,
    vy: state.player.driving ? state.buggy.vy : state.player.vy,
    driving: state.player.driving,
  }, dt);
  state.flash = Math.max(0, state.flash - dt * 1.4);
}

let titleDir = 1;
function bounceTitleCamera(dt) {
  state.cam.x += Math.sin(state.time * 0.16) * 6 * dt * 60 * 0.02;
  state.cam.y += Math.cos(state.time * 0.12) * 4 * dt * 60 * 0.02;
  state.cam.zoom += ((TUNE.zoomFoot - 0.06) - state.cam.zoom) * 0.5 * dt;
  void titleDir;
}

function render() {
  const cam = state.cam;
  const view = viewRect(cam);
  state.view = view;

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const sx = Math.max(0, Math.min(world.w - view.w, view.x));
  const sy = Math.max(0, Math.min(world.h - view.h, view.y));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(terrain, sx, sy, view.w, view.h, 0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  if (state.mode === 'play' && !state.mapOpen && state.quest.objective && !state.quest.won) {
    drawRoute(ctx, world, state.quest.objective.route, state.time);
  }
  drawEntities(ctx, state);
  drawParticles(ctx, state.particles, view, state.time);

  if (state.flash > 0) {
    const g = ctx.createRadialGradient(
      state.player.driving ? state.buggy.x : state.player.x,
      state.player.driving ? state.buggy.y : state.player.y,
      40,
      state.player.driving ? state.buggy.x : state.player.x,
      state.player.driving ? state.buggy.y : state.player.y,
      700
    );
    g.addColorStop(0, `rgba(255, 214, 140, ${state.flash * 0.35})`);
    g.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(view.x, view.y, view.w, view.h);
  }
  ctx.restore();

  // Warm sunlight and a soft vignette bind the frame.
  const sun = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  sun.addColorStop(0, 'rgba(255, 214, 150, 0.12)');
  sun.addColorStop(0.45, 'rgba(255, 210, 160, 0.02)');
  sun.addColorStop(1, 'rgba(52, 40, 74, 0.10)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(20, 18, 12, 0)');
  vig.addColorStop(1, 'rgba(20, 18, 12, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (state.mode === 'title') {
    drawTitle(ctx, 0.94);
    ctx.fillStyle = 'rgba(255, 240, 210, 0.9)';
    ctx.font = '600 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(TITLE.toUpperCase() + '  ·  A  M A K E . F U N  E N T R Y', VIEW_W / 2, VIEW_H - 34);
    ctx.textAlign = 'left';
    return;
  }

  if (state.mapOpen) {
    drawMapView(ctx, state);
  } else {
    drawHud(ctx, state);
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  step(dt);
  state.input.endFrame();
  render();
  requestAnimationFrame(loop);
}

let lastTime = performance.now();

function runShot(name) {
  const cfg = applyShot(state, name);
  state.cam.zoom = cfg.freezeCam ? cfg.freezeCam.zoom : state.player.driving ? TUNE.zoomDrive : TUNE.zoomFoot;
  const cx = cfg.freezeCam ? cfg.freezeCam.x : state.player.driving ? state.buggy.x : state.player.x;
  const cy = cfg.freezeCam ? cfg.freezeCam.y : state.player.driving ? state.buggy.y : state.player.y;
  state.cam.x = cx;
  state.cam.y = cy;
  for (let i = 0; i < cfg.frames; i++) {
    const dt = 1 / 60;
    step(dt, cfg.fakeInput);
    if (cfg.freezeCam) {
      state.cam.x = cfg.freezeCam.x;
      state.cam.y = cfg.freezeCam.y;
      state.cam.zoom = cfg.freezeCam.zoom;
    }
  }
  render();
  state.shotDone = true;
  window.__shotReady = true;
  window.__shotName = name;
  document.title = 'SHOT READY — ' + name;
}

if (SHOT) {
  runShot(SHOT);
} else {
  requestAnimationFrame(loop);
}

window.__valley = { state, world, TITLE, blocked, RING };

void PAL;
void blocked;
