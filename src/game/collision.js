// Two circles overlap when the distance between centres is less than the sum of radii.
export function circlesOverlap(a, b) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const r = a.r + b.r
  return dx * dx + dy * dy < r * r
}
