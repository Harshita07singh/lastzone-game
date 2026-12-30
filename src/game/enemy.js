import { ARENA } from "./player.js";

// damage is per second of contact
const TYPES = {
  grunt: { speed: 70, hp: 2, r: 14, damage: 15, score: 10, color: "#cb7087" },
  runner: { speed: 135, hp: 1, r: 10, damage: 10, score: 15, color: "#edbeca" },
  tank: { speed: 45, hp: 6, r: 22, damage: 28, score: 40, color: "#8e4a5d" },
};
function pickType(time, rng) {
  const roll = rng();
  if (time > 40 && roll < 0.15) return "tank";
  if (time > 15 && roll < 0.4) return "runner";
  return "grunt";
}

// Spawn around the player, but inside the arena and not too close.
export function spawnEnemy(player, time, rng, arena = ARENA) {
  const kind = pickType(time, rng);
  const type = TYPES[kind];
  let x = 0,
    y = 0;
  for (let i = 0; i < 12; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 320 + rng() * 160;
    x = Math.min(
      arena.width - 20,
      Math.max(20, player.x + Math.cos(angle) * dist),
    );
    y = Math.min(
      arena.height - 20,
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
