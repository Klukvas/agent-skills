// What is drawn on the sheet and when. Order of appearance: construction, outlines, details, measures, labels.
(function () {
  const A = window.Acting, S = window.CatShape, C = window.Chalk;
  const { clamp, lerp, EASE } = A;
  const { INK, line, trace, letters, write } = C;
  const ERASE = 5.18, REDRAW = 5.55, LEAD = 6 - REDRAW;
  const METRES_PER_UNIT = 0.2; // h = 1.15 units = 0.23 m, so t = sqrt(2 * 0.23 / 9.81) = 0.22 s
  const EDGE_X = S.project([A.TABLE_END, 0])[0], TOP_Y = S.ORIGIN[1] + 12, FLOOR_Y = 1258;

  window.createBlueprint = (target) => {
    const out = target.getContext("2d");
    const sheet = C.makeSheet(), tooth = C.makeTooth();
    const layer = C.canvas(), g = layer.getContext("2d");
    let t = 0;

    // Share of a line that is visible. "at" counts from the start of the drawing, which begins before the loop point.
    function show(at, length) {
      if (t >= ERASE && t < REDRAW) return { from: EASE.io(clamp((t - ERASE - Math.min(at, 1.6) * 0.06) / 0.28)), to: 1 };
      const u = t >= REDRAW ? t - REDRAW : t + LEAD;
      return { from: 0, to: EASE.io(clamp((u - at) / length)) };
    }
    const later = (at, length) => (t >= REDRAW ? { from: 0, to: 0 } : show(at + LEAD, length)); // "at" in film time
    const gone = (at, length = 0.2) => 1 - clamp((t - at) / length);
    const cut = (points) => { g.save(); g.globalCompositeOperation = "destination-out"; trace(g, points); g.fill(); g.restore(); };

    function hatch(points, holes, angle, anchor, visible, style) {
      g.save(); trace(g, points); g.clip();
      if (holes.length) {
        g.beginPath(); g.rect(0, 0, C.W, C.H);
        holes.forEach((hole) => { hole.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); });
        g.clip("evenodd");
      }
      const dir = [Math.cos(angle), Math.sin(angle)];
      for (let i = -26; i <= 26; i++) {
        const c = [anchor[0] - dir[1] * i * style.gap, anchor[1] + dir[0] * i * style.gap];
        const share = clamp(visible.to * 2 - (i + 26) / 52), start = clamp(visible.from * 2 - (i + 26) / 52);
        line(g, [[c[0] - dir[0] * 330, c[1] - dir[1] * 330], [c[0] + dir[0] * 330, c[1] + dir[1] * 330]], { ...style, from: start, to: share });
      }
      g.restore();
    }

    function table() {
      const left = 96, leg = (x) => [[x, TOP_Y + 26], [x, FLOOR_Y]];
      const v = show(0, 0.4);
      line(g, [[left, TOP_Y], [EDGE_X, TOP_Y], [EDGE_X, TOP_Y + 26], [left, TOP_Y + 26], [left, TOP_Y]], { ...v, width: 4 });
      [134, 160, 690, 716].forEach((x, i) => line(g, leg(x), { ...show(0.1 + i * 0.04, 0.3), width: 3.2 }));
      line(g, [[76, FLOOR_Y], [1000, FLOOR_Y]], { ...show(0.05, 0.45), width: 3.2 });
      for (let i = 0; i < 23; i++) line(g, [[104 + i * 40, FLOOR_Y + 3], [84 + i * 40, FLOOR_Y + 21]], { ...show(0.2 + i * 0.012, 0.16), width: 2, alpha: 0.5, color: INK.blue });
    }

    function construction(pose, s) {
      const thin = { color: INK.blue, width: 1.8, alpha: 0.62 };
      const ring = (x, y, r) => S.range(49, (k) => [x + Math.cos(k * Math.PI * 2 - 2) * r, y + Math.sin(k * Math.PI * 2 - 2) * r]);
      const [cx, cy] = S.project(pose.chestPos), [hx, hy] = S.project(pose.haunch), [px, py] = s.head.centre;
      line(g, ring(px, py, 172), { ...thin, ...show(0, 0.42) });
      line(g, ring(cx, cy, 126), { ...thin, ...show(0.06, 0.4) });
      line(g, ring(hx, hy, 158), { ...thin, ...show(0.1, 0.4) });
      line(g, [[px, py - 262], [px, py], [cx, cy], [hx, TOP_Y]], { ...thin, ...show(0.02, 0.4), dash: [16, 7, 3, 7] });
      line(g, [[px - 214, py + 214 * -Math.sin(s.head.roll)], [px + 214, py + 214 * Math.sin(s.head.roll)]], { ...thin, ...show(0.08, 0.34), dash: [16, 7, 3, 7] });
    }

    function cat(pose, s) {
      const outline = (at, length = 0.34) => ({ ...show(at, length), width: 4.2 });
      const solid = (points, at) => { const v = show(at, 0.34); if (v.to > 0.5 && v.from < 0.5) cut(points); };
      const orange = { color: INK.orange, width: 3.6, alpha: 0.95 };
      const fur = { color: INK.orange, width: 2, alpha: 0.5, gap: 11 };
      const { head } = s;

      solid(s.tail, 0.2); hatch(s.tail, [], 0.9, s.tailCentre[0], show(0.5, 0.35), fur);
      line(g, s.tail, outline(0.2));
      [12, 18, 24, 30].forEach((i, n) => {
        const a = s.tail[i], b = s.tail[s.tail.length - 1 - i];
        line(g, [a, b], { ...orange, ...show(0.6 + n * 0.03, 0.2) });
      });
      solid(s.body, 0.12);
      hatch(s.body, [s.bib], -0.95, S.project(pose.chestPos), show(0.45, 0.45), fur);
      line(g, s.body, outline(0.12, 0.42));
      line(g, s.bib, { ...show(0.5, 0.3), width: 2.6, alpha: 0.8 });
      [0.86, 0.68, 0.5, 0.33].forEach((y, n) => {
        const edge = s.body.filter(([x]) => x < S.project(pose.chestPos)[0]).reduce((best, p) => (Math.abs(p[1] - S.project([0, y])[1]) < Math.abs(best[1] - S.project([0, y])[1]) ? p : best));
        line(g, S.range(8, (k) => [edge[0] + k * (62 + n * 8), edge[1] + Math.sin(k * 2) * 11]), { ...orange, width: 5, ...show(0.62 + n * 0.03, 0.2) });
      });
      [-1, 1].forEach((side) => { const foot = s.foot(side * 0.8); solid(foot, 0.4); line(g, foot, { ...outline(0.4, 0.25), width: 3.4 }); });
      [s.armB, s.armA].forEach((arm, n) => {
        solid(arm.outline, 0.3 + n * 0.05);
        hatch(arm.outline, [], -0.95, arm.sleeve[8], show(0.55, 0.35), fur);
        const paw = arm.outline.slice(14, arm.outline.length - 14);
        solid(paw, 0.3 + n * 0.05);
        line(g, arm.outline, outline(0.3 + n * 0.05));
        [4, 8].forEach((i) => line(g, [arm.outline[i], arm.outline[arm.outline.length - 1 - i]], { ...orange, ...show(0.66, 0.2) }));
        arm.toes.forEach((toe) => line(g, toe, { ...show(0.7, 0.15), width: 2.6 }));
      });

      head.ears.forEach((ear, n) => { solid(ear.outline, 0.24); hatch(ear.outline, [ear.inner], -0.95, head.centre, show(0.5, 0.35), fur); line(g, ear.outline, outline(0.24 + n * 0.05, 0.25)); line(g, [...ear.inner, ear.inner[0]], { ...show(0.5, 0.25), width: 2.2, alpha: 0.75 }); });
      solid(head.outline, 0.16);
      hatch(head.outline, [head.muzzle, ...head.eyes.map((e) => e.white)], -0.95 + head.roll, head.centre, show(0.45, 0.45), fur);
      const guide = { color: INK.blue, width: 1.8, alpha: 0.75, dash: [9, 7] };
      line(g, head.meridian, { ...guide, ...show(0.2, 0.3) }); line(g, head.equator, { ...guide, ...show(0.24, 0.3) });
      line(g, head.outline, outline(0.16, 0.42));
      head.brow.forEach((m, n) => line(g, m, { ...orange, width: 6, ...show(0.6 + n * 0.03, 0.18) }));
      head.cheeks.forEach((m, n) => line(g, m, { ...orange, width: 5, ...show(0.64 + n * 0.02, 0.18) }));
      solid(head.muzzle, 0.44); line(g, head.muzzle, { ...show(0.44, 0.25), width: 2.4, alpha: 0.7 });
      head.eyes.forEach((eye, n) => {
        const v = show(0.4 + n * 0.05, 0.25);
        solid(eye.white, 0.4);
        g.save(); trace(g, eye.white); g.clip();
        if (v.to > 0.6 && v.from < 0.4) { trace(g, eye.white); g.fillStyle = INK.white; g.globalAlpha = 0.9; g.fill(); cut(eye.pupil); g.beginPath(); g.arc(...eye.glint, 8, 0, Math.PI * 2); g.fill(); }
        if (pose.lid > 0.02) { cut(eye.cover); hatch(eye.cover, [], -0.95 + head.roll, head.centre, v, fur); line(g, eye.lid, { ...v, width: 5 }); }
        g.restore();
        line(g, eye.white, { ...v, width: 3.6 });
      });
      trace(g, head.nose); if (show(0.55, 0.2).to > 0.6 && show(0.55, 0.2).from < 0.4) { g.fillStyle = INK.orange; g.fill(); }
      head.mouth.forEach((m) => line(g, m, { ...show(0.56, 0.2), width: 3.4 }));
      head.whiskers.forEach((m, n) => line(g, m, { ...show(0.6 + n * 0.02, 0.2), width: 2.2, alpha: 0.85 }));
    }

    function outlineGlass(parts, style, thin) {
      if (parts.water.length) { hatch(parts.water, [], 0.6, parts.centre, style, { color: INK.water, width: 2.4, alpha: 0.9, gap: 9 }); line(g, parts.surface, { ...style, color: INK.water, width: thin ? 1.6 : 3 }); }
      line(g, parts.wall, style); line(g, parts.rim, style);
    }
    function balance([x, y], alpha) { // the usual sign for a centre of mass
      const r = 14; g.save(); g.globalAlpha = alpha; g.lineWidth = 2.6; g.strokeStyle = g.fillStyle = INK.value;
      [0, 2].forEach((q) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2); g.fill(); });
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.restore();
    }

    function glass(pose, s) {
      const v = show(0.3, 0.4);
      const parts = t >= REDRAW ? S.glassParts(A.glassAt(0)) : s.glass;
      const ghosts = [3.44, 3.56, 3.66, 3.75, 3.84];
      ghosts.forEach((time, i) => { if (t > time + 0.05) outlineGlass(S.glassParts({ ...A.glassAt(time), fill: 0 }), { ...later(time, 0.01), color: INK.blue, width: 1.8, alpha: 0.36 + i * 0.05 }, true); });
      const path = S.range(40, (k) => S.glassParts({ ...A.glassAt(lerp(A.TIP, A.HIT, k)), fill: 0 }).centre);
      const flown = later(A.TIP, A.HIT - A.TIP);
      if (flown.to > 0) line(g, path, { from: flown.from, to: t < A.HIT ? clamp((t - A.TIP) / (A.HIT - A.TIP)) : 1, color: INK.value, width: 3, dash: [11, 9] });
      if (pose.puddle > 0 && t < REDRAW) {
        const pool = (r) => S.range(41, (k) => { const a = k * Math.PI * 2; return [858 + Math.cos(a) * r * 110 * pose.puddle, FLOOR_Y - 4 + Math.sin(a) * r * 24 * pose.puddle + Math.sin(a * 3) * 2]; });
        const w = { ...show(0, 1), color: INK.water, width: 2.8 };
        line(g, pool(1), w); line(g, pool(0.62), { ...w, alpha: 0.6 });
      }
      if (parts.wall && v.to > 0.9 && v.from < 0.1) cut([...parts.wall]);
      outlineGlass(parts, { ...v, width: 4, color: INK.white });
      pose.drops.forEach(([x, y, z, r]) => { const [px, py] = S.project([x, y, z]); const drop = S.range(17, (k) => [px + Math.cos(k * 6.283) * r * 170, py + Math.sin(k * 6.283) * r * 330]); cut(drop); hatch(drop, [], 0.6, [px, py], { from: 0, to: 1 }, { color: INK.water, width: 2.2, alpha: 0.8, gap: 8 }); line(g, drop, { color: INK.water, width: 3 }); });
      const seen = later(0.55, 0.25);
      if (seen.to > 0) balance(parts.centre, seen.to * (1 - seen.from));
    }

    function arrowLine(a, b, style) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2) return;
      const n = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], h = Math.min(15, l * 0.4);
      const head = (p, s) => [[p[0] + n[0] * h * s - n[1] * h * 0.36, p[1] + n[1] * h * s + n[0] * h * 0.36], p, [p[0] + n[0] * h * s + n[1] * h * 0.36, p[1] + n[1] * h * s - n[0] * h * 0.36]];
      line(g, [mid, a], style); line(g, [mid, b], style);
      if (style.to > 0.95 && style.from < 0.05) { line(g, head(a, 1), { ...style, from: 0 }); line(g, head(b, -1), { ...style, from: 0 }); }
    }

    function measures(pose, s) {
      const thin = { color: INK.blue, width: 2.2, alpha: 0.9 };
      const text = { color: INK.white, width: 3.4 };
      // h: height of the table
      line(g, [[EDGE_X + 14, TOP_Y], [990, TOP_Y]], { ...thin, ...later(0.4, 0.25) });
      arrowLine([974, TOP_Y], [974, FLOOR_Y], { ...thin, ...later(0.58, 0.28) });
      const h = "h = 0.23 m", size = 36;
      write(g, letters(h, 1019, (TOP_Y + FLOOR_Y) / 2 + C.textWidth(h, size) / 2, size, -Math.PI / 2), { ...text, ...later(0.82, 0.45) });
      // line of sight, before the paw moves and again when the cat looks down
      const eye = [(s.head.eyes[0].glint[0] + s.head.eyes[1].glint[0]) / 2, (s.head.eyes[0].glint[1] + s.head.eyes[1].glint[1]) / 2 + 4];
      const aim = (from, to) => { const k = clamp((t - from) / 0.2), a = 0.95 * gone(to); if (t > from && a > 0) line(g, [[lerp(eye[0], s.glass.centre[0], 0.3), lerp(eye[1], s.glass.centre[1], 0.3)], [lerp(eye[0], s.glass.centre[0], 0.86), lerp(eye[1], s.glass.centre[1], 0.86)]], { color: INK.value, width: 2.8, alpha: a, to: k, dash: [4, 12] }); };
      aim(1.32, 2.3); aim(4.24, 4.46);
      // d: how far the centre of mass is from the table end
      const x = s.glass.centre[0], fade = gone(3.42), y = 676;
      if (t > 1.7 && fade > 0) {
        const v = later(1.7, 0.25), reach = EDGE_X - x;
        line(g, [[x, 720], [x, y - 14]], { ...thin, ...v, alpha: 0.9 * fade }); line(g, [[EDGE_X, TOP_Y - 14], [EDGE_X, y - 14]], { ...thin, ...v, alpha: 0.9 * fade });
        if (reach > 3) arrowLine([x, y], [EDGE_X, y], { ...thin, color: INK.value, alpha: fade, ...later(1.86, 0.2) });
        const cm = Math.max(0, (reach / S.SCALE) * METRES_PER_UNIT * 100);
        write(g, letters(`d = ${cm.toFixed(1)} cm`, EDGE_X + 22, y + 14, 42), { ...text, color: INK.value, alpha: fade, ...later(1.98, 0.35) });
      }
      // the formula, then its value when the glass lands
      const fx = 744, fy = 250;
      write(g, letters("t =", fx, fy, 66), { ...text, width: 4.4, ...later(3.42, 0.2) });
      line(g, [[fx + 104, fy - 22], [fx + 118, fy - 30], [fx + 134, fy + 52], [fx + 158, fy - 108], [fx + 250, fy - 108]], { ...text, width: 4.4, ...later(3.56, 0.18) });
      write(g, letters("2h", fx + 166, fy - 40, 58), { ...text, width: 4.4, ...later(3.68, 0.16) });
      line(g, [[fx + 166, fy - 22], [fx + 244, fy - 22]], { ...text, width: 4, ...later(3.8, 0.08) });
      write(g, letters("g", fx + 187, fy + 30, 58), { ...text, width: 4.4, ...later(3.86, 0.12) });
      write(g, letters("= 0.22 s", fx + 44, fy + 140, 54), { ...text, width: 4.8, color: INK.value, ...later(4.0, 0.4) });
      line(g, [[fx + 84, fy + 162], [fx + 164, fy + 166], [fx + 240, fy + 160]], { color: INK.value, width: 4, ...later(4.84, 0.18) });
    }

    return (time) => {
      t = clamp(time, 0, 6 - 1e-6);
      const pose = A.poseAt(t, { turn: 0.72 }), s = S.shapes(pose);
      g.clearRect(0, 0, C.W, C.H);
      table(); construction(pose, s); glass(pose, s); cat(pose, s); measures(pose, s);
      g.save(); g.globalCompositeOperation = "destination-in"; g.drawImage(tooth, 0, 0); g.restore();
      out.drawImage(sheet, 0, 0); out.drawImage(layer, 0, 0);
    };
  };
})();
