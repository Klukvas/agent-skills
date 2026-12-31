// The puppet: every number the camera needs for one pose, as a pure function of the pose index.
// World units: 1 unit = 300 px at the cat. Table top is y = 0, floor is y = FLOOR.
(function () {
  const POSES_PER_SECOND = 12;
  const POSE_COUNT = 72;
  const FLOOR = -1.15;
  const TABLE_END = 0.86;
  const GLASS_HOME = [0.5, 0, 0.12];
  const CAMERA = [0.12, 2.9, 11.5];
  const GLASS_LEFT = 0.2;
  const PAW_REACH = 0.13;

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  const EASE = {
    io: (k) => k * k * (3 - 2 * k),
    in: (k) => k * k,
    out: (k) => 1 - (1 - k) * (1 - k),
    lin: (k) => k,
  };

  // keys: [time, value, easeIntoThisKey]; value is a number or an array
  function track(keys) {
    return (t) => {
      if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) {
        const [t1, v1, e = "io"] = keys[i];
        if (t > t1) continue;
        const [t0, v0] = keys[i - 1];
        const k = EASE[e](clamp((t - t0) / (t1 - t0), 0, 1));
        return Array.isArray(v1) ? mix3(v0, v1, k) : lerp(v0, v1, k);
      }
      return keys[keys.length - 1][1];
    };
  }

  // 3x3 matrices, row major
  const mul = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
  const apply = (m, v) => [0, 1, 2].map((r) => m[r * 3] * v[0] + m[r * 3 + 1] * v[1] + m[r * 3 + 2] * v[2]);
  const transpose = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const RAD = Math.PI / 180;

  // ---- acting tracks -------------------------------------------------------
  const HEAD_HOME = [-0.56, 1.72, 0.14];
  const head = track([
    [0, HEAD_HOME], [1.45, HEAD_HOME], [1.9, [-0.5, 1.69, 0.18]], [2.5, [-0.5, 1.7, 0.16]],
    [2.85, [-0.44, 1.66, 0.18]], [3.3, [-0.4, 1.66, 0.18]], [3.5, [-0.46, 1.74, 0.14], "out"],
    [3.98, [-0.44, 1.72, 0.14]], [4.27, [0.12, 1.42, 0.3]], [4.5, [0.12, 1.4, 0.3]],
    [4.8, [-0.14, 1.66, 0.22]], [5.4, [-0.14, 1.67, 0.22]], [5.8, HEAD_HOME],
  ]);
  const chest = track([
    [0, [-0.57, 0.98, 0.02]], [1.6, [-0.57, 0.98, 0.02]], [2.1, [-0.54, 0.98, 0.03]], [2.85, [-0.5, 0.97, 0.05]],
    [3.5, [-0.5, 0.99, 0.03]], [4.0, [-0.5, 0.98, 0.03]], [4.32, [-0.22, 0.86, 0.1]], [4.54, [-0.22, 0.86, 0.1]],
    [4.88, [-0.36, 0.95, 0.06]], [5.42, [-0.36, 0.95, 0.06]], [5.85, [-0.57, 0.98, 0.02]],
  ]);
  const yaw = track([[0, 4], [1.5, 4], [1.9, 46], [3.45, 46], [4.0, 50], [4.27, 46], [4.52, 46], [4.76, 6], [5.4, 6], [5.8, 4]]);
  const pitch = track([[0, 3], [1.5, 3], [1.9, 17], [3.4, 19], [3.55, 10, "out"], [3.95, 28], [4.27, 34], [4.5, 34], [4.78, 1], [5.4, 2], [5.8, 3]]);
  const roll = track([[0, 0], [1.55, 0], [1.95, -5], [2.6, -9], [3.4, -7], [3.55, 0], [4.27, -13], [4.5, -13], [4.84, -9], [5.4, -9], [5.85, 0]]);
  // 0 = at the viewer, 1 = at the glass; the eyes always arrive before the head
  const look = track([[0, 0], [1.22, 0], [1.36, 1], [4.45, 1], [4.56, 0]]);
  // 0 = open, 1 = closed
  const lid = track([[0, 0], [0.48, 0], [0.58, 1], [0.67, 1], [0.8, 0], [1.6, 0], [1.72, 0.6], [1.85, -0.05], [3.38, 0.1], [3.5, -0.2, "out"], [4.1, -0.1], [4.46, 0], [4.58, 0.95], [4.66, 0.9], [4.8, 0.5], [5.42, 0.5], [5.56, 1], [5.63, 1], [5.78, 0], [6, 0]]);
  const smile = track([[0, 0.1], [4.0, 0.1], [4.7, 1], [5.4, 1], [5.8, 0.1]]);

  const glassX = track([[0, 0.5], [2.74, 0.5], [2.92, 0.6, "out"], [3.16, 0.6], [3.38, 0.79, "io"]]);
  const PAW_HOME = [-0.36, 0.1, 0.4];
  const pawFree = track([
    [0, PAW_HOME], [2.2, PAW_HOME], [2.5, [-0.12, 0.72, 0.5]], [2.67, [0.1, 0.44, 0.24]], [2.74, [0.17, 0.4, 0.18]],
    [2.92, [0.27, 0.4, 0.18]], [3.05, [0.15, 0.48, 0.24]], [3.16, [0.27, 0.4, 0.18]],
    [3.38, [0.46, 0.4, 0.18]], [3.5, [0.6, 0.5, 0.2], "out"], [3.66, [0.5, 0.6, 0.26]], [4.0, [0.34, 0.42, 0.34]], [4.25, [0.48, 0.1, 0.38]],
    [5.36, [0.48, 0.1, 0.38]], [5.6, [0.05, 0.36, 0.46]], [5.82, PAW_HOME],
  ]);

  // Tail root is planted; each later control point repeats the same swing later and wider.
  function tail(t) {
    const swing = (lag) => {
      const u = t - lag;
      const idle = Math.sin((u / 6) * Math.PI * 2 * 3) * 0.6;
      const flick = Math.exp(-Math.pow((u - 3.45) / 0.16, 2)) * 1.4 - Math.exp(-Math.pow((u - 0.95) / 0.13, 2)) * 0.9;
      const purr = Math.exp(-Math.pow((u - 5.05) / 0.22, 2)) * 1.1;
      return idle + flick + purr;
    };
    return [
      [-0.92, 0.2, -0.28],
      [-1.24, 0.2, -0.2],
      [-1.42 - 0.02 * swing(0.06), 0.42, -0.14],
      [-1.43 - 0.05 * swing(0.12), 0.72, -0.1],
      [-1.32 - 0.09 * swing(0.18), 0.98 + 0.02 * swing(0.2), -0.06],
      [-1.13 - 0.15 * swing(0.24), 1.13 + 0.06 * swing(0.26), -0.02],
    ];
  }

  // ---- glass, water, splat, re-moulding ------------------------------------
  const LAND = [0.98, FLOOR, 0.32];
  const TIP_START = 3.38, FLIGHT = 3.66, HIT = 3.96, GATHER = 5.18;

  function glassState(t) {
    const base = { pos: [glassX(t), 0, GLASS_HOME[2]], rot: rotZ(0), squash: 1, mould: 1, fill: 1, cloudy: 0 };
    if (t < TIP_START) {
      const wobble = Math.sin(clamp((t - 2.92) / 0.2, 0, 1) * Math.PI) * 5 + Math.sin(clamp((t - 2.78) / 0.14, 0, 1) * Math.PI) * -5;
      return { ...base, rot: rotZ(wobble * RAD) };
    }
    if (t < FLIGHT) {
      const k = EASE.in((t - TIP_START) / (FLIGHT - TIP_START));
      const angle = -lerp(4, 74, k) * RAD;
      const arm = apply(rotZ(angle), [glassX(t) - TABLE_END, 0, 0]);
      const pivot = [TABLE_END + 0.06 * k, -0.06 * k, GLASS_HOME[2]];
      return { ...base, pos: add(pivot, arm), rot: rotZ(angle), fill: 1 - 0.55 * k };
    }
    const start = [0.9, 0.01, GLASS_HOME[2]];
    if (t < HIT) {
      const k = (t - FLIGHT) / (HIT - FLIGHT);
      const pos = [lerp(start[0], LAND[0], k), lerp(start[1], FLOOR + 0.24, k * k), lerp(start[2], LAND[2], k)];
      return { ...base, pos, rot: mul(rotY(-28 * RAD * k), rotZ(-lerp(74, 100, k) * RAD)), fill: 0.45 * (1 - k) };
    }
    const lying = { pos: [LAND[0], FLOOR + 0.215, LAND[2]], rot: mul(rotY(-28 * RAD), rotZ(-91 * RAD)) };
    if (t < GATHER) {
      const bounce = Math.sin(clamp((t - HIT) / 0.22, 0, 1) * Math.PI) * 0.1;
      return { ...base, ...lying, pos: add(lying.pos, [0, bounce, 0]), fill: 0 };
    }
    // squeezed into a ball on the floor, hopped onto the table, pulled up into a glass
    const ballFloor = [1.18, FLOOR, 0.3];
    const k1 = clamp((t - GATHER) / 0.16, 0, 1);
    if (t < 5.34) return { ...base, pos: mix3(lying.pos, ballFloor, k1), rot: k1 < 0.5 ? lying.rot : rotZ(0.3), mould: 1 - k1, fill: 0, cloudy: k1 };
    if (t < 5.58) {
      const k = (t - 5.34) / 0.24;
      const pos = mix3(ballFloor, GLASS_HOME, k * k);
      pos[1] = lerp(FLOOR, 0, k) + Math.sin(k * Math.PI) * 1.05;
      return { ...base, pos, rot: rotZ(-k * 4), squash: 1.14, mould: 0, fill: 0, cloudy: 1 };
    }
    const grow = track([[5.6, 0], [5.9, 1]])(t);
    const squash = track([[5.58, 0.68], [5.67, 0.74], [5.76, 1.16], [5.9, 1]])(t);
    return { ...base, pos: GLASS_HOME, squash, mould: grow, fill: track([[5.7, 0], [5.92, 1]])(t), cloudy: 1 - track([[5.68, 0], [5.86, 1]])(t) };
  }

  // Water in the air: a few lumps on ballistic arcs, xyz + radius
  const LUMPS = [
    { from: 3.5, v: [1.0, 0.1, 0.25], r: 0.105 }, { from: 3.54, v: [0.75, -0.1, 0.5], r: 0.12 }, { from: 3.58, v: [0.5, -0.3, 0.3], r: 0.135 },
    { from: 3.6, v: [1.05, 0.0, -0.1], r: 0.075 }, { from: 3.62, v: [0.25, -0.5, 0.45], r: 0.1 }, { from: 3.64, v: [0.75, -0.6, 0.6], r: 0.085 },
  ];
  function lumps(t, glass) {
    return LUMPS.map((lump, i) => {
      const age = t - lump.from;
      if (age < 0 || t > 4.3) return [0, -9, 0, 0];
      const mouthTime = lump.from;
      const tip = glassState(mouthTime);
      const mouth = add(tip.pos, apply(tip.rot, [0, 0.62, 0]));
      const fall = 9.5;
      const y = mouth[1] + lump.v[1] * age - fall * age * age;
      const flying = [mouth[0] + lump.v[0] * age * 0.8, y, mouth[2] + lump.v[2] * age];
      // while it is still leaving the glass, the lump stays strung out in front of the mouth
      const leaving = add(glass.pos, apply(glass.rot, [0.03 * (i % 2 ? 1 : -1), 0.6 + 0.1 * (LUMPS.length - i) * clamp(age / 0.2, 0, 1), 0]));
      const hold = 0.8 * (1 - clamp((t - 3.6) / 0.3, 0, 1));
      if (y > FLOOR + 0.05) return [...mix3(flying, leaving, hold), lump.r];
      // crown: thrown back up once after the hit, then swallowed by the puddle
      const after = clamp((t - 4.0) / 0.26, 0, 1);
      const a = (i / LUMPS.length) * Math.PI * 2 + 0.4;
      const reach = 0.22 + 0.24 * after;
      const cx = 1.26 + Math.cos(a) * reach, cz = 0.34 + Math.sin(a) * reach * 0.8;
      return [cx, FLOOR + 0.05 + Math.sin(after * Math.PI) * (0.2 + 0.16 * hash(i)), cz, 0.075 * (1 - after * 0.5)];
    });
  }
  const splat = track([[3.88, 0], [3.98, 0.7, "out"], [4.12, 1.08], [4.25, 1], [5.16, 1], [5.34, 0]]);

  // ---- pose assembly ---------------------------------------------------------
  function bend(shoulder, paw, side) {
    // elbow drops below the straight line; the arm keeps some slack when short
    const mid = mix3(shoulder, paw, 0.52);
    const length = Math.hypot(...sub(paw, shoulder));
    const slack = Math.sqrt(Math.max(0, 0.98 * 0.98 - length * length)) * 0.34;
    return add(mid, [side * slack * 0.25, -slack * 0.55, slack * 0.5]);
  }

  function poseAt(index) {
    const p = ((index % POSE_COUNT) + POSE_COUNT) % POSE_COUNT;
    const t = p / POSES_PER_SECOND;
    const nudge = (n, amount) => (hash(p * 13.7 + n) - 0.5) * 2 * amount;
    const shake = (n, amount) => [nudge(n, amount), nudge(n + 1, amount), nudge(n + 2, amount)];

    const headPos = add(head(t), shake(1, 0.006));
    const chestPos = add(chest(t), shake(5, 0.004));
    const headRot = mul(mul(rotY((yaw(t) + nudge(8, 0.7)) * RAD), rotX((pitch(t) + nudge(9, 0.6)) * RAD)), rotZ((roll(t) + nudge(10, 0.7)) * RAD));
    const headInv = transpose(headRot);

    const glass = glassState(t);
    const glassMid = t < GATHER ? add(glass.pos, [0, 0.3, 0]) : [1.1, FLOOR, 0.3];
    const target = mix3(CAMERA, glassMid, look(t));
    const eyeWorld = add(headPos, apply(headRot, [0, 0.04, 0.4]));
    const gaze = apply(headInv, norm(sub(target, eyeWorld)));
    const spread = Math.hypot(gaze[0], gaze[1]);
    const limit = spread > 0.46 ? 0.46 / spread : 1;
    const gx = gaze[0] * limit;
    const gy = Math.max(gaze[1] * limit, -0.24); // lower than this the muzzle hides the pupil

    const pawA = add(pawFree(t), shake(20, 0.003));
    const touching = (t >= 2.74 && t <= 2.95) || (t >= 3.15 && t <= TIP_START);
    if (touching) pawA[0] = glass.pos[0] - GLASS_LEFT - PAW_REACH + 0.012;
    const pawB = [-0.76, 0.1, 0.42];
    const shoulderA = add(chestPos, [0.2, 0.08, 0.16]);
    const shoulderB = add(chestPos, [-0.2, 0.06, 0.16]);
    const s = glass.squash;
    const w = 1 / Math.sqrt(s);
    const glassInv = mul([1 / w, 0, 0, 0, 1 / s, 0, 0, 0, 1 / w], transpose(glass.rot));

    return {
      index: p, headPos, headInv, chestPos, tail: tail(t),
      haunch: [-0.6, 0.5, -0.06],
      armA: [shoulderA, bend(shoulderA, pawA, 1), pawA],
      armB: [shoulderB, bend(shoulderB, pawB, -1), pawB],
      gaze: norm([gx, gy, Math.sqrt(1 - gx * gx - gy * gy)]),
      lid: lid(t), smile: smile(t),
      glass: { ...glass, inv: glassInv }, lumps: lumps(t, glass), splat: splat(t),
      light: 1 + nudge(30, 0.012),
    };
  }

  window.ClayActing = { poseAt, POSES_PER_SECOND, POSE_COUNT, CAMERA, FLOOR, TABLE_END };
})();
