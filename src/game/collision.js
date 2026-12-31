// Two circles overlap when the distance between centres is less than the sum of radii.
export function circlesOverlap(a, b) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const r = a.r + b.r
  return dx * dx + dy * dy < r * r
}

export function circleRectOverlap(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy < circle.r * circle.r;
}

export function resolveCircleRect(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  let dx = circle.x - closestX;
  let dy = circle.y - closestY;
  let distance = Math.hypot(dx, dy);
  if (distance >= circle.r) return false;

  if (distance === 0) {
    const distances = [
      [Math.abs(circle.x - rect.x), -1, 0],
      [Math.abs(rect.x + rect.width - circle.x), 1, 0],
      [Math.abs(circle.y - rect.y), 0, -1],
      [Math.abs(rect.y + rect.height - circle.y), 0, 1],
    ].sort((a, b) => a[0] - b[0]);
    dx = distances[0][1];
    dy = distances[0][2];
    distance = 1;
    circle.x += dx * (circle.r + distances[0][0]);
    circle.y += dy * (circle.r + distances[0][0]);
    return true;
  }

  const push = circle.r - distance;
  circle.x += (dx / distance) * push;
  circle.y += (dy / distance) * push;
  return true;
}

export function moveCircleWithObstacles(circle, dx, dy, obstacles, arena) {
  circle.x += dx;
  for (const obstacle of obstacles) resolveCircleRect(circle, obstacle);
  circle.y += dy;
  for (const obstacle of obstacles) resolveCircleRect(circle, obstacle);
  circle.x = Math.min(arena.width - circle.r, Math.max(circle.r, circle.x));
  circle.y = Math.min(arena.height - circle.r, Math.max(circle.r, circle.y));
}

export function segmentIntersectsRect(x1, y1, x2, y2, rect, padding = 0) {
  const left = rect.x - padding;
  const right = rect.x + rect.width + padding;
  const top = rect.y - padding;
  const bottom = rect.y + rect.height + padding;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let min = 0;
  let max = 1;
  for (const [origin, delta, lower, upper] of [
    [x1, dx, left, right],
    [y1, dy, top, bottom],
  ]) {
    if (delta === 0) {
      if (origin < lower || origin > upper) return false;
      continue;
    }
    let first = (lower - origin) / delta;
    let second = (upper - origin) / delta;
    if (first > second) [first, second] = [second, first];
    min = Math.max(min, first);
    max = Math.min(max, second);
    if (min > max) return false;
  }
  return true;
}
