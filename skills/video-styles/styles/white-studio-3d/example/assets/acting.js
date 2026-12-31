// The cat and the glass as numbers: every moving part is a pure function of time.
// World units: 1 unit = 300 px in the picture. Table top is y = 0, the floor is y = FLOOR.
(function () {
  const FLOOR = -1.15, TABLE_END = 0.86;
  const GLASS = { height: 0.62, top: 0.2, bottom: 0.165 };
  const PAW = 0.13;
  const RAD = Math.PI / 180;

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const EASE = {
    io: (k) => k * k * (3 - 2 * k),
    in: (k) => k * k,
    out: (k) => 1 - (1 - k) ** 3,
    back: (k) => 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2,
    lin: (k) => k,
  };
  // keys: [time, value, ease into this key]; a value is a number or an array
  function track(keys) {
    return (t) => {
      if (t <= keys[0][0]) return keys[0][1];
      const next = keys.findIndex(([time]) => t <= time);
      if (next < 0) return keys[keys.length - 1][1];
      const [t0, v0] = keys[next - 1], [t1, v1, ease = "io"] = keys[next];
      const k = EASE[ease]((t - t0) / (t1 - t0));
      return Array.isArray(v1) ? mix(v0, v1, k) : lerp(v0, v1, k);
    };
  }

  // 3x3 matrices, row major
  const mul = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
  const apply = (m, v) => [0, 1, 2].map((r) => m[r * 3] * v[0] + m[r * 3 + 1] * v[1] + m[r * 3 + 2] * v[2]);
  const transpose = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };

  const HEAD_HOME = [-0.56, 1.72, 0.14];
  const head = track([
    [0, HEAD_HOME], [1.42, HEAD_HOME], [1.8, [-0.5, 1.69, 0.18], "back"], [2.5, [-0.5, 1.7, 0.16]],
    [2.85, [-0.44, 1.66, 0.18]], [3.3, [-0.38, 1.66, 0.18]], [3.5, [-0.46, 1.75, 0.14], "out"],
    [4.0, [-0.44, 1.72, 0.14]], [4.3, [0.1, 1.44, 0.3], "back"], [4.52, [0.1, 1.43, 0.3]],
    [4.82, [-0.14, 1.68, 0.22], "back"], [5.36, [-0.14, 1.67, 0.22]], [5.8, HEAD_HOME],
  ]);
  const chest = track([
    [0, [-0.57, 0.98, 0.02]], [1.6, [-0.57, 0.98, 0.02]], [2.1, [-0.54, 0.98, 0.03]], [2.85, [-0.5, 0.97, 0.05]],
    [3.5, [-0.5, 0.99, 0.03]], [4.0, [-0.5, 0.98, 0.03]], [4.34, [-0.22, 0.86, 0.1]], [4.56, [-0.22, 0.86, 0.1]],
    [4.9, [-0.36, 0.95, 0.06]], [5.4, [-0.36, 0.95, 0.06]], [5.85, [-0.57, 0.98, 0.02]],
  ]);
  const yaw = track([[0, 4], [1.44, 4], [1.8, 44, "back"], [3.45, 44], [4.0, 48], [4.3, 46], [4.54, 46], [4.8, 6, "back"], [5.36, 6], [5.8, 4]]);
  const pitch = track([[0, 3], [1.46, 3], [1.86, 15], [3.4, 17], [3.55, 8, "out"], [3.95, 26], [4.3, 32], [4.52, 32], [4.8, 1], [5.4, 2], [5.8, 3]]);
  const roll = track([[0, 0], [1.5, 0], [1.9, -5], [2.6, -9], [3.4, -7], [3.55, 0, "out"], [4.3, -13], [4.52, -13], [4.86, -9, "back"], [5.4, -9], [5.85, 0]]);
  // 0 = at the viewer, 1 = at the glass; the eyes always arrive before the head
  const look = track([[0, 0], [1.2, 0], [1.3, 1, "out"], [4.46, 1], [4.58, 0]]);
  // 0 = open, 1 = shut
  const lid = track([[0, 0], [0.62, 0], [0.7, 1], [0.76, 1], [0.88, 0], [2.1, 0], [2.4, 0.22], [3.38, 0.22], [3.46, -0.1, "out"], [4.1, 0], [4.46, 0], [4.57, 1], [4.64, 1], [4.78, 0.36], [5.4, 0.36], [5.52, 1], [5.6, 1], [5.74, 0]]);
  const smile = track([[0, 0.15], [4.1, 0.15], [4.8, 1, "back"], [5.4, 1], [5.8, 0.15]]);
  const push = track([[2.72, 0.44], [2.9, 0.62, "out"], [3.14, 0.62], [3.36, 0.875]]);

  const PAW_HOME = [-0.36, 0.1, 0.4];
  const pawPath = track([
    [0, PAW_HOME], [2.16, PAW_HOME], [2.46, [-0.14, 0.74, 0.5], "out"], [2.62, [0.02, 0.48, 0.26]], [2.72, [0.11, 0.4, 0.18]],
    [2.9, [0.29, 0.4, 0.18]], [3.03, [0.17, 0.5, 0.24]], [3.14, [0.29, 0.4, 0.18]],
    [3.36, [0.545, 0.4, 0.18]], [3.5, [0.64, 0.52, 0.2], "out"], [3.7, [0.5, 0.6, 0.26]], [4.0, [0.34, 0.42, 0.34]], [4.26, [0.48, 0.1, 0.38]],
    [5.36, [0.48, 0.1, 0.38]], [5.6, [0.05, 0.36, 0.46]], [5.82, PAW_HOME],
  ]);

  // The tail root is planted; every later point repeats the same swing later and wider.
  function tail(t) {
    const bump = (u, at, width) => Math.exp(-(((u - at) / width) ** 2));
    const swing = (lag) => {
      const u = t - lag;
      return Math.sin(u * Math.PI) * 0.6 + bump(u, 3.45, 0.16) * 1.4 - bump(u, 0.95, 0.13) * 0.9 + bump(u, 5.05, 0.2) * 1.1;
    };
    return [
      [-0.92, 0.2, -0.28], [-1.2, 0.2, -0.2], [-1.35 - 0.02 * swing(0.06), 0.42, -0.14],
      [-1.35 - 0.05 * swing(0.12), 0.72, -0.1], [-1.25 - 0.09 * swing(0.18), 0.98 + 0.02 * swing(0.2), -0.06],
      [-1.07 - 0.15 * swing(0.24), 1.13 + 0.06 * swing(0.26), -0.02],
    ];
  }

  // The glass: pushed, tips over the table end, falls, lies on the floor. pos is the middle of its base.
  const TIP = 3.36, FLIGHT = 3.62, HIT = 3.94, DEPTH = 0.12;
  function glassAt(t) {
    if (t < TIP) {
      const rock = Math.sin(clamp((t - 2.9) / 0.2) * Math.PI) * 4 - Math.sin(clamp((t - 2.75) / 0.15) * Math.PI) * 4;
      return { pos: [push(t), 0, DEPTH], angle: rock * RAD, fill: 0.62 };
    }
    const half = GLASS.height / 2;
    const place = (cx, cy, angle, fill) => ({ pos: [cx + half * Math.sin(angle), cy - half * Math.cos(angle), DEPTH], angle, fill });
    if (t < FLIGHT) {
      const k = EASE.in((t - TIP) / (FLIGHT - TIP));
      const angle = -76 * RAD * k;
      const arm = apply(rotZ(angle), [push(t) - TABLE_END, 0, 0]);
      return { pos: [TABLE_END + 0.05 * k + arm[0], arm[1] - 0.03 * k, DEPTH], angle, fill: 0.62 * (1 - 0.6 * k) };
    }
    const start = glassAt(FLIGHT - 1e-6);
    const from = [start.pos[0] - half * Math.sin(start.angle), start.pos[1] + half * Math.cos(start.angle)];
    const rest = [1.13, FLOOR + 0.2];
    if (t < HIT) {
      const k = (t - FLIGHT) / (HIT - FLIGHT);
      return place(lerp(from[0], rest[0], k), lerp(from[1], rest[1], 0.3 * k + 0.7 * k * k), -lerp(76, 96, k) * RAD, 0.25 * (1 - k));
    }
    const age = t - HIT;
    const hop = 0.11 * Math.abs(Math.sin(clamp(age / 0.2) * Math.PI)) + 0.03 * Math.sin(clamp((age - 0.2) / 0.12) * Math.PI);
    return place(rest[0] + 0.05 * (1 - Math.exp(-age * 7)), rest[1] + hop, -(90 + 6 * Math.exp(-age * 7)) * RAD, 0);
  }

  // Water in the air: lumps on ballistic arcs. Returns [x, y, z, radius].
  const LUMPS = [
    [3.47, 0.8, 0.1, 0.12, 0.075], [3.5, 0.62, 0.05, 0.3, 0.095], [3.54, 0.72, -0.1, -0.05, 0.11], [3.57, 0.42, -0.3, 0.2, 0.12],
    [3.6, 0.85, -0.2, 0.1, 0.07], [3.62, 0.3, -0.6, 0.28, 0.1], [3.65, 0.6, -0.7, 0.05, 0.08], [3.68, 0.2, -0.9, 0.16, 0.07],
  ];
  function drops(t) {
    return LUMPS.flatMap(([from, vx, vy, vz, radius]) => {
      const age = t - from;
      if (age < 0) return [];
      const spout = glassAt(from);
      const mouth = add(spout.pos, apply(rotZ(spout.angle), [0, GLASS.height, 0]));
      const y = mouth[1] + vy * age - 9.5 * age * age;
      return y < FLOOR ? [] : [[mouth[0] + vx * age * 0.3, y, mouth[2] + vz * age, radius * clamp(age / 0.06, 0.3, 1)]];
    });
  }
  const puddle = track([[3.86, 0], [4.02, 0.8, "out"], [4.3, 1, "out"]]);

  function elbow(shoulder, paw, side) {
    const slack = Math.sqrt(Math.max(0, 0.98 ** 2 - Math.hypot(...sub(paw, shoulder)) ** 2)) * 0.34;
    return add(mix(shoulder, paw, 0.52), [side * slack * 0.25, -slack * 0.55, slack * 0.5]);
  }

  // eye: where the viewer stands; turn: how far the head turns (flat drawings need less than a solid head)
  function poseAt(t, { eye = [0.12, 2.4, 11.5], turn = 1 } = {}) {
    const headPos = head(t);
    const headRot = mul(mul(rotY(yaw(t) * turn * RAD), rotX(pitch(t) * RAD)), rotZ(roll(t) * RAD));
    const glass = glassAt(t);
    const watched = add(glass.pos, apply(rotZ(glass.angle), [0, 0.3, 0]));
    const face = add(headPos, apply(headRot, [0, 0.04, 0.4]));
    const gaze = apply(transpose(headRot), norm(sub(mix(eye, watched, look(t)), face)));
    const chestPos = chest(t), pawA = pawPath(t), pawB = [-0.76, 0.1, 0.42];
    if ((t >= 2.72 && t <= 2.9) || (t >= 3.14 && t <= TIP)) pawA[0] = push(t) - 0.185 - PAW;
    const shoulderA = add(chestPos, [0.2, 0.08, 0.16]), shoulderB = add(chestPos, [-0.2, 0.06, 0.16]);
    return {
      t, headPos, headRot, chestPos, haunch: [-0.6, 0.46, -0.06], tail: tail(t),
      armA: [shoulderA, elbow(shoulderA, pawA, 1), pawA], armB: [shoulderB, elbow(shoulderB, pawB, -1), pawB],
      gaze: [clamp(gaze[0], -0.5, 0.5), clamp(gaze[1], -0.42, 0.42)], look: look(t), lid: lid(t), smile: smile(t),
      glass, drops: drops(t), puddle: puddle(t),
    };
  }

  window.Acting = { poseAt, glassAt, track, clamp, lerp, mix, add, sub, norm, mul, apply, rotX, rotY, rotZ, EASE, FLOOR, TABLE_END, GLASS, PAW, TIP, HIT, RAD };
})();
