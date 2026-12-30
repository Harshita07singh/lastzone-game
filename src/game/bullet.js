import { ARENA } from './player.js'

export function createBullet(x, y, angle) {
  const speed = 720
  return {
    x: x + Math.cos(angle) * 26,
    y: y + Math.sin(angle) * 26,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: 3, damage: 1, life: 1.2,
  }
}

// returns false when the bullet should be removed
export function updateBullet(b, dt, arena = ARENA) {
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.life -= dt
  return b.life > 0 && b.x > 0 && b.x < arena.width && b.y > 0 && b.y < arena.height
}
