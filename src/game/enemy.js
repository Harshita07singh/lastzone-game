import { ARENA } from "./player";

// damage is per second of contact
const TYPES = {
  grunt: { speed: 70, hp: 2, r: 14, damage: 15, score: 10, color: "#cb7087" },
  runner: { speed: 135, hp: 1, r: 10, damage: 10, score: 15, color: "#edbeca" },
  tank: { speed: 45, hp: 6, r: 22, damage: 28, score: 40, color: "#8e4a5d" },
};
const enemyImg = new Image();
enemyImg.src = "/enemy.png";

function pickType(time) {
  const roll = Math.random();
  if (time > 40 && roll < 0.15) return "tank";
  if (time > 15 && roll < 0.4) return "runner";
  return "grunt";
}

// Spawn around the player, but inside the arena and not too close.
export function spawnEnemy(player, time) {
  const kind = pickType(time);
  const type = TYPES[kind];
  let x = 0,
    y = 0;
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 320 + Math.random() * 160;
    x = Math.min(
      ARENA.width - 20,
      Math.max(20, player.x + Math.cos(angle) * dist),
    );
    y = Math.min(
      ARENA.height - 20,
      Math.max(20, player.y + Math.sin(angle) * dist),
    );
    if (Math.hypot(x - player.x, y - player.y) > 280) break;
  }
  return { ...type, type: kind, x, y, maxHp: type.hp, flash: 0, angle: 0 };
}

export function updateEnemy(e, player, dt, time) {
  const scale = 1 + Math.min(time * 0.004, 0.8); // enemies get faster over time
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.angle = Math.atan2(dy, dx);
  e.x += (dx / d) * e.speed * scale * dt;
  e.y += (dy / d) * e.speed * scale * dt;
  e.flash = Math.max(0, e.flash - dt);
}

export function drawEnemy(ctx, e) {
  const scale = e.type === "tank" ? 1.4 : e.type === "runner" ? .78 : 1;
  const size = e.r * 2.7 * scale;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = "rgba(29, 39, 27, 0.45)";
  ctx.fillRect(-size * .34, size * .2, size * .76, size * .22);
  if (enemyImg.complete && enemyImg.naturalWidth > 0) {
    ctx.filter = e.flash > 0 ? "brightness(1.7) saturate(.8)" : "brightness(.78) saturate(.65)";
    ctx.drawImage(enemyImg, -size / 2, -size / 2, size, size);
    ctx.filter = "none";
  } else {
    ctx.fillStyle = "#455230";
    ctx.fillRect(-11 * scale, -8 * scale, 22 * scale, 20 * scale);
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(-5 * scale, -13 * scale, 11 * scale, 8 * scale);
  }
  ctx.fillStyle = "#cb7087";
  ctx.fillRect(-3 * scale, -e.r * 1.2, 6 * scale, 6 * scale);
  ctx.restore();
  if (e.hp < e.maxHp) {
    ctx.fillStyle = "#1d271b";
    ctx.fillRect(e.x - e.r, e.y - e.r - 9, e.r * 2, 4);
    ctx.fillStyle = "#cb7087";
    ctx.fillRect(e.x - e.r, e.y - e.r - 9, e.r * 2 * (e.hp / e.maxHp), 4);
  }
}
