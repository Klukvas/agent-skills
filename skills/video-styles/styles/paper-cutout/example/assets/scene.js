/* The cat, the glass and the fall. Everything is a function of the drawing number. */
window.PaperScene = (() => {
  const { lay, place, shadow, key, makeCanvas, rng } = Paper;
  const W = 1080, H = 1350, DRAWINGS = 12, LENGTH = 6;
  const RAD = Math.PI / 180;
  const WARM = "72,20,16"; // shadow colour on orange paper
  const HIP = { x: 380, y: 946 }, TABLE_Y = 952;
  const ARM = { upper: 146, fore: 146 };
  const GRAVITY = 3700, FALL_START = 3.6;
  const GLASS_X = [[2.6, 676], [2.78, 718, "out"], [3.02, 718], [3.2, 774, "out"]];

  /* ---------- performance ---------- */

  const TRACKS = {
    lid: [[0.48, 0], [0.58, 1, "in"], [0.67, 1], [0.84, 0, "out"], [1.4, 0], [1.5, 0.75], [1.68, 0, "out"], [4.52, 0], [4.62, 0.95], [4.78, 0.17, "out"], [5.3, 0.17], [5.42, 1], [5.64, 0, "out"]],
    lowLid: [[4.6, 0], [4.8, 0.27, "out"], [5.25, 0.27], [5.45, 0]],
    gazeX: [[1.18, 0], [1.3, 1, "out"], [4.6, 1], [4.7, 0, "out"]],
    gazeY: [[1.18, 0], [1.3, 0.55, "out"], [3.44, 0.55], [3.8, 1, "in"], [4.6, 1], [4.7, -0.2, "out"], [5.25, -0.2], [5.42, 0]],
    turn: [[1.36, 0], [1.44, -0.12], [1.76, 1, "back"], [3.4, 1], [3.6, 1.12], [4.46, 1.1], [4.76, 0.1, "back"], [5.3, 0.1], [5.6, 0]],
    nod: [[1.4, 0], [1.76, 0.35], [3.42, 0.35], [3.7, 1], [4.46, 1.15], [4.76, -0.12, "back"], [5.3, -0.12], [5.62, 0]],
    headTilt: [[1.38, 0], [1.76, 5, "back"], [2.3, 5], [2.62, 9], [3.42, 8], [3.6, 11], [4.18, 15], [4.46, 20], [4.76, -7, "back"], [5.26, -7], [5.6, 1], [5.8, 0]],
    headX: [[1.4, 0], [1.76, 12], [4.0, 14], [4.44, 74], [4.76, 10, "back"], [5.26, 10], [5.6, 0]],
    headY: [[1.36, 0], [1.46, -6], [1.76, 4], [4.0, 6], [4.44, 46], [4.76, 0, "back"], [5.6, 0]],
    headLift: [[1.36, 16], [1.55, 30], [1.8, 16], [4.0, 16], [4.3, 38], [4.5, 30], [4.8, 18], [5.26, 18], [5.42, 32], [5.7, 16]],
    lean: [[2.12, 0], [2.24, -1.5], [2.6, 3.5], [2.8, 5], [3.02, 4.2], [3.22, 7.5], [3.7, 4.5], [4.0, 5], [4.42, 11.5], [4.8, 4.5, "back"], [5.28, 4.5], [5.66, 0]],
    armLift: [[2.2, 8], [2.4, 34], [3.4, 30], [3.7, 30], [4.2, 10], [5.18, 10], [5.36, 30], [5.7, 8]],
    tail: [[0.1, 0], [0.4, 15], [0.72, -9], [1.05, 0], [1.6, 0], [1.95, 9], [2.5, -5], [3.3, 11], [3.62, -13], [4.1, -13], [4.6, 7], [4.95, 15], [5.3, 3], [5.62, -5], [5.88, 0]],
    glassTilt: [[2.6, 0], [2.7, 2.5, "out"], [2.86, 0], [3.04, 0], [3.16, 5, "out"], [3.3, 2], [3.4, 6], [3.6, 58, "in"], [4.1, 215, "linear"]],
    glassFold: [[5.32, 0], [5.54, 1.07, "out"], [5.66, 0.98], [5.76, 1]],
    waterFill: [[5.48, 0], [5.74, 1.05, "out"], [5.86, 1]],
  };

  const at = (name, t) => key(TRACKS[name], t);
  const glassX = (t) => (t > 5 ? 676 : key(GLASS_X, t));
  const touchX = (t) => glassX(t) - 63 - 34; // paw centre when its toes rest on the vellum

  /* The paw rides on the glass track while it pushes, so contact cannot drift. */
  function pawAt(t) {
    const rest = { x: 438, y: 929 }, plant = { x: 628, y: 918 };
    const path = (keysX, keysY) => ({ x: key(keysX, t), y: key(keysY, t) });
    if (t < 2.6) return path([[2.18, rest.x], [2.3, rest.x - 6], [2.52, 578], [2.6, 603]], [[2.18, rest.y], [2.42, 806], [2.52, 776], [2.6, 792]]);
    if (t < 2.82) return { x: touchX(t), y: 792 };
    if (t < 3.02) return path([[2.82, touchX(2.82)], [2.92, touchX(2.82) - 44], [3.02, touchX(3.02)]], [[2.82, 792], [2.92, 772], [3.02, 788]]);
    if (t < 3.44) return { x: touchX(t) + key([[3.3, 0], [3.44, 12]], t), y: 788 };
    if (t < 5.18) return path([[3.44, touchX(3.4) + 12], [3.66, touchX(3.4) - 14], [3.96, touchX(3.4) - 34], [4.24, plant.x]], [[3.44, 788], [3.66, 770], [3.96, 790], [4.24, plant.y, "in"]]);
    return path([[5.18, plant.x], [5.4, 540], [5.68, rest.x]], [[5.18, plant.y], [5.36, 850], [5.68, rest.y]]);
  }

  /* ---------- puppet ---------- */

  function rotateAbout(point, pivot, degrees) {
    const c = Math.cos(degrees * RAD), s = Math.sin(degrees * RAD), dx = point.x - pivot.x, dy = point.y - pivot.y;
    return { x: pivot.x + dx * c - dy * s, y: pivot.y + dx * s + dy * c };
  }

  function withPose(ctx, x, y, degrees, draw, sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(degrees * RAD);
    ctx.scale(sx, sy);
    draw();
    ctx.restore();
  }

  function drawArm(ctx, set, shoulder, hand, lift, onto) {
    const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y;
    const reach = Math.min(Math.hypot(dx, dy), ARM.upper + ARM.fore - 1), aim = Math.atan2(dy, dx);
    const bend = Math.acos((ARM.upper ** 2 + reach ** 2 - ARM.fore ** 2) / (2 * ARM.upper * reach));
    const upper = aim + bend, elbow = { x: shoulder.x + Math.cos(upper) * ARM.upper, y: shoulder.y + Math.sin(upper) * ARM.upper };
    const fore = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
    const opts = { tint: WARM, onto };
    withPose(ctx, shoulder.x, shoulder.y, upper / RAD - 90, () => lay(ctx, set.upper, lift * 0.7, opts));
    withPose(ctx, elbow.x, elbow.y, fore / RAD - 90, () => {
      lay(ctx, set.fore, lift, opts);
      lay(ctx, set.band, 4, { tint: WARM, onto: true });
      lay(ctx, set.mitt, 6, { tint: WARM, onto: true });
      set.toes.forEach((toe) => place(ctx, toe));
    });
    [shoulder, elbow].forEach((p) => withPose(ctx, p.x, p.y, 0, () => lay(ctx, set.pin, 4, { tint: WARM, onto: true })));
  }

  function drawTail(ctx, set, t) {
    const base = [100, 113, 157, 187, 211]; // 0 hangs down, 90 points left
    let x = 256, y = 916;
    const joints = base.map((angle, i) => {
      const swing = at("tail", Math.max(0, t - i * 0.05)) * (i * 0.42 + 0.1);
      const joint = { x, y, angle: angle + swing };
      x -= Math.sin(joint.angle * RAD) * 57;
      y += Math.cos(joint.angle * RAD) * 57;
      return joint;
    });
    joints.map((joint, i) => ({ joint, i })).reverse().forEach(({ joint, i }) =>
      withPose(ctx, joint.x, joint.y, joint.angle, () => lay(ctx, set.tail[i], 7, { tint: WARM, onto: true })));
  }

  function drawEye(ctx, set, side, t) {
    const turn = at("turn", t), nod = at("nod", t), lid = at("lid", t), low = at("lowLid", t);
    const narrow = 1 - Math.max(0, turn * side) * 0.13;
    withPose(ctx, side * 74 + turn * 24, -8 + nod * 14, 0, () => {
      ctx.save();
      ctx.clip(set.eyeHole);
      place(ctx, set.eyeball);
      withPose(ctx, at("gazeX", t) * 15, 1 + at("gazeY", t) * 14, 0, () => {
        lay(ctx, set.pupil, 5, { onto: true });
        ctx.translate(-8, -12);
        place(ctx, set.glint);
      });
      if (lid > 0.01) withPose(ctx, 0, -50 + lid * 96, side * (lid < 0.6 ? 5 : 0), () => lay(ctx, set.lid, 7, { tint: WARM, onto: true }));
      if (low > 0.01) withPose(ctx, 0, 50 - low * 60, 180, () => lay(ctx, set.cheekLid, 5, { tint: WARM, onto: true }));
      if (lid > 0.7) withPose(ctx, 0, lid * 12, 0, () => lay(ctx, set.lash, 2, { tint: WARM, onto: true })); // a shut eye needs its own line
      const sheet = new Path2D();
      sheet.rect(-120, -120, 240, 240);
      sheet.addPath(set.eyeHole);
      shadow(ctx, (c) => c.fill(sheet, "evenodd"), 9, { onto: true, tint: "30,24,30", power: 0.9 });
      ctx.restore();
      ctx.strokeStyle = "#ffc48c";
      ctx.lineWidth = 2.6;
      ctx.stroke(set.eyeHole);
    }, narrow, 1);
  }

  function drawHead(ctx, set, t, neck, jitter) {
    const turn = at("turn", t), nod = at("nod", t), opts = { tint: WARM, onto: true };
    const shift = (dx, dy, draw) => withPose(ctx, dx, dy, 0, draw);
    withPose(ctx, neck.x, neck.y, at("headTilt", t) + at("lean", t) * 0.35 + jitter, () => {
      ctx.translate(0, -122);
      shift(-turn * 7, -nod * 5, () => [0, 1].forEach((i) => {
        lay(ctx, set.ears[i], 10, opts);
        shift(turn * 4, 3, () => lay(ctx, set.earsIn[i], 4, opts));
      }));
      shift(turn * 3, 0, () => set.cheeks.forEach((c) => lay(ctx, c, 9, opts)));
      lay(ctx, set.head, at("headLift", t), opts);
      shift(turn * 15, nod * 9, () => set.brow.forEach((s) => lay(ctx, s, 4, opts)));
      shift(turn * 5, nod * 5, () => set.cheekStripes.forEach((s) => lay(ctx, s, 4, opts)));
      drawEye(ctx, set, -1, t);
      drawEye(ctx, set, 1, t);
      shift(turn * 33, nod * 16, () => {
        lay(ctx, set.muzzle, 9, opts);
        lay(ctx, t > 4.62 && t < 5.4 ? set.smile : set.mouth, 2, opts);
        lay(ctx, set.nose, 7, opts);
      });
      shift(turn * 27, nod * 14, () => set.whiskers.forEach((w) => lay(ctx, w, 9, { tint: WARM, onto: true, power: 0.55 })));
    });
  }

  /* ---------- glass and water ---------- */

  function glassPose(t) {
    if (t > 5) return { x: 676, y: TABLE_Y, tilt: 0, fold: at("glassFold", t), pivot: 0 };
    const free = Math.max(0, t - FALL_START), pivot = t > 2.6 ? 26 : 0;
    return { x: glassX(t) + free * -70, y: TABLE_Y + 0.5 * GRAVITY * free * free, tilt: at("glassTilt", t), fold: 1, pivot };
  }

  function drawGlass(ctx, set, t) {
    const g = glassPose(t);
    if (g.fold < 0.02 || g.y > 1650) return;
    withPose(ctx, g.x + g.pivot, g.y, g.tilt, () => {
      ctx.translate(-g.pivot, 0);
      const height = 12 + Math.max(0, t - 3.4) * 70 * (t < 5 ? 1 : 0);
      shadow(ctx, (c) => place(c, set.glass), height, { onto: true, power: 0.9 });
      place(ctx, set.glass);
      const level = t > 5 ? at("waterFill", t) : 1 - Math.min(1, Math.max(0, g.tilt - 24) / 70);
      if (level > 0.01) {
        ctx.save();
        ctx.clip(set.glassInner);
        withPose(ctx, 0, -8 - 136 * level, -g.tilt * 0.8, () => {
          lay(ctx, set.waterBack, 4, { onto: true, power: 0.5 });
          lay(ctx, set.water, 6, { onto: true, power: 0.7 });
        });
        ctx.restore();
      }
      place(ctx, set.glassBase);
      lay(ctx, set.glassRim, 3, { onto: true, power: 0.6 });
      place(ctx, set.glassShine);
    }, 1, g.fold);
  }

  const DROPS = (() => {
    const random = rng(77);
    return Array.from({ length: 26 }, (_, i) => ({
      born: 3.48 + i * 0.015, vx: -110 + random() * 170, vy: -170 + random() * 330, size: 0.65 + random() * 0.8, dx: random() * 44 - 12, dy: random() * 50 - 20, deep: i % 3 === 1,
    }));
  })();

  function rimAt(t) {
    const g = glassPose(t);
    return rotateAbout({ x: g.x + 60, y: g.y - 200 }, { x: g.x + g.pivot, y: g.y }, g.tilt);
  }

  function drawWater(ctx, set, t) {
    if (t > 3.46 && t < 4.3) {
      const rim = rimAt(Math.min(t, 3.72)), late = Math.max(0, t - 3.72);
      const grow = key([[3.46, 0.35], [3.68, 1.12, "out"], [4.1, 1.25]], t);
      withPose(ctx, rim.x - 52 - late * 30, rim.y + 6 + late * 420 + 0.5 * GRAVITY * late * late, key([[3.46, -30], [3.7, -8], [4.1, 12]], t), () => {
        lay(ctx, set.spillDeep, 12, { onto: true });
        ctx.translate(-10, -6);
        lay(ctx, set.spill, 14, { onto: true });
      }, grow, grow);
      DROPS.filter((d) => t > d.born).forEach((d) => {
        const start = rimAt(d.born), age = t - d.born, vy = d.vy + GRAVITY * 0.86 * age;
        const x = start.x + d.dx + d.vx * age, y = start.y + d.dy + d.vy * age + 0.43 * GRAVITY * age * age;
        withPose(ctx, x, y, -Math.atan2(d.vx, Math.abs(vy) + 60) / RAD, () => lay(ctx, d.deep ? set.dropDeep : set.drop, 16, { onto: true }), d.size, d.size);
      });
    }
    DROPS.slice(0, 7).forEach((d, i) => { // the water climbs back into the refolded glass
      const p = (t - 5.28 - i * 0.035) / 0.3;
      if (p <= 0 || p >= 1) return;
      const x = 905 + d.dx + (676 - 905 - d.dx) * p ** 1.6, y = 1290 + (770 - 1290) * p - Math.sin(p * Math.PI) * 190;
      withPose(ctx, x, y, -30 + p * -120, () => lay(ctx, d.deep ? set.dropDeep : set.drop, 18, { onto: true }), d.size, d.size);
    });
  }

  /* ---------- stage ---------- */

  function drawCat(ctx, set, t, jitter) {
    const lean = at("lean", t), opts = { tint: WARM, onto: true };
    ctx.clearRect(0, 0, W, H);
    drawTail(ctx, set, t);
    withPose(ctx, HIP.x, HIP.y, lean, () => {
      lay(ctx, set.torso, 10, opts);
      [...set.flankL, ...set.flankR].forEach((s) => lay(ctx, s, 4, opts));
      lay(ctx, set.bib, 6, opts);
      lay(ctx, set.collar, 7, opts);
      withPose(ctx, 0, -344, at("headX", t) * -0.12 - lean, () => { ctx.translate(0, 12); lay(ctx, set.tag, 6, opts); });
    });
    [-1, 1].forEach((side) => {
      withPose(ctx, HIP.x + side * 118, 878, side * -6, () => lay(ctx, set.haunch, 11, opts));
      withPose(ctx, HIP.x + side * 122, 946, 0, () => lay(ctx, set.foot, 9, opts), side, 1);
    });
    drawArm(ctx, set, rotateAbout({ x: 330, y: 642 }, HIP, lean), { x: 322, y: 929 }, 9, true);
    const neck = rotateAbout({ x: 380, y: 534 }, HIP, lean);
    drawHead(ctx, set, t, { x: neck.x + at("headX", t), y: neck.y + at("headY", t) }, jitter);
  }

  function drawSprig(ctx, set, x, y, angle, size) {
    withPose(ctx, x, y, angle, () => [[-58, set.leafLight], [52, set.leafLight], [-26, set.leaf], [24, set.leaf], [0, set.leafLight]].forEach(([a, leaf]) =>
      withPose(ctx, 0, 0, a, () => lay(ctx, leaf, 14))), size, size);
  }

  function lampOverlay() {
    const canvas = makeCanvas(W, H), ctx = canvas.getContext("2d");
    const glow = ctx.createRadialGradient(330, 260, 80, 480, 620, 1050);
    glow.addColorStop(0, "rgba(255,250,235,0.17)");
    glow.addColorStop(0.45, "rgba(255,250,235,0)");
    glow.addColorStop(1, "rgba(2,20,32,0.46)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    return canvas;
  }

  function create(canvas) {
    const main = canvas.getContext("2d"), set = PaperPieces.cutSet(), lamp = lampOverlay();
    const [stage, cat, arm] = [0, 1, 2].map(() => makeCanvas(W, H).getContext("2d"));
    set.glassInner = new Path2D("M -61 -206 L 61 -206 L 47 -5 L -47 -5 Z");
    let last = -1;

    function drawStage(t, jitter) {
      const lean = at("lean", t), whole = (layer) => (c) => c.drawImage(layer.canvas, 0, 0);
      drawCat(cat, set.cat, t, jitter);
      arm.clearRect(0, 0, W, H);
      drawArm(arm, set.cat, rotateAbout({ x: 444, y: 642 }, HIP, lean), pawAt(t), 10, true);
      stage.clearRect(0, 0, W, H);
      lay(stage, set.tableLeg, 8, { onto: true });
      lay(stage, set.tableTop, 8, { onto: true });
      lay(stage, set.tableFront, 9, { onto: true });
      lay(stage, set.tableTrim, 4, { onto: true });
      shadow(stage, whole(cat), 26, { onto: true, tint: "40,6,24" });
      stage.drawImage(cat.canvas, 0, 0);
      drawWater(stage, set, t);
      drawGlass(stage, set, t);
      shadow(stage, whole(arm), at("armLift", t), { onto: true, tint: WARM });
      stage.drawImage(arm.canvas, 0, 0);
    }

    function draw(time) {
      const drawing = Math.floor((time % LENGTH) * DRAWINGS + 1e-4);
      if (drawing === last) return;
      last = drawing;
      const t = drawing / DRAWINGS, drift = Math.sin((t / LENGTH) * Math.PI * 2);
      const moving = Math.abs(at("headTilt", t) - at("headTilt", t - 1 / DRAWINGS)) > 0.2;
      drawStage(t, moving ? (rng(drawing + 300)() - 0.5) * 0.7 : 0);
      const slide = (depth, paint) => { main.save(); main.translate(drift * depth, drift * depth * 0.3); paint(); main.restore(); };
      place(main, set.back);
      slide(-9, () => { main.translate(430, 460); lay(main, set.disc, 30); });
      slide(-7, () => lay(main, set.caves[4], 40));
      slide(-5, () => lay(main, set.caves[3], 46));
      slide(-3, () => lay(main, set.caves[2], 52));
      shadow(main, (c) => c.drawImage(stage.canvas, 0, 0), 62, { power: 0.85 });
      main.drawImage(stage.canvas, 0, 0);
      slide(5, () => lay(main, set.caves[1], 58));
      slide(7, () => { drawSprig(main, set, 128, 1262, 24, 1.3); drawSprig(main, set, 986, 1262, -26, 1); });
      slide(10, () => lay(main, set.caves[0], 60));
      main.drawImage(lamp, 0, 0);
    }

    return { draw };
  }

  return { create };
})();
