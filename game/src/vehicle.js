// The valley's one motor: a rattling sand buggy that eats road for breakfast and sulks off it.

import { TUNE } from './config.js';
import { blocked, distToPath } from './world.js';
import { clamp } from './rng.js';

export function createBuggy(x, y, angle) {
  return { x, y, angle, speed: 0, vx: 0, vy: 0, steer: 0, driving: false };
}

export function updateBuggy(buggy, world, input, dt, active) {
  if (!active) {
    buggy.vx = 0;
    buggy.vy = 0;
    return;
  }
  const axis = input.axis();
  const throttle = -axis.y; // up = forward
  const steerInput = axis.x;

  let onRoad = false;
  for (const road of world.roads) {
    if (distToPath(buggy.x, buggy.y, road.pts) < road.width * 0.62) {
      onRoad = true;
      break;
    }
  }
  const grip = onRoad ? 1 : TUNE.buggyOffroad;

  const maxFwd = TUNE.buggyMax * (onRoad ? 1 : 0.74);
  if (throttle > 0) {
    buggy.speed += TUNE.buggyAccel * grip * throttle * dt;
  } else if (throttle < 0) {
    buggy.speed -= (buggy.speed > 0 ? TUNE.buggyBrake : TUNE.buggyAccel * 0.6) * dt * (buggy.speed > 0 ? 1 : 1);
  } else {
    const drag = (onRoad ? 1.05 : 2.1) * dt;
    buggy.speed *= Math.max(0, 1 - drag);
  }
  if (buggy.speed > maxFwd) buggy.speed += (maxFwd - buggy.speed) * Math.min(1, 3 * dt);
  if (buggy.speed < -TUNE.buggyReverse) buggy.speed = -TUNE.buggyReverse;
  if (Math.abs(buggy.speed) < 4) buggy.speed = 0;

  // Steering bites with speed; reversing flips the wheel.
  const speedFactor = clamp(Math.abs(buggy.speed) / 150, 0, 1);
  const dir = buggy.speed >= 0 ? 1 : -1;
  buggy.steer += (steerInput - buggy.steer) * Math.min(1, 8 * dt);
  buggy.angle += buggy.steer * TUNE.buggyTurn * speedFactor * dir * Math.min(1, Math.abs(buggy.speed) / 260 + 0.35) * dt;

  const vx = Math.cos(buggy.angle) * buggy.speed;
  const vy = Math.sin(buggy.angle) * buggy.speed;
  buggy.vx = vx;
  buggy.vy = vy;

  let nx = buggy.x + vx * dt;
  let ny = buggy.y + vy * dt;
  if (blocked(world, nx, buggy.y, 20)) {
    nx = buggy.x;
    buggy.speed *= 0.45;
  }
  if (blocked(world, nx, ny, 20)) {
    ny = buggy.y;
    buggy.speed *= 0.35;
  }
  buggy.x = nx;
  buggy.y = ny;
  buggy.driving = true;
}
