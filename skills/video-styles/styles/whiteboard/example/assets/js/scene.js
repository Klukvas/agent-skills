// The drawing itself. Stroke ids are what the hands are scheduled on (see film.js).
function drawTableBack(pen) {
  pen.stroke("tableBack", [[TABLE.backLeft, TABLE.top], [460, TABLE.top + 2], [TABLE.backRight, TABLE.top]], { w: 6 });
}
function drawTable(pen) {
  const { left, right, front, backLeft, backRight, top, floor } = TABLE;
  pen.stroke("tableFront", [[backLeft, top], [left, front], [400, front + 2], [right, front], [backRight, top]], { w: 9 });
  pen.stroke("tableUnder", [[right, front], [right - 2, front + 27], [460, front + 29], [left + 3, front + 27], [left, front]], { w: 7 });
  pen.stroke("legL", [[152, 947], [158, floor], [186, floor], [190, 947]], { w: 7 });
  pen.stroke("legR", [[732, 947], [736, floor], [764, floor], [770, 947]], { w: 7 });
  for (let i = 0; i < 9; i++) pen.stroke("grain", [[200 + i * 58, front + 6], [188 + i * 58, front + 22]], { w: 4, alpha: 0.55 });
  pen.stroke("floor", [[212, floor + 2], [440, floor + 5], [700, floor]], { w: 5, alpha: 0.6 });
}

function catShape(P) {
  const bend = (x, y) => {
    const k = clamp((905 - y) / 440, 0, 1.2) ** 1.35;
    return [x + P.lean * k, y + (P.drop + P.breath) * k];
  };
  const map = (pts) => pts.map(([x, y]) => bend(x, y));
  const neck = bend(388, 470);
  const head = [neck[0] + P.lean * 0.3, neck[1] - 106 + P.drop * 0.55];
  const c = Math.cos(P.tilt), s = Math.sin(P.tilt);
  const world = (pts) => pts.map(([x, y]) => [head[0] + x * c - y * s, head[1] + x * s + y * c]);
  // Features sit on a ball: turning the head slides and narrows them, the skull stays.
  const face = (x, y) => {
    const a = Math.asin(clamp(x / 182, -1, 1)) + P.turn * 0.5;
    return [182 * Math.sin(a), y + P.pitch * 27];
  };
  const squeeze = (x) => Math.max(0.35, Math.cos(Math.asin(x / 182) + P.turn * 0.5));
  return { bend, map, head, world, face, squeeze };
}

const FUR = { gap: 15.5, w: 16.5 };
const STRIPE = { color: "#e8650c", alpha: 0.85, w: 17, amount: 2 };

function drawTail(pen, P) {
  const k = P.tail;
  const mid = [[290, 868], [212, 884], [142, 838], [126, 752], [140 + k * 8, 668], [128 + k * 26, 596 + Math.abs(k) * 5], [160 + k * 48, 548 + k * 8]];
  const outline = tube(mid, [25, 27, 27, 25, 24, 22, 17]);
  pen.clear(outline, pen.reveal("tail"));
  const line = spline(mid, 8), tip = tube(mid.slice(5), [30, 26, 22]);
  pen.hatch("tailFur", outline, { ...FUR, angle: -0.5, without: [tip] });
  for (const i of [16, 24, 32]) {
    const [x, y] = line[i], [x2, y2] = line[i + 1], a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
    pen.stroke("tailStripe" + i, [[x - Math.cos(a) * 19, y - Math.sin(a) * 19], [x + 4, y], [x + Math.cos(a) * 19, y + Math.sin(a) * 19]], STRIPE);
  }
  pen.stroke("tail", outline, { w: 9 });
}

