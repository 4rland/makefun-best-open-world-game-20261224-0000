// A camera that trails the walker or the buggy, leans into speed, and frames the land ahead.

import { VIEW_W, VIEW_H, TUNE } from './config.js';
import { clamp, lerp } from './rng.js';

export function createCamera() {
  return { x: 1780, y: 1460, zoom: TUNE.zoomFoot, shake: 0 };
}

export function followCamera(cam, target, dt) {
  const leadX = target.vx * 0.45;
  const leadY = target.vy * 0.45;
  const goalX = clamp(target.x + leadX, VIEW_W / (2 * cam.zoom), 4096 - VIEW_W / (2 * cam.zoom));
  const goalY = clamp(target.y + leadY, VIEW_H / (2 * cam.zoom), 3072 - VIEW_H / (2 * cam.zoom));
  const k = 1 - Math.exp(-TUNE.camLerp * dt);
  cam.x = lerp(cam.x, goalX, k);
  cam.y = lerp(cam.y, goalY, k);
  const zoomGoal = target.driving ? TUNE.zoomDrive : TUNE.zoomFoot;
  cam.zoom = lerp(cam.zoom, zoomGoal, 1 - Math.exp(-2.4 * dt));
  cam.shake = Math.max(0, cam.shake - dt * 2.5);
  return cam;
}

export function snapCamera(cam, target, zoom) {
  cam.x = clamp(target.x, VIEW_W / (2 * zoom), 4096 - VIEW_W / (2 * zoom));
  cam.y = clamp(target.y, VIEW_H / (2 * zoom), 3072 - VIEW_H / (2 * zoom));
  cam.zoom = zoom;
}

export function viewRect(cam) {
  const w = VIEW_W / cam.zoom;
  const h = VIEW_H / cam.zoom;
  return { x: cam.x - w / 2, y: cam.y - h / 2, w, h };
}

export function toScreen(cam, wx, wy) {
  return {
    x: (wx - cam.x) * cam.zoom + VIEW_W / 2,
    y: (wy - cam.y) * cam.zoom + VIEW_H / 2,
  };
}

export function toWorld(cam, sx, sy) {
  return {
    x: (sx - VIEW_W / 2) / cam.zoom + cam.x,
    y: (sy - VIEW_H / 2) / cam.zoom + cam.y,
  };
}
