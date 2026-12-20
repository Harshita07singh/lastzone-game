export const ARENA = { width: 960, height: 640 };
const ACCEL = 2400;
const FRICTION = 8;
const MAX_SPEED = 230;
const playerImg = new Image();
playerImg.src = "/player.png";

export function createPlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height / 2,
    vx: 0,
    vy: 0,
    r: 14,
    hp: 100,
    maxHp: 100,
    hurt: 0,
  };
}

export function updatePlayer(p, keys, dt, touchMove = { x: 0, y: 0 }) {
  let ix = 0,
    iy = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;
  ix += touchMove.x;
  iy += touchMove.y;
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
  if (p.x > ARENA.width - p.r) {
    p.x = ARENA.width - p.r;
    p.vx = 0;
  }
  if (p.y < p.r) {
    p.y = p.r;
    p.vy = 0;
  }
  if (p.y > ARENA.height - p.r) {
    p.y = ARENA.height - p.r;
    p.vy = 0;
  }
  p.hurt = Math.max(0, p.hurt - dt);
}

export function drawPlayer(ctx, p, angle, muzzle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(29, 39, 27, 0.42)";
  ctx.fillRect(-17, -10, 37, 26);
  ctx.rotate(angle + Math.PI / 4);
  if (playerImg.complete && playerImg.naturalWidth > 0) {
    const size = 48;
    ctx.filter = p.hurt > 0 ? "brightness(1.35) saturate(.7)" : "saturate(.72) sepia(.18)";
    ctx.drawImage(playerImg, -size / 2, -size / 2, size, size);
    ctx.filter = "none";
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(-8, 5, 7, 5);
  } else {
    ctx.fillStyle = p.hurt > 0 ? "#ffd6dc" : "#cb7087";
    ctx.fillRect(-9, -5, 20, 16);
    ctx.fillStyle = "#edbeca";
    ctx.fillRect(-5, -12, 11, 9);
    ctx.fillStyle = "#28331f";
    ctx.fillRect(5, -2, 17, 4);
  }
  if (muzzle > 0) {
    ctx.fillStyle = "#ffd6dc";
    ctx.fillRect(22, -3, 6, 6);
  }
  ctx.restore();
}
