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

export function updatePlayer(p, moveX, moveY, dt, arena = ARENA) {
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

  p.vx += ix * ACCEL * dt;
  p.vy += iy * ACCEL * dt;
  const damp = Math.exp(-FRICTION * dt); // smooth slowdown
  p.vx *= damp;
  p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > MAX_SPEED) {
    p.vx = (p.vx / speed) * MAX_SPEED;
    p.vy = (p.vy / speed) * MAX_SPEED;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  // keep inside the arena
  if (p.x < p.r) {
    p.x = p.r;
    p.vx = 0;
  }
  if (p.x > arena.width - p.r) {
    p.x = arena.width - p.r;
    p.vx = 0;
  }
  if (p.y < p.r) {
    p.y = p.r;
    p.vy = 0;
  }
  if (p.y > arena.height - p.r) {
    p.y = arena.height - p.r;
    p.vy = 0;
  }
  p.hurt = Math.max(0, p.hurt - dt);
}
