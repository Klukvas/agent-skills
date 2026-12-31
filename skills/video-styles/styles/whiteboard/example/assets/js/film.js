// Puts it together: who draws which stroke when, the eraser, and the final composite.
const LENGTH = 6, POSE_FPS = 15, BOIL_FPS = 7.5, SHUTTER = 0.007;

// Draw clock: negative before the loop point, so one schedule runs from 5.4 s through the loop into 0.7 s.
const DRAW_JOBS = [
  { pen: "black", from: -0.58, to: -0.02, ids: ["head", "eyeL", "pupileyeL", "eyeR", "pupileyeR", "nose", "mouth", "body", "legStill", "legPush", "haunchL", "footL", "haunchR", "footR", "tail", "tableFront"] },
  { pen: "black", from: -0.02, to: 0.44, ids: ["tableBack", "glass", "rim", "shine", "earR", "earL", "whisker-1-1", "whisker-10", "whisker-11", "whisker1-1", "whisker10", "whisker11", "bib", "toes", "tableUnder", "legL", "floor", "legR", "grain"] },
  { pen: "orange", from: -0.4, to: 0.3, ids: ["headFur", "brow0", "brow1", "brow2", "cheek10", "cheek11", "cheek-10", "cheek-11", "bodyFur", "legPushFur", "legPushStripe", "legStillFur", "legStillStripe", "backStripe0", "backStripe1", "backStripe2", "tailFur", "tailStripe16", "tailStripe24", "tailStripe32"] },
  { pen: "blue", from: 0.52, to: 0.72, ids: ["waterTop", "water"] },
];
// How each hand comes and goes: [clock, x, y] before and after its work.
const HANDS = {
  black: { enter: [-0.68, 1040, 1500], leave: [0.55, 1020, 1560] },
  orange: { enter: [-0.52, 60, 1500], leave: [0.46, 60, 1520], mirror: true },
  blue: { enter: [0.42, 1080, 1480], leave: [0.88, 1080, 1520] },
};
const ERASER_PATH = [[4.96, 900, 1620], [5.08, 868, 1290], [5.13, 868, 1290], [5.2, 985, 300], [5.285, 78, 308], [5.31, 78, 590], [5.385, 985, 600], [5.41, 985, 880], [5.485, 78, 888], [5.5, 78, 1072], [5.58, 985, 1068], [5.63, 868, 1290], [5.67, 868, 1290], [5.8, 900, 1640]];
const WIPE = { from: 5.2, to: 5.58 };

const drawClock = (t) => (t > 5 ? t - LENGTH : t);

function planStrokes(measured) {
  const plan = {}, order = { black: [], orange: [], blue: [] };
  for (const job of DRAW_JOBS) {
    const ids = job.ids.filter((id) => measured[id]);
    const cost = ids.map((id, i) => {
      const travel = i ? dist(measured[ids[i - 1]].last, measured[id].first) * 0.35 : 0;
      return [travel, measured[id].length];
    });
    const total = cost.flat().reduce((a, b) => a + b, 0);
    let at = job.from;
    ids.forEach((id, i) => {
      const start = at + (cost[i][0] / total) * (job.to - job.from), end = start + (cost[i][1] / total) * (job.to - job.from);
      plan[id] = [start, end]; order[job.pen].push(id); at = end;
    });
  }
  return { plan, order };
}

function handAt(pen, clock, schedule, trace) {
  const { enter, leave, mirror } = HANDS[pen], ids = schedule.order[pen], { plan } = schedule;
  if (clock < enter[0] || clock > leave[0]) return null;
  let before = { t: enter[0], p: [enter[1], enter[2]] };
  for (const id of ids) {
    const [a, b] = plan[id], mark = trace[id];
    if (!mark) continue;
    if (clock < a) return travel(before, { t: a, p: mark.first }, clock, mirror);
    if (clock <= b) return { p: mark.tip, lift: 0, mirror };
    before = { t: b, p: mark.last };
  }
  return travel(before, { t: leave[0], p: [leave[1], leave[2]] }, clock, mirror);
}
function travel(a, b, clock, mirror) {
  const k = EASES.inOut(clamp((clock - a.t) / Math.max(1e-6, b.t - a.t)));
  return { p: [lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k)], lift: 34 * Math.sin(Math.PI * k), mirror };
}