function drawBody(pen, P, S) {
  const outline = corners(S.map([[300, 440], [262, 540], [222, 660], [194, 780], [200, 872], [236, 904]]),
    S.map([[236, 904], [390, 908], [560, 904]]), S.map([[560, 904], [592, 862], [576, 780], [530, 690], [500, 580], [476, 440]]));
  const bib = S.map(spline([[388, 440], [330, 500], [326, 590], [386, 668], [446, 592], [444, 500], [388, 440]]));
  pen.clear(outline, pen.reveal("body"));
  pen.hatch("bodyFur", outline, { ...FUR, angle: -1.0, without: [bib], anchor: S.bend(388, 760), turn: P.lean * 0.0011 });
  [[240, 640, 306, 668], [218, 716, 296, 738], [204, 792, 280, 802]].forEach(([x0, y0, x1, y1], i) =>
    pen.stroke("backStripe" + i, S.map([[x0, y0], [(x0 + x1) / 2, y0 + 4], [x1, y1]]), STRIPE));
  pen.stroke("body", outline, { w: 9.5 });
  pen.stroke("bib", corners(S.map([[334, 600], [350, 640]]), S.map([[350, 640], [366, 628], [380, 668]]), S.map([[380, 668], [400, 636], [420, 650]]), S.map([[420, 650], [430, 626], [444, 596]])), { w: 5.5 });
  pen.stroke("haunchL", S.map([[296, 742], [334, 800], [322, 880]]), { w: 6.5 });
  pen.stroke("haunchR", S.map([[520, 748], [498, 806], [512, 872]]), { w: 6.5 });
  for (const [id, x] of [["footL", 262], ["footR", 552]]) {
    const foot = ellipse(x, 896, 58, 23, -2.6, 1.03);
    pen.clear(foot, pen.reveal(id)); pen.stroke(id, foot, { w: 8 });
    [-16, 6].forEach((dx) => pen.stroke("toes", [[x + dx, 890], [x + dx - 3, 908]], { w: 5 }));
  }
}

function drawLeg(pen, id, shoulder, paw, sag) {
  const reachAngle = Math.atan2(paw[1] - shoulder[1], paw[0] - shoulder[0]);
  const elbow = [(shoulder[0] + paw[0]) / 2 - Math.sin(reachAngle) * sag, (shoulder[1] + paw[1]) / 2 + Math.cos(reachAngle) * sag];
  const mid = [shoulder, elbow, paw];
  const outline = tube(mid, [34, 30, 31]);
  // The filled part starts round, so the leg grows out of the chest without a cut edge.
  const filled = [...outline, ...ellipse(...shoulder, 34, 34, reachAngle + Math.PI / 2, 0.5, 10)];
  pen.clear(filled, pen.reveal(id));
  const line = spline(mid, 8), sock = ellipse(paw[0], paw[1], 43, 43);
  pen.hatch(id + "Fur", filled, { ...FUR, angle: -1.0, without: [sock], anchor: paw, turn: reachAngle - Math.PI / 2 });
  const [x, y] = line[9], n = reachAngle + Math.PI / 2;
  pen.stroke(id + "Stripe", [[x - Math.cos(n) * 20, y - Math.sin(n) * 20], [x + 5, y + 2], [x + Math.cos(n) * 20, y + Math.sin(n) * 20]], STRIPE);
  pen.stroke(id, outline, { w: 9 });
  for (const side of [-10, 10]) {
    const at = (along) => [paw[0] + Math.cos(reachAngle) * along + Math.cos(n) * side, paw[1] + Math.sin(reachAngle) * along + Math.sin(n) * side];
    pen.stroke("toes", [at(10), at(28)], { w: 5.5 });
  }
}

function eyeShape(P, S, side) {
  const [cx, cy] = S.face(side * 74, -12), rx = 41 * S.squeeze(side * 70) ** 0.7, ry = 47;
  const closed = P.lid > 0.86, lidY = -ry + P.lid * ry * 1.75;
  const pts = Array.from({ length: 41 }, (_, i) => {
    const a = -2.4 + (i / 40) * Math.PI * 2.06, y = Math.sin(a) * ry;
    return [cx + Math.cos(a) * rx, cy + (y < lidY ? lidY + (y - lidY) * 0.1 : y)];
  });
  return { cx, cy, rx, ry, closed, lidY, world: S.world(pts) };
}

