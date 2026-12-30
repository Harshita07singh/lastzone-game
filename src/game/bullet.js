import { ARENA } from './player.js'

export function createBullet(x, y, angle, weapon) {
  return {
    x: x + Math.cos(angle) * weapon.muzzleOffset,
    y: y + Math.sin(angle) * weapon.muzzleOffset,
    vx: Math.cos(angle) * weapon.bulletSpeed,
    vy: Math.sin(angle) * weapon.bulletSpeed,
    r: weapon.bulletRadius,
    damage: weapon.damage,
    life: weapon.bulletLife,
    color: weapon.color,
    piercing: weapon.piercing,
    hitsRemaining: weapon.piercing,
    hitEnemies: [],
  }
}

// returns false when the bullet should be removed
export function updateBullet(b, dt, arena = ARENA) {
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.life -= dt
  return b.life > 0 && b.x > 0 && b.x < arena.width && b.y > 0 && b.y < arena.height
}
