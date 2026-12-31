// Marker engine: seeded jitter, splines, ribbon strokes, hatching. All output depends only on ids and the boil step.
const INK = { black: "#1f2228", orange: "#f5821f", blue: "#1f7fd6" };

function hash(...keys) {
  let h = 2166136261;
  for (const key of keys) {
    const text = String(key);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h = Math.imul(h ^ 124, 16777619);
  }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, k) => a + (b - a) * k;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Smooth value noise in -1..1 along one axis.
function noise(x, seed) {
  const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f);
  return lerp(hash(seed, i), hash(seed, i + 1), k) * 2 - 1;
}

// Catmull-Rom through the points.
function spline(pts, steps = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2
        + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// Splines joined with hard corners between them.
const corners = (...parts) => parts.flatMap((part) => spline(part));

function ellipse(cx, cy, rx, ry, from = -2.2, turns = 1, n = 36) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (i / n) * Math.PI * 2 * turns;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}

function resample(pts, step) {
  const out = [pts[0]];
  let need = step;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = dist(a, b);
    let at = need;
    while (at <= len) { out.push([lerp(a[0], b[0], at / len), lerp(a[1], b[1], at / len)]); at += step; }
    need = at - len;
  }
  const last = pts[pts.length - 1];
  if (dist(out[out.length - 1], last) > 0.5) out.push(last);
  return out;
}

// Crossings of the line {p : dot(p, normal) = d} with a polygon, as positions along the line direction.
function crossings(poly, dir, normal, d) {
  const hits = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a[0] * normal[0] + a[1] * normal[1] - d, db = b[0] * normal[0] + b[1] * normal[1] - d;
    if (da < 0 === db < 0) continue;
    const k = da / (da - db);
    hits.push(lerp(a[0], b[0], k) * dir[0] + lerp(a[1], b[1], k) * dir[1]);
  }
  return hits.sort((x, y) => x - y);
}

function subtract(spans, cuts) {
  let out = spans;
  for (let i = 0; i + 1 < cuts.length; i += 2) {
    out = out.flatMap(([a, b]) => {
      if (cuts[i + 1] <= a || cuts[i] >= b) return [[a, b]];
      return [[a, cuts[i]], [cuts[i + 1], b]].filter(([x, y]) => y - x > 7);
    });
  }
  return out;
}

