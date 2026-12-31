// Every moving part as a keyed track. pose(t) is a pure function of time.
const TABLE = { top: 876, front: 918, left: 100, right: 820, backLeft: 146, backRight: 782, floor: 1195 };
const GLASS = { h: 164, top: 56, bottom: 45, base: 902 };
const REST_PAW = [446, 884];

const EASES = {
  linear: (k) => k,
  in: (k) => k * k * k,
  out: (k) => 1 - (1 - k) ** 3,
  inOut: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2,
};
// keys: [time, value, ease into this key]
function key(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, ease = "inOut"] = keys[i], [t0, v0] = keys[i - 1];
    if (t < t1) return lerp(v0, v1, EASES[ease]((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}

function glassPose(t) {
  const x = key(t, [[2.48, 700], [2.64, 748, "out"], [3.02, 748], [3.26, 806, "out"]]);
  const tip = key(t, [[3.32, 0], [3.58, 1.0, "in"]]);
  const pivot = [x, GLASS.base];
  if (t < 3.58) return { x: pivot[0], y: pivot[1], turn: tip, fallen: 0 };
  const T = Math.min(t, 3.92) - 3.58, com = 78;
  const start = [806 + com * Math.sin(1), GLASS.base - com * Math.cos(1)];
  let cx = start[0] + 60 * T, cy = start[1] + 180 * T + 0.5 * 3950 * T * T, turn = 1 + 2.1 * T;
  if (t > 3.92) {
    const b = t - 3.92;
    cx += 20 * (1 - Math.exp(-b * 9)); turn = Math.PI / 2 + 0.14 * Math.exp(-b * 8) * Math.cos(b * 26);
    cy = TABLE.floor - 50 - (b < 0.17 ? 30 * Math.sin((b / 0.17) * Math.PI) : b < 0.27 ? 8 * Math.sin(((b - 0.17) / 0.1) * Math.PI) : 0);
  }
  return { x: cx - com * Math.sin(turn), y: cy + com * Math.cos(turn), turn, fallen: 1 };
}

function pose(t) {
  const glass = glassPose(t);
  const lean = key(t, [[2.05, 0], [2.42, 30], [2.9, 38], [3.28, 74, "out"], [3.42, 70], [3.66, 30, "out"], [4.12, 30], [4.42, 205, "out"], [4.6, 208], [4.84, 96, "inOut"]]);
  const reach = key(t, [[2.14, 0], [2.44, 1, "out"], [3.42, 1], [3.72, 2, "inOut"]]);
  const gap = key(t, [[2.44, 10], [2.49, 0], [2.82, 0], [2.92, 30, "out"], [3.01, 0, "in"]]);
  const contactX = Math.min(glass.fallen || glass.turn > 0 ? 806 + 26 * clamp(glass.turn * 3) : glass.x, 832) - GLASS.top + 2 - 31 - gap;
  const contact = [contactX, 806 - gap * 0.5];
  const edge = [668, 886];
  let paw;
  if (reach <= 1) paw = [lerp(REST_PAW[0], contact[0], reach), lerp(REST_PAW[1], contact[1], reach) - 58 * Math.sin(Math.PI * reach)];
  else paw = [lerp(contact[0], edge[0], reach - 1), lerp(contact[1], edge[1], reach - 1) - 40 * Math.sin(Math.PI * (reach - 1))];
  const watch = key(t, [[1.2, 0], [1.3, 1, "out"], [4.6, 1], [4.7, 0, "out"]]);
  const settle = Math.sin(clamp((t - 4.84) / 0.36) * Math.PI) * 3;
  return {
    glass, lean, reach, paw, watch,
    breath: Math.sin((t * Math.PI * 2) / 1.5) * 2.2,
    turn: key(t, [[1.42, 0], [1.5, -0.12], [1.76, 0.82, "out"], [2.3, 0.86], [4.12, 0.9], [4.36, 1.05, "out"], [4.64, 1.05], [4.84, 0.12, "inOut"]]),
    pitch: key(t, [[1.5, 0], [1.78, 0.3], [2.3, 0.45], [3.45, 0.5], [3.85, 0.9], [4.12, 0.8], [4.38, 1.15, "out"], [4.62, 1.15], [4.84, 0]]),
    tilt: key(t, [[1.42, 0], [1.76, 0.07, "back"], [2.3, 0.0], [2.8, -0.05], [3.3, 0.03], [3.6, -0.07, "out"], [4.12, -0.05], [4.4, 0.25, "out"], [4.62, 0.25], [4.86, -0.11, "back"]]),
    drop: key(t, [[4.12, 0], [4.42, 74, "out"], [4.6, 76], [4.84, 6]]) + settle,
    lid: Math.max(key(t, [[0.8, 0], [0.88, 1], [0.93, 1], [1.02, 0, "out"]]), key(t, [[2.0, 0], [2.3, 0.26], [3.36, 0.26], [3.46, 0, "out"], [4.64, 0], [4.72, 1], [4.76, 1], [4.86, 0.45, "out"]])),
    smile: key(t, [[3.0, 0], [3.3, 0.3], [3.5, 0, "out"], [4.68, 0], [4.88, 1, "back"]]),
    ears: key(t, [[3.36, 0], [3.5, 0.35, "out"], [3.92, 0.2], [3.98, 1, "out"], [4.2, 0.1], [4.7, 0]]),
    // Tail lags behind everything else.
    tail: Math.sin(t * 2.6 + 0.4) * 0.35 + key(t, [[1.7, 0], [2.0, 0.4], [2.5, -0.2], [3.4, 0.5], [3.75, -0.5], [4.4, 0.3], [4.75, -0.2], [5.05, 1.1], [5.3, 0.6]]),
  };
}
