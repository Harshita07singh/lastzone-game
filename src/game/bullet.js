import { ARENA } from './player'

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
export function updateBullet(b, dt) {
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.life -= dt
  return b.life > 0 && b.x > 0 && b.x < ARENA.width && b.y > 0 && b.y < ARENA.height
}

export function drawBullet(ctx, b) {
  ctx.save()
  ctx.strokeStyle = '#cb7087'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(b.x, b.y)
  ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02)
  ctx.stroke()
  ctx.fillStyle = '#ffd6dc'
  ctx.fillRect(b.x - 2, b.y - 2, 4, 4)
  ctx.restore()
}
