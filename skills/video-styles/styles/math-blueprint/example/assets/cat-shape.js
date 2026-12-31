// The flat drawing of the cat: takes one pose and returns outlines in picture pixels.
// The face lives on a 3D ellipsoid, so a head turn needs no second drawing.
(function () {
  const { apply, add, lerp, clamp } = window.Acting;
  const SCALE = 300, ORIGIN = [504, 918];
  const HEAD = [0.6, 0.5, 0.5];

  const project = ([x, y, z = 0]) => [ORIGIN[0] + x * SCALE, ORIGIN[1] - (y - z * 0.14) * SCALE];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
  const onHead = (x, y, lift = 1) => [x * lift, y * lift, HEAD[2] * Math.sqrt(Math.max(0, 1 - (x / HEAD[0]) ** 2 - (y / HEAD[1]) ** 2)) * lift];

  function smoothMin(a, b, k) {
    const h = clamp(0.5 + (0.5 * (b - a)) / k);
    return lerp(b, a, h) - k * h * (1 - h);
  }
  // Outline of the chest and hips melted together: march outward from the middle until the surface.
  function bodyOutline(pose) {
    const [cx, cy] = pose.chestPos, [hx, hy] = pose.haunch;
    const middle = [(cx + hx) / 2, 0.6];
    const distance = (x, y) => smoothMin(
      Math.hypot((x - cx) / 0.95, y - cy) - 0.42,
      Math.hypot((x - hx) / 1.2, (y - hy) / 0.98) - 0.46, 0.3);
    return range(91, (k) => {
      const a = k * Math.PI * 2 - Math.PI / 2;
      const dir = [Math.cos(a), Math.sin(a)];
      let r = 0.1;
      for (let i = 0; i < 26; i++) r -= distance(middle[0] + dir[0] * r, middle[1] + dir[1] * r) * 0.72;
      return project([middle[0] + dir[0] * r, Math.max(0, middle[1] + dir[1] * r)]);
    });
  }

  function spline(points, count) {
    const at = (i) => points[clamp(i, 0, points.length - 1)];
    return range(count, (k) => {
      const f = k * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), u = f - i;
      return at(i).map((_, axis) => {
        const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)].map((p) => p[axis]);
        return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
      });
    });
  }
  // A limb is a spline with a width; the outline goes up one side, round the tip and down the other.
  function limb(centre, width) {
    const n = centre.length;
    const side = (i) => {
      const a = centre[Math.max(0, i - 1)], b = centre[Math.min(n - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    };
    const edge = (sign) => centre.map((p, i) => { const s = side(i), w = width(i / (n - 1)) * SCALE * sign; return [p[0] + s[0] * w, p[1] + s[1] * w]; });
    const tip = centre[n - 1], s = side(n - 1), w = width(1) * SCALE;
    const cap = range(9, (k) => { const a = Math.atan2(s[1], s[0]) - k * Math.PI; return [tip[0] + Math.cos(a) * w, tip[1] + Math.sin(a) * w]; });
    return [...edge(1), ...cap, ...edge(-1).reverse()];
  }

  function headParts(pose) {
    const world = (v) => add(pose.headPos, apply(pose.headRot, v));
    const put = (v) => project(world(v));
    const facing = ([x, y, z]) => apply(pose.headRot, [x / HEAD[0] ** 2, y / HEAD[1] ** 2, z / HEAD[2] ** 2])[2] > -0.35;
    const curve = (points) => points.filter(facing).map(put);
    const roll = Math.atan2(put([0.1, 0, 0])[1] - put([-0.1, 0, 0])[1], put([0.1, 0, 0])[0] - put([-0.1, 0, 0])[0]);
    const centre = project(pose.headPos);
    const outline = range(73, (k) => {
      const a = k * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * 0.585 * SCALE, y = Math.sin(a) * 0.5 * SCALE * (Math.sin(a) > 0 ? 0.94 : 1);
      return [centre[0] + x * Math.cos(roll) - y * Math.sin(roll), centre[1] + x * Math.sin(roll) + y * Math.cos(roll)];
    });
    const ear = (s) => {
      const a = [0.13 * s, 0.47, 0], tip = [0.43 * s, 0.84, -0.02], b = [0.56 * s, 0.17, 0];
      const bow = (p, q, out) => range(12, (k) => p.map((v, i) => lerp(v, q[i], k) + (i === 0 ? out * s : out * 0.4) * Math.sin(k * Math.PI)));
      const inner = [[0.24 * s, 0.47, 0.06], [0.42 * s, 0.74, 0.04], [0.49 * s, 0.33, 0.06]];
      return { outline: [...bow(a, tip, -0.02), ...bow(tip, b, 0.05)].map(put), inner: inner.map(put) };
    };
    const eye = (s) => {
      const c = [0.235 * s, 0.045], r = [0.128, 0.142];
      const ring = (k, rx, ry, dx = 0, dy = 0) => onHead(c[0] + dx + Math.cos(k * Math.PI * 2) * rx, c[1] + dy + Math.sin(k * Math.PI * 2) * ry);
      const shift = [clamp(pose.gaze[0] * 0.13, -0.055, 0.055), clamp(pose.gaze[1] * 0.14, -0.05, 0.05)];
      const lidY = c[1] + r[1] * (1 - 2 * clamp(pose.lid));
      const lidCurve = range(15, (k) => { const x = (k * 2 - 1) * r[0] * 1.02; return onHead(c[0] + x, lidY + (1 - (x / r[0]) ** 2) * (pose.lid > 0.7 ? -0.03 : 0.02)); });
      const cover = [...lidCurve, ...range(15, (k) => { const a = k * Math.PI; return onHead(c[0] + Math.cos(a) * r[0] * 1.06, c[1] + Math.sin(a) * r[1] * 1.08 + 0.004); })];
      return {
        white: range(41, (k) => ring(k, ...r)).map(put), pupil: range(33, (k) => ring(k, 0.076, 0.096, ...shift)).map(put),
        glint: put(onHead(c[0] + shift[0] + 0.026, c[1] + shift[1] + 0.042)), lid: lidCurve.map(put), cover: cover.map(put),
      };
    };
    const mouth = (s) => range(12, (k) => onHead(s * (0.005 + 0.13 * k), -0.2 - Math.sin(k * Math.PI * 0.8) * 0.05 + pose.smile * 0.05 * k * k, 1.02));
    const whisker = (s, i) => range(8, (k) => { const root = onHead(s * 0.2, -0.13 - i * 0.05, 1.03); return add(root, [s * k * 0.52, (0.05 - i * 0.055) * k - 0.05 * k * k, -k * 0.12]); }).map(put);
    const stripe = (points) => curve(range(9, (k) => { const [a, b] = points; return onHead(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); }));
    return {
      centre, roll, outline, ears: [ear(-1), ear(1)], eyes: [eye(-1), eye(1)],
      muzzle: range(41, (k) => onHead(Math.cos(k * Math.PI * 2) * 0.2, -0.2 + Math.sin(k * Math.PI * 2) * 0.13)).map(put),
      nose: [[-0.045, -0.088], [0, -0.078], [0.045, -0.088], [0.02, -0.13], [0, -0.142], [-0.02, -0.13]].map(([x, y]) => put(onHead(x, y, 1.03))),
      mouth: [mouth(-1), mouth(1)].map((m) => m.map(put)),
      whiskers: [-1, 1].flatMap((s) => [0, 1, 2].map((i) => whisker(s, i))),
      brow: [-0.13, 0, 0.13].map((x) => stripe([[x * 0.8, 0.27 + (x ? -0.01 : -0.03)], [x * 1.1, 0.46]])),
      cheeks: [-1, 1].flatMap((s) => [[0.0, 0.03], [-0.13, -0.12]].map(([y0, y1]) => stripe([[0.41 * s, y1], [0.575 * s, y0]]))),
      meridian: curve(range(30, (k) => onHead(0, lerp(0.5, -0.5, k)))), equator: curve(range(30, (k) => onHead(lerp(-0.6, 0.6, k), 0.045))),
    };
  }

  function glassParts(glass) {
    const { GLASS, rotZ } = window.Acting;
    const m = rotZ(glass.angle);
    const put = (x, y) => project(add(glass.pos, apply(m, [x, y, 0])));
    const radius = (y) => lerp(GLASS.bottom, GLASS.top, y / GLASS.height) - 0.02;
    const oval = (y, r) => range(29, (k) => { const a = k * Math.PI * 2; return put(Math.cos(a) * r, y + Math.sin(a) * r * 0.17); });
    const h = GLASS.height;
    const level = (x) => clamp(glass.fill * h - Math.tan(clamp(glass.angle, -1.2, 1.2)) * x, 0.03, h - 0.01);
    const surface = range(11, (k) => { const x = (k * 2 - 1) * 0.165; return put(x, level(x)); });
    return {
      wall: [put(-GLASS.top, h), put(-GLASS.bottom, 0), ...range(9, (k) => put(lerp(-1, 1, k) * GLASS.bottom, -Math.sin(k * Math.PI) * 0.022)), put(GLASS.top, h)],
      rim: oval(h, GLASS.top), base: oval(0.03, GLASS.bottom - 0.02), centre: put(0, h * 0.42), axis: [put(0, -0.08), put(0, h + 0.1)],
      water: glass.fill > 0.02 ? [...surface, put(radius(0), 0.03), put(-radius(0), 0.03)] : [], surface: glass.fill > 0.02 ? surface : [],
      shine: [put(-0.125, 0.5), put(-0.108, 0.16)],
    };
  }

  function shapes(pose) {
    const arm = ([shoulder, bend, paw], side) => {
      const centre = spline([add(shoulder, [side * -0.02, -0.04, 0]), bend, paw].map(project), 22);
      const tip = centre[21], from = centre[17];
      const angle = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
      const toe = (o) => { const n = [Math.cos(angle), Math.sin(angle)], s = [-n[1], n[0]]; return [[tip[0] + n[0] * 12 + s[0] * o, tip[1] + n[1] * 12 + s[1] * o], [tip[0] + n[0] * 33 + s[0] * o, tip[1] + n[1] * 33 + s[1] * o]]; };
      // the shoulder is part of the body, so the outline starts below it
      return { outline: limb(centre.slice(5), (k) => lerp(0.118, 0.112, k)), sleeve: centre, toes: [toe(-12), toe(12)] };
    };
    const tail = spline(pose.tail.map(project), 40);
    const [cx, cy] = pose.chestPos;
    return {
      body: bodyOutline(pose), tail: limb(tail, (k) => lerp(0.1, 0.082, k)), tailCentre: tail, armA: arm(pose.armA, 1), armB: arm(pose.armB, -1),
      bib: range(33, (k) => { const a = k * Math.PI * 2; return project([cx + 0.02 + Math.cos(a) * 0.17, cy + 0.02 + Math.sin(a) * 0.25 - (Math.sin(a) < 0 ? 0.05 * Math.abs(Math.sin(a)) : 0)]); }),
      foot: (s) => range(25, (k) => { const a = k * Math.PI * 2; return project([pose.haunch[0] + s * 0.42 + Math.cos(a) * 0.2, 0.09 + Math.max(-0.09, Math.sin(a) * 0.1)]); }),
      head: headParts(pose), glass: glassParts(pose.glass),
    };
  }

  window.CatShape = { shapes, glassParts, project, spline, limb, range, SCALE, ORIGIN };
})();