function eraserAt(t) {
  if (t <= ERASER_PATH[0][0] || t >= ERASER_PATH[ERASER_PATH.length - 1][0]) return null;
  const i = ERASER_PATH.findIndex(([at]) => at > t), a = ERASER_PATH[i - 1], b = ERASER_PATH[i];
  const u = (t - a[0]) / (b[0] - a[0]), k = lerp(u, u * u * (3 - 2 * u), 0.25);
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

// Felt lanes take different amounts of ink, so the wipe leaves faint streaks.
function wipe(ctx, t) {
  if (t <= WIPE.from) return;
  const end = Math.min(t, WIPE.to), path = [];
  for (let at = WIPE.from; at < end; at += 0.008) path.push(eraserAt(at));
  path.push(eraserAt(end));
  ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.lineCap = "square"; ctx.lineJoin = "bevel";
  for (let lane = 0; lane < 14; lane++) {
    ctx.globalAlpha = 0.86 + 0.13 * hash("lane", lane); ctx.lineWidth = 29;
    ctx.beginPath();
    path.forEach(([x, y], i) => { const ly = y - 164 + lane * 25; i ? ctx.lineTo(x, ly) : ctx.moveTo(x, ly); });
    ctx.stroke();
  }
  ctx.restore();
}

function createFilm(canvas) {
  const ctx = canvas.getContext("2d");
  const board = paintBoard(), gloss = paintGloss(), grain = paintGrain(), tray = paintTray(), lip = paintTrayLip();
  const hands = { black: paintMarkerHand("#24272d"), orange: paintMarkerHand(INK.orange), blue: paintMarkerHand(INK.blue) };
  const eraserHand = paintEraserHand();
  const [ink, inkCtx] = layer(), [haze, hazeCtx] = layer();
  const measure = createPen(layer(8, 8)[1], 0, () => 1);
  drawScene(measure, pose(0), 0);
  const schedule = planStrokes(measure.trace);

  const freshInk = () => { inkCtx.setTransform(1, 0, 0, 1, 0, 0); inkCtx.globalAlpha = 1; inkCtx.globalCompositeOperation = "source-over"; inkCtx.clearRect(0, 0, W, H); };
  const layInk = (alpha) => {
    inkCtx.save(); inkCtx.globalCompositeOperation = "destination-out"; inkCtx.drawImage(grain, 0, 0); inkCtx.restore();
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = alpha; ctx.drawImage(ink, 0, 0); ctx.restore();
  };

  return function drawFrame(time) {
    const t = clamp(time, 0, LENGTH - 1 / 60), frame = Math.floor(t * 30 + 0.01);
    const poseTime = Math.floor((frame * POSE_FPS) / 30) / POSE_FPS, boil = Math.floor((frame * BOIL_FPS) / 30);
    const clock = drawClock(t), redrawing = t > 5, trace = {};
    ctx.drawImage(board, 0, 0);

    if (t < 5.95 && t > 1 || !redrawing) {
      freshInk();
      const reveal = redrawing ? () => 1 : (id) => { const slot = schedule.plan[id]; return slot ? clamp((clock - slot[0]) / (slot[1] - slot[0])) : 1; };
      const pen = createPen(inkCtx, boil, reveal);
      drawScene(pen, pose(poseTime), poseTime);
      if (!redrawing) Object.assign(trace, pen.trace);
      wipe(inkCtx, t);
      layInk(1 - clamp((t - 5.6) / 0.35));
    }
    if (redrawing) {
      freshInk();
      const pen = createPen(inkCtx, boil, (id) => { const slot = schedule.plan[id]; return slot ? clamp((clock - slot[0]) / (slot[1] - slot[0])) : 0; });
      // The new drawing is the first pose of the loop.
      drawScene(pen, pose(0), 0);
      Object.assign(trace, pen.trace);
      layInk(1);
    }
    ctx.drawImage(gloss, 0, 0);
    ctx.drawImage(tray, 0, 0);
    const holding = t > 5.1 && t < 5.65;
    if (!holding) paintTrayEraser(ctx);
    ctx.drawImage(lip, 0, 0);

    for (const name of ["orange", "blue", "black"]) {
      const hand = handAt(name, clock, schedule, trace);
      if (!hand) continue;
      const sway = clamp((hand.p[1] - 600) / 900, -0.5, 0.5) * -0.3;
      placeSprite(ctx, hands[name], hand.p[0], hand.p[1], { turn: sway, lift: hand.lift, mirror: hand.mirror });
    }
    // Real shutter blur for the fast wipe: equal samples averaged inside one exposure.
    if (eraserAt(t)) {
      const samples = t > WIPE.from && t < WIPE.to ? 9 : 1;
      hazeCtx.clearRect(0, 0, W, H); hazeCtx.globalCompositeOperation = "lighter";
      for (let i = 0; i < samples; i++) {
        const at = eraserAt(t - (i / samples) * SHUTTER); if (!at) continue;
        hazeCtx.globalAlpha = 1 / samples;
        placeSprite(hazeCtx, eraserHand, at[0], at[1], { turn: -0.04 + (at[1] - 600) * -0.0002 });
      }
      ctx.drawImage(haze, 0, 0);
    }
  };
}
