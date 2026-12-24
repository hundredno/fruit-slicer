// Pure re-implementation of the slice side test used by gfx/slice.js, so the
// split rule can be checked without a canvas.
export function splitSpriteGeometry(w, h, cx, cy, angle, offset) {
  const nx = -Math.sin(angle), ny = Math.cos(angle);
  let a = 0, b = 0, total = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > 36) continue; // a round "fruit"
      total++;
      const s = (x + 0.5 - cx) * nx + (y + 0.5 - cy) * ny - offset;
      if (s < 0) a++;
      else b++;
    }
  }
  return { a, b, total };
}
