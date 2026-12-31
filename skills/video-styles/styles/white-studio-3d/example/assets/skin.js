// Turns a distance function into a smooth mesh (surface nets). Used for everything that has no hard edges.
import * as THREE from "three";

const GRADIENT_STEP = 0.004;

// distance(x, y, z) < 0 is inside. marks(x, y, z) returns numbers per point for the material (stripes, white parts).
export function skin(distance, min, max, step, marks) {
  const n = max.map((v, i) => Math.ceil((v - min[i]) / step) + 1);
  const [nx, ny, nz] = n, slice = nx * ny;
  const field = new Float32Array(slice * nz);
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) field[o] = distance(min[0] + i * step, min[1] + j * step, min[2] + k * step);

  const cell = new Int32Array(slice * nz).fill(-1);
  const position = [], normal = [], mark = [], index = [];
  const corner = [0, 1, nx, nx + 1, slice, slice + 1, slice + nx, slice + nx + 1];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = k * slice + j * nx + i;
    let inside = 0;
    for (let c = 0; c < 8; c++) if (field[o + corner[c]] < 0) inside++;
    if (inside === 0 || inside === 8) continue;
    let x = 0, y = 0, z = 0, crossings = 0;
    for (let a = 0; a < 8; a++) for (let axis = 1; axis < 8; axis <<= 1) {
      if (a & axis) continue;
      const fa = field[o + corner[a]], fb = field[o + corner[a | axis]];
      if (fa < 0 === fb < 0) continue;
      const t = fa / (fa - fb);
      x += (a & 1) + (axis === 1 ? t : 0); y += ((a >> 1) & 1) + (axis === 2 ? t : 0); z += ((a >> 2) & 1) + (axis === 4 ? t : 0);
      crossings++;
    }
    let px = min[0] + (i + x / crossings) * step, py = min[1] + (j + y / crossings) * step, pz = min[2] + (k + z / crossings) * step;
    let gx = 0, gy = 0, gz = 0;
    for (let pass = 0; pass < 3; pass++) { // slide onto the real surface, so facets disappear
      const h = GRADIENT_STEP;
      gx = distance(px + h, py, pz) - distance(px - h, py, pz); gy = distance(px, py + h, pz) - distance(px, py - h, pz); gz = distance(px, py, pz + h) - distance(px, py, pz - h);
      const length = Math.hypot(gx, gy, gz) || 1;
      gx /= length; gy /= length; gz /= length;
      if (pass === 2) break;
      const move = Math.max(-step, Math.min(step, (distance(px, py, pz) * 2 * h) / length)) * 0.9;
      px -= gx * move; py -= gy * move; pz -= gz * move;
    }
    cell[o] = position.length / 3;
    position.push(px, py, pz); normal.push(gx, gy, gz);
    if (marks) mark.push(...marks(px, py, pz));
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = k * slice + j * nx + i, here = field[o] < 0;
    if (here !== field[o + 1] < 0) quad(cell[o - nx - slice], cell[o - slice], cell[o], cell[o - nx], !here);
    if (here !== field[o + nx] < 0) quad(cell[o - 1 - slice], cell[o - 1], cell[o], cell[o - slice], !here);
    if (here !== field[o + slice] < 0) quad(cell[o - 1 - nx], cell[o - nx], cell[o], cell[o - 1], !here);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  if (marks) geometry.setAttribute("mark", new THREE.Float32BufferAttribute(mark, 3));
  geometry.setIndex(index);
  return geometry;
}

export function blend(a, b, k) {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
}
export const ball = (x, y, z, c, r) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
export const egg = (x, y, z, c, r) => {
  const dx = (x - c[0]) / r[0], dy = (y - c[1]) / r[1], dz = (z - c[2]) / r[2];
  const k0 = Math.hypot(dx, dy, dz), k1 = Math.hypot(dx / r[0], dy / r[1], dz / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
// Rod from a to b whose radius runs from ra to rb. Returns [distance, share of the way].
export function rod(x, y, z, a, b, ra, rb) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.max(0, Math.min(1, (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)));
  return [Math.hypot(px - ux * h, py - uy * h, pz - uz * h) - (ra + (rb - ra) * h), h];
}
