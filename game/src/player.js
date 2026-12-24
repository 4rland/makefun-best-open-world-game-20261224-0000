// Walking: eight-way steering, a sprint that spends breath, and a world that pushes back.

import { TUNE } from './config.js';
import { blocked } from './world.js';

export function createWalker(x, y) {
  return { x, y, vx: 0, vy: 0, facing: -0.4, moving: false, stamina: TUNE.staminaMax, driving: false, step: 0 };
}

export function updateWalker(player, world, input, dt) {
  const axis = input.axis();
  const wantSprint = input.isDown('sprint') && player.stamina > 1 && (axis.x !== 0 || axis.y !== 0);
  const speed = wantSprint ? TUNE.footSprint : TUNE.footSpeed;
  player.stamina = wantSprint
    ? Math.max(0, player.stamina - TUNE.staminaDrain * dt)
    : Math.min(TUNE.staminaMax, player.stamina + TUNE.staminaRegen * dt);

  const targetVx = axis.x * speed;
  const targetVy = axis.y * speed;
  const k = 1 - Math.exp(-14 * dt);
  player.vx += (targetVx - player.vx) * k;
  player.vy += (targetVy - player.vy) * k;

  let nx = player.x + player.vx * dt;
  let ny = player.y + player.vy * dt;
  // Slide along obstacles instead of sticking to them.
  if (blocked(world, nx, player.y, 11)) {
    nx = player.x;
    player.vx *= 0.2;
  }
  if (blocked(world, nx, ny, 11)) {
    ny = player.y;
    player.vy *= 0.2;
  }
  player.x = nx;
  player.y = ny;
  player.moving = Math.hypot(player.vx, player.vy) > 26;
  if (player.moving) {
    player.facing = Math.atan2(player.vy, player.vx);
    player.step += dt;
  }
}

export function placeWalkerNearBuggy(player, buggy, world) {
  const tries = [
    [buggy.x + 54, buggy.y + 6],
    [buggy.x - 54, buggy.y + 6],
    [buggy.x, buggy.y + 54],
    [buggy.x, buggy.y - 54],
  ];
  for (const [x, y] of tries) {
    if (!blocked(world, x, y, 11)) {
      player.x = x;
      player.y = y;
      player.vx = 0;
      player.vy = 0;
      return;
    }
  }
  player.x = buggy.x;
  player.y = buggy.y;
}