function drawEye(pen, P, S, side, gaze) {
  const eye = eyeShape(P, S, side), id = side < 0 ? "eyeL" : "eyeR";
  if (eye.closed) {
    pen.stroke(id, S.world(spline([[eye.cx - eye.rx, eye.cy + 10], [eye.cx - eye.rx * 0.5, eye.cy + 25], [eye.cx + eye.rx * 0.5, eye.cy + 25], [eye.cx + eye.rx, eye.cy + 10]])), { w: 9 });
    return;
  }
  const { ctx } = pen, px = eye.cx + gaze[0] * eye.rx * 0.42, py = eye.cy + 2 + gaze[1] * 14 + P.lid * 7, wide = 21 * S.squeeze(side * 70) ** 0.5;
  ctx.save(); ctx.clip(polyPath(eye.world));
  pen.blob("pupil" + id, S.world(ellipse(px, py, wide, 29).slice(1)));
  if (pen.reveal("pupil" + id) > 0.7) {
    const [hx, hy] = S.world([[px - 7, py - 12]])[0], [gx, gy] = S.world([[px + 7, py + 14]])[0];
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.arc(hx, hy, 8.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(gx, gy, 3.4, 0, 7); ctx.fill();
  }
  ctx.restore();
  pen.stroke(id, eye.world, { w: 6.5, amount: 1.1 });
  if (P.lid > 0.1) pen.stroke(id, S.world([[eye.cx - eye.rx * 1.08, eye.cy + eye.lidY - 1], [eye.cx, eye.cy + eye.lidY - 3], [eye.cx + eye.rx * 1.08, eye.cy + eye.lidY + 1]]), { w: 9 });
}

function drawHead(pen, P, S) {
  const e = P.ears, t = P.turn * 13, narrow = 1 - Math.max(0, P.turn) * 0.16;
  const ear = (side) => {
    const k = side > 0 ? narrow : 1, tip = [side * (136 + e * 34) * k + t, -212 + e * 40];
    return { inner: [side * 58 * k + t, -122], tip, outer: [side * 154, -92], bulge: [side * (155 + e * 14) * k + t * 0.6, -152 + e * 14] };
  };
  const L = ear(-1), R = ear(1), m = P.turn * 7;
  const outline = S.world(corners([L.inner, [(L.inner[0] + L.tip[0]) / 2 - 6, -174 + e * 20], L.tip], [L.tip, L.bulge, L.outer], [L.outer, [-178, -50], [-188, -4]],
    [[-188, -4], [-190, 22], [-203, 42]], [[-203, 42], [-176, 70], [-112, 110], [m, 126], [112 + m, 110], [176 + m, 70], [203, 42]],
    [[203, 42], [190 + m, 22], [188 + m, -4], [178 + m, -50], R.outer], [R.outer, R.bulge, R.tip], [R.tip, [(R.inner[0] + R.tip[0]) / 2 + 6, -174 + e * 20], R.inner], [R.inner, [t, -130], L.inner, [L.inner[0] - 12, -138]]));
  pen.clear(outline, pen.reveal("head"));
  const inEar = (E, side) => S.world([[lerp(E.inner[0], E.tip[0], 0.3) + side * 12, -132 + e * 8], [lerp(E.inner[0], E.tip[0], 0.86), lerp(-122, E.tip[1], 0.8)], [lerp(E.outer[0], E.tip[0], 0.4), -106 + e * 8]]);
  const earL = inEar(L, -1), earR = inEar(R, 1);
  const [mx, my] = S.face(0, 66), muzzle = S.world(ellipse(mx, my, 80 * S.squeeze(0) ** 0.5, 47));
  const eyes = [-1, 1].map((side) => eyeShape({ ...P, lid: Math.min(P.lid, 0.6) }, S, side).world);
  pen.hatch("headFur", outline, { ...FUR, angle: -0.8, without: [muzzle, ...eyes, earL, earR], anchor: S.head, turn: P.tilt });
  [[-34, -122, -26, -72], [0, -128, 0, -62], [34, -122, 26, -72]].forEach(([x0, y0, x1, y1], i) =>
    pen.stroke("brow" + i, S.world([S.face(x0, y0), S.face((x0 + x1) / 2, (y0 + y1) / 2), S.face(x1, y1)]), STRIPE));
  [[-1, 0], [-1, 1], [1, 0], [1, 1]].forEach(([side, row]) => {
    if (side > 0 && P.turn > 0.45) return;
    pen.stroke("cheek" + side + row, S.world([S.face(side * 172, 14 + row * 27), S.face(side * 142, 22 + row * 22), S.face(side * 124, 26 + row * 20)]), { ...STRIPE, w: 13 });
  });
  pen.stroke("head", outline, { w: 10 });
  pen.stroke("earL", earL, { w: 5.5 }); pen.stroke("earR", earR, { w: 5.5 });

  const target = [P.glass.x + Math.sin(P.glass.turn) * 80, P.glass.y - Math.cos(P.glass.turn) * 80];
  const far = dist(target, S.head), gaze = [((target[0] - S.head[0]) / far) * P.watch, ((target[1] - S.head[1]) / far) * P.watch];
  drawEye(pen, P, S, -1, gaze); drawEye(pen, P, S, 1, gaze);

  const [nx, ny] = S.face(0, 42), q = S.squeeze(0) ** 0.5;
  const nose = S.world([[nx - 15 * q, ny - 8], [nx, ny - 10], [nx + 15 * q, ny - 8], [nx + 2, ny + 8], [nx - 15 * q, ny - 8], [nx + 5, ny - 5], [nx, ny + 3]]);
  pen.stroke("nose", nose, { w: 9, amount: 0.8 });
  const up = P.smile * 13, wide = (34 + P.smile * 13) * q;
  pen.stroke("mouth", S.world(corners([[nx - wide, ny + 24 - up], [nx - wide * 0.55, ny + 37], [nx - 4, ny + 32], [nx, ny + 10]], [[nx, ny + 10], [nx + 4, ny + 32], [nx + wide * 0.55, ny + 37], [nx + wide, ny + 24 - up * 1.5]])), { w: 7 });
  for (const side of [-1, 1]) [-1, 0, 1].forEach((row) => {
    const from = S.face(side * 84, 58 + row * 13), long = 118 * (side > 0 ? 1 - P.turn * 0.35 : 1 - P.turn * 0.1);
    pen.stroke("whisker" + side + row, S.world(spline([from, [from[0] + side * long * 0.5, from[1] + row * 9 - 7], [from[0] + side * long, from[1] + row * 23 - 2 - P.smile * 8]])), { w: 4.5, amount: 2 });
  });
}

function drawGlass(pen, P, t) {
  const g = P.glass, c = Math.cos(g.turn), s = Math.sin(g.turn);
  const world = (pts) => pts.map(([x, y]) => [g.x + x * c - y * s, g.y + x * s + y * c]);
  const { h, top, bottom } = GLASS;
  const inside = world([[-bottom + 5, -9], [-top + 7, -h], [top - 7, -h], [bottom - 5, -9]]);
  // Water keeps a level surface while the glass turns around it.
  const slosh = Math.sin(clamp((t - 2.5) / 0.5) * Math.PI * 4) * 5 * (t > 2.5 && t < 3) + Math.sin(clamp((t - 3.05) / 0.35) * Math.PI * 3) * 7 * (t > 3.05 && t < 3.4);
  const level = key(t, [[3.44, g.y - lerp(104, 70, clamp(g.turn))], [3.9, g.y + 30]]);
  const under = [];
  inside.forEach((p, i) => {
    const q = inside[(i + 1) % inside.length], lp = level + slosh * Math.sign(p[0] - g.x), lq = level + slosh * Math.sign(q[0] - g.x);
    if (p[1] > lp) under.push(p);
    if (p[1] > lp !== q[1] > lq) { const k = (lp - p[1]) / (q[1] - p[1] - lq + lp); under.push([lerp(p[0], q[0], k), lerp(p[1], q[1], k)]); }
  });
  if (under.length > 2 && t < 3.86) {
    pen.hatch("water", under, { color: INK.blue, angle: -0.35, gap: 13, w: 14, alpha: 0.6, loose: 2, anchor: [g.x, g.y] });
    const surface = [...under].sort((p, q) => p[1] - q[1]).slice(0, 2).sort((p, q) => p[0] - q[0]);
    pen.stroke("waterTop", [surface[0], [(surface[0][0] + surface[1][0]) / 2, (surface[0][1] + surface[1][1]) / 2 + 5], surface[1]], { w: 6, color: INK.blue });
  }
  pen.stroke("glass", world(corners([[-top, -h], [-bottom, -5]], [[-bottom, -5], [-20, 2], [20, 2], [bottom, -5]], [[bottom, -5], [top, -h]])), { w: 8.5, amount: 1.2 });
  pen.stroke("rim", world(ellipse(0, -h, top, 11, -2.8, 1.05)), { w: 6.5, amount: 1 });
  pen.stroke("shine", world([[-top + 21, -h + 34], [-bottom + 17, -52]]), { w: 4.5, alpha: 0.6 });
}

// Falling water, landing and the marker's own comments.
function drawAccident(pen, P, t) {
  const floor = TABLE.floor, blue = { color: INK.blue, amount: 1 };
  const rim = (at, across, along = 0) => { const g = glassPose(at), r = GLASS.h + along; return [g.x + Math.sin(g.turn) * r + Math.cos(g.turn) * across, g.y - Math.cos(g.turn) * r + Math.sin(g.turn) * across]; };
  if (t > 3.44 && t < 4.0) {
    // One readable tongue of water ahead of the rim, then loose drops around it.
    const run = clamp((t - 3.44) / 0.3), dry = clamp((t - 3.86) / 0.14), low = rim(t, 46, -4), high = rim(t, lerp(-10, 34, dry), -4);
    const end = [low[0] + 26 + 34 * run, Math.min(floor - 6, low[1] + 40 + 190 * run)];
    const lick = Math.sin(t * 40) * 7;
    const tongue = spline([high, [lerp(high[0], end[0], 0.75) + 16, lerp(high[1], end[1], 0.2)], [end[0] + 22 + lick, lerp(high[1], end[1], 0.6)], end, [end[0] - 24 + lick, lerp(low[1], end[1], 0.62)], [low[0] + 4, low[1] + 10]]);
    if (t < 3.95) {
      pen.hatch("pour", tongue, { ...blue, angle: 1.35, gap: 12, w: 13, alpha: 0.62, loose: 2, anchor: end });
      pen.stroke("pourEdge", tongue, { ...blue, w: 6.5 });
    }
    for (let i = 0; i < 9; i++) {
      const te = 3.46 + i * 0.03, u = t - te; if (u < 0) continue;
      const from = rim(te, 20), vx = -30 + hash("vx", i) * 250, vy = -330 + hash("vy", i) * 330;
      const at = [Math.min(1050, from[0] + vx * u), from[1] + vy * u + 1700 * u * u]; if (at[1] > floor - 8) continue;
      const v = [vx, vy + 3400 * u], speed = Math.hypot(...v) || 1, len = 16 + speed * 0.012;
      pen.stroke("drop" + i, [[at[0] - (v[0] / speed) * len, at[1] - (v[1] / speed) * len], at], { ...blue, w: 9 + hash("dw", i) * 5, alpha: 0.8 });
    }
  }
  const hit = t - 3.92;
  if (hit >= 0) {
    const k = EASES.out(clamp(hit / 0.4)), pool = ellipse(888, floor + 6, 40 + 92 * k, 8 + 11 * k, -2.9, 1.04);
    pen.hatch("pool", pool, { color: INK.blue, angle: -0.12, gap: 9, w: 11, alpha: 0.5, loose: 3, anchor: [888, floor] });
    pen.stroke("poolLine", pool, { ...blue, w: 6 });
    if (hit < 0.42) for (let i = 0; i < 16; i++) {
      const a = -Math.PI * (0.04 + 0.92 * ((i + hash("sa", i) * 0.8) / 16)), r = 0.6 + 0.8 * hash("sp", i), out = EASES.out(clamp(hit / 0.36));
      const x = 900 + Math.cos(a) * (105 + 110 * out * r), y = floor - 6 + Math.sin(a) * (30 + 190 * out * r) + 620 * hit * hit;
      const overGlass = Math.abs(x - 915) < 98 && y > floor - 112;
      if (y > floor - 2 || x > 1052 || overGlass) continue;
      const len = 24 * (1 - hit / 0.5);
      pen.stroke("splash" + i, [[x, y], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { ...blue, w: 8 + 5 * hash("sw", i), alpha: 0.85 });
    }
    if (hit < 0.24) for (let i = 0; i < 5; i++) {
      const a = -Math.PI * (0.22 + 0.14 * i), r0 = 118 + hit * 90, long = 34 + (i % 2) * 14;
      pen.stroke("bang" + i, [[905 + Math.cos(a) * r0, floor - 46 + Math.sin(a) * r0 * 0.85], [905 + Math.cos(a) * (r0 + long), floor - 46 + Math.sin(a) * (r0 + long) * 0.85]], { w: 8 });
    }
  }
  const note = (id, from, to, pts, w) => { if (t > from) pen.stroke(id, partial(pts, clamp((t - from) / (to - from))), { w }); };
  note("noteBang", 3.52, 3.62, [[908, 560], [901, 662]], 17);
  note("noteDot", 3.65, 3.68, [[897, 697], [899, 702]], 19);
}
function partial(pts, k) {
  const all = resample(pts, 6);
  return all.slice(0, Math.max(2, Math.round(all.length * k)));
}

function drawScene(pen, P, t) {
  const S = catShape(P);
  drawTableBack(pen);
  drawTable(pen);
  drawTail(pen, P);
  drawBody(pen, P, S);
  drawLeg(pen, "legStill", S.bend(352, 690), [350, 884], 0);
  const lifted = clamp(P.reach);
  drawLeg(pen, "legPush", S.bend(lerp(446, 462, lifted), lerp(690, 660, lifted)), P.paw, 26 * lifted);
  drawHead(pen, P, S);
  drawGlass(pen, P, t);
  drawAccident(pen, P, t);
}
