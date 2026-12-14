// Starting on the edge of a neighbour is legal. Follow the tangent until
// the segment to the destination is clear, even when approaching head-on.
export const neighbours = [
  [-5.8, 0.43, 0.64],
  [5.8, 0.58, 0.96],
];
export function steer(pos, target) {
  const x = target.x - pos.x,
    z = target.z - pos.z,
    len = Math.hypot(x, z);
  if (!len) return [0, 0];
  let u = x / len,
    v = z / len,
    first = Infinity,
    out = [u, v];
  for (const [cx, cz, r] of neighbours) {
    const a = cx - pos.x,
      b = cz - pos.z,
      dot = u * a + v * b,
      cross = u * b - v * a;
    if (
      dot <= 0 ||
      dot >= first ||
      dot > len ||
      Math.abs(cross) >= r + 0.025 ||
      Math.hypot(cx - target.x, cz - target.z) < r + 0.03
    )
      continue;
    const d = Math.hypot(a, b),
      s = Math.min(1, (r + 0.025) / d) * (cross < 0 ? 1 : -1),
      c = Math.sqrt(1 - s * s);
    first = dot;
    out = [(a * c - b * s) / d, (b * c + a * s) / d];
  }
  return out;
}