// `reveal(id)` gives how much of a stroke is already drawn (0..1). `trace` collects tips and lengths for the hands.
function createPen(ctx, boil, reveal) {
  const trace = {};
  const remember = (id, first, last, tip, length) => { trace[id] = { first, last, tip, length }; };

  function wobble(id, pts, amount) {
    return pts.map(([x, y], i) => [
      x + noise(i / 9, id + "sx") * amount * 1.2 + noise(i / 5, id + "x" + boil) * amount,
      y + noise(i / 9, id + "sy") * amount * 1.2 + noise(i / 5, id + "y" + boil) * amount,
    ]);
  }

  function ribbon(pts, widthAt) {
    const left = [], right = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], len = dist(a, b) || 1;
      const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, r = widthAt(i) / 2;
      left.push([p[0] + nx * r, p[1] + ny * r]); right.push([p[0] - nx * r, p[1] - ny * r]);
    });
    const path = new Path2D();
    [...left, ...right.reverse()].forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    // Round caps and joints as one nonzero path, so a stroke never darkens itself.
    for (const i of [0, pts.length - 1]) {
      const [x, y] = pts[i], r = widthAt(i) / 2;
      const cap = new Path2D(); cap.arc(x, y, r, Math.PI * 2, 0, true); path.addPath(cap); // same winding as the ribbon, or the overlap becomes a hole
    }
    return path;
  }

  function stroke(id, raw, { w = 8, color = INK.black, alpha = 0.9, amount = 1.5 } = {}) {
    const all = wobble(id, resample(raw, 6), amount), p = reveal(id), n = all.length - 1;
    const upTo = p * n, whole = Math.floor(upTo);
    const pts = all.slice(0, whole + 1);
    if (whole < n) pts.push([lerp(all[whole][0], all[whole + 1][0], upTo - whole), lerp(all[whole][1], all[whole + 1][1], upTo - whole)]);
    remember(id, all[0], all[n], pts[pts.length - 1], n * 6);
    if (p <= 0) return;
    const widthAt = (i) => w * (1 + 0.24 * noise(i / 11, id + "w") + 0.09 * noise(i / 4, id + "w" + boil))
      * (0.78 + 0.22 * clamp(Math.min(i, n - i) / 4));
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = color; ctx.globalAlpha = alpha;
    ctx.fill(ribbon(pts, widthAt));
    // Ink pools where the marker lands and lifts.
    ctx.globalAlpha = w < 12 ? 0.35 : 0;
    for (const q of [pts[0], pts[pts.length - 1]]) { ctx.beginPath(); ctx.arc(q[0], q[1], w * 0.42, 0, 7); ctx.fill(); }
    // Dry streaks inside the line.
    if (w >= 6 && pts.length > 6) {
      ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = 0.22;
      ctx.lineWidth = w * 0.17; ctx.lineCap = "round";
      ctx.setLineDash([26 + hash(id) * 30, 50 + hash(id, 1) * 60, 9, 40]);
      ctx.lineDashOffset = hash(id, 2) * 100;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + w * 0.16, y + w * 0.12) : ctx.moveTo(x + w * 0.16, y + w * 0.12)));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Back-and-forth marker fill. `anchor` moves and turns with the part, so the hatch does not swim.
  function hatch(id, poly, { angle = -0.95, gap = 16, w = 17, color = INK.orange, alpha = 0.68, without = [], anchor = [0, 0], turn = 0, loose = 5 } = {}) {
    const a = angle + turn, dir = [Math.cos(a), Math.sin(a)], normal = [-dir[1], dir[0]];
    const base = anchor[0] * normal[0] + anchor[1] * normal[1];
    const ds = poly.map((p) => p[0] * normal[0] + p[1] * normal[1] - base);
    const segs = [];
    let flip = false;
    for (let i = Math.ceil(Math.min(...ds) / gap); i <= Math.max(...ds) / gap; i++) {
      const d = base + i * gap + (hash(id, i) - 0.5) * gap * 0.34, hits = crossings(poly, dir, normal, d);
      let spans = [];
      for (let k = 0; k + 1 < hits.length; k += 2) spans.push([hits[k], hits[k + 1]]);
      for (const hole of without) spans = subtract(spans, crossings(hole, dir, normal, d));
      spans.forEach(([s, e], k) => {
        const from = s + 8 + (hash(id, i, k, "a") - 0.62) * loose * 2.6 + (hash(id, i, k, boil) - 0.5) * 3;
        const to = e - 8 - (hash(id, i, k, "b") - 0.62) * loose * 2.6 + (hash(id, i, k, boil, 1) - 0.5) * 3;
        if (to - from < 3) return;
        const skew = (hash(id, i, k, "k") - 0.5) * 5;
        const p = [dir[0] * from + normal[0] * (d - skew), dir[1] * from + normal[1] * (d - skew)];
        const q = [dir[0] * to + normal[0] * (d + skew), dir[1] * to + normal[1] * (d + skew)];
        segs.push(flip ? [q, p] : [p, q]);
      });
      flip = !flip;
    }
    if (!segs.length) return;
    const total = segs.reduce((sum, [p, q]) => sum + dist(p, q), 0);
    let left = reveal(id) * total, tip = segs[0][0];
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = color; ctx.lineCap = "round";
    segs.forEach(([p, q], i) => {
      if (left <= 0) return;
      const k = Math.min(1, left / dist(p, q));
      tip = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
      left -= dist(p, q);
      const mid = [(p[0] + tip[0]) / 2 + (hash(id, i, "m") - 0.5) * 6, (p[1] + tip[1]) / 2 + (hash(id, i, "n") - 0.5) * 6];
      ctx.globalAlpha = alpha * (0.86 + 0.28 * hash(id, i, "al"));
      ctx.lineWidth = w * (0.88 + 0.24 * hash(id, i, "lw"));
      ctx.beginPath(); ctx.moveTo(...p); ctx.quadraticCurveTo(...mid, ...tip); ctx.stroke();
    });
    ctx.restore();
    remember(id, segs[0][0], segs[segs.length - 1][1], tip, total);
  }

  // A small solid patch (pupil): scribbled full, grows from its middle while being drawn.
  function blob(id, poly, color = INK.black) {
    const p = reveal(id), n = poly.length, c = [0, 1].map((a) => poly.reduce((sum, q) => sum + q[a], 0) / n);
    remember(id, c, poly[0], poly[Math.floor(p * 3 * n) % n], 90);
    if (p <= 0) return;
    const pts = wobble(id, poly.map((q) => [lerp(c[0], q[0], p), lerp(c[1], q[1], p)]), 0.9);
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color; ctx.globalAlpha = 0.95; ctx.fill(polyPath(pts)); ctx.restore();
  }

  // Front parts hide what is behind them, the way a person would not draw the hidden line.
  function clear(poly, when = 1) {
    if (when <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fill(polyPath(poly)); ctx.restore();
  }
  return { stroke, hatch, blob, clear, trace, reveal, ctx };
}

function polyPath(poly) {
  const path = new Path2D();
  poly.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
