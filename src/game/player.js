import { moveCircleWithObstacles } from "./collision.js";

export const ARENA = { width: 960, height: 640 };
const ACCEL = 2400;
const FRICTION = 8;
const MAX_SPEED = 230;

export function createPlayer(arena = ARENA) {
  return {
    x: arena.width / 2,
    y: arena.height / 2,
    vx: 0,
    vy: 0,
    r: 14,
    hp: 100,
    maxHp: 100,
    hurt: 0,
  };
}

export function updatePlayer(
  p,
  moveX,
  moveY,
  dt,
  arena = ARENA,
  speedMultiplier = 1,
  obstacles = [],
) {
  let ix = moveX;
  let iy = moveY;
  if (ix && iy) {
    ix *= Math.SQRT1_2;
    iy *= Math.SQRT1_2;
  }
  const inputLength = Math.hypot(ix, iy);
  if (inputLength > 1) {
    ix /= inputLength;
    iy /= inputLength;
  }

  p.vx += ix * ACCEL * speedMultiplier * dt;
  p.vy += iy * ACCEL * speedMultiplier * dt;
  const damp = Math.exp(-FRICTION * dt); // smooth slowdown
  p.vx *= damp;
  p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  const maxSpeed = MAX_SPEED * speedMultiplier;
  if (speed > maxSpeed) {
    p.vx = (p.vx / speed) * maxSpeed;
    p.vy = (p.vy / speed) * maxSpeed;
  }

  const previousX = p.x;
  const previousY = p.y;
  moveCircleWithObstacles(p, p.vx * dt, p.vy * dt, obstacles, arena);
  if (p.x !== previousX + p.vx * dt) p.vx = 0;
  if (p.y !== previousY + p.vy * dt) p.vy = 0;
  p.hurt = Math.max(0, p.hurt - dt);
}
