// The picture on the card: flat colour shapes with one light side and one shade side, no outlines.
(function () {
  const A = window.Acting, S = window.CatShape;
  const FUR = "#ff8a1f", LIGHT = "#ffa64d", SHADE = "#db6410", STRIPE = "#b3470a", WHITE = "#f4f8f7", INK = "#16292b", PINK = "#f08a86";
  const CARD = { x: 72, y: 84, w: 936, h: 1194, r: 46, edge: 12 };
  const EDGE_X = 762, FLOOR_Y = 1254;

  const path = (g, points) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const fill = (g, points, color) => { path(g, points); g.fillStyle = color; g.fill(); };
  const stroke = (g, points, color, width) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.stroke(); };
  // Paints only inside a shape: the way stripes, shade and light stay on the fur.
  function inside(g, points, paint) { g.save(); path(g, points); g.clip(); paint(); g.restore(); }
  const shift = (points, dx, dy) => points.map(([x, y]) => [x + dx, y + dy]);
  // A crescent of shade along the lower right side.
  function shaded(g, points, depth = 26) {
    fill(g, points, FUR);
    inside(g, points, () => {
      g.beginPath(); g.rect(-200, -200, 1600, 1800);
      shift(points, -depth, -depth * 0.55).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      g.fillStyle = SHADE; g.globalAlpha = 0.55; g.fill("evenodd");
    });
  }

  function room(g) {
    g.save(); g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r); g.clip();
    const wall = g.createLinearGradient(0, 84, 0, 1278);
    wall.addColorStop(0, "#bfd3cd"); wall.addColorStop(0.7, "#9fb9b2"); wall.addColorStop(1, "#7f9d97");
    g.fillStyle = wall; g.fillRect(0, 0, 1080, 1350);
    g.translate(336, 560); g.fillStyle = "rgba(230,242,238,.34)"; // rays behind the hero
    for (let i = 0; i < 18; i++) { g.rotate((Math.PI * 2) / 18); g.beginPath(); g.moveTo(0, 0); g.lineTo(1300, -112); g.lineTo(1300, 112); g.fill(); }
    g.beginPath(); g.arc(0, 0, 372, 0, 7); g.fillStyle = "#dbe8e4"; g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#5f807b"; g.fillRect(EDGE_X, 1150, 400, 200); g.fillStyle = "#6f918b"; g.fillRect(EDGE_X, 1150, 400, 12);
    const side = g.createLinearGradient(EDGE_X, 0, EDGE_X + 90, 0); side.addColorStop(0, "rgba(22,41,43,.42)"); side.addColorStop(1, "rgba(22,41,43,0)");
    g.fillStyle = side; g.fillRect(EDGE_X, 936, 90, 400);
    g.restore();
  }
  function frame(g) {
    g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r); g.roundRect(CARD.x + CARD.edge, CARD.y + CARD.edge, CARD.w - 2 * CARD.edge, CARD.h - 2 * CARD.edge, CARD.r - CARD.edge);
    g.fillStyle = FUR; g.fill("evenodd");
  }

  function cat(g, pose, s) {
    const { head } = s;
    const band = (points, k, width) => { const n = points.length; stroke(g, [points[k], points[n - 1 - k]], STRIPE, width); };
    g.save(); g.globalAlpha = 0.28; g.beginPath(); g.ellipse(S.project(pose.haunch)[0] + 14, 922, 220, 13, 0, 0, 7); g.fillStyle = INK; g.fill(); g.restore();
    shaded(g, s.tail, 14); inside(g, s.tail, () => [11, 17, 23, 29].forEach((k) => band(s.tail, k, 15)));
    inside(g, s.tail, () => { g.beginPath(); g.arc(...s.tailCentre[39], 44, 0, 7); g.fillStyle = WHITE; g.fill(); });
    [-1, 1].forEach((side) => fill(g, s.foot(side * 0.8), WHITE));
    shaded(g, s.body, 34);
    inside(g, s.body, () => {
      const chestX = S.project(pose.chestPos)[0];
      [0.84, 0.66, 0.48, 0.3].forEach((y, n) => {
        const target = S.project([0, y])[1];
        const edge = s.body.filter(([x]) => x < chestX).reduce((best, p) => (Math.abs(p[1] - target) < Math.abs(best[1] - target) ? p : best));
        fill(g, [[edge[0] - 12, edge[1] - 14], [edge[0] + 34, edge[1] - 8], [edge[0] + 74 + n * 6, edge[1] + 8], [edge[0] + 34, edge[1] + 11], [edge[0] - 12, edge[1] + 10]], STRIPE);
      });
    });
    [s.armB, s.armA].forEach((arm) => {
      const sleeve = arm.sleeve.slice(3);
      const whole = S.limb(sleeve, (k) => 0.12 - 0.008 * k);
      shaded(g, whole, 13);
      inside(g, whole, () => {
        [6, 9].forEach((k) => band(whole, k, 13));
      });
      stroke(g, arm.outline, "#c4560c", 5);
      inside(g, whole, () => { const [x, y] = arm.sleeve[20]; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fillStyle = WHITE; g.fill(); });
      arm.toes.forEach((toe) => stroke(g, toe, "#a9bcb8", 5));
    });
    inside(g, s.body, () => fill(g, s.bib, WHITE)); // the fur of the chest lies over the shoulders
    g.save(); g.globalAlpha = 0.22; inside(g, s.body, () => fill(g, shift(head.outline, 6, 24), INK)); g.restore(); // the head's shade on the chest
    head.ears.forEach((ear) => { shaded(g, ear.outline, 12); fill(g, ear.inner, PINK); });
    shaded(g, head.outline, 30);
    inside(g, head.outline, () => {
      g.save(); g.globalAlpha = 0.6; g.filter = "blur(16px)"; g.beginPath(); g.ellipse(head.centre[0] - 64, head.centre[1] - 92, 74, 32, -0.35, 0, 7); g.fillStyle = LIGHT; g.fill(); g.restore();
      const leaf = (m, w) => { const n = m.length; if (n > 2) fill(g, [...m.map(([x, y], i) => [x - w * Math.sin((i / (n - 1)) * 2.6 + 0.35), y - 2]), ...m.map(([x, y], i) => [x + w * Math.sin((i / (n - 1)) * 2.6 + 0.35), y + 2]).reverse()], STRIPE); };
      head.brow.forEach((m) => leaf(m, 9));
      head.cheeks.forEach((m) => stroke(g, m, STRIPE, 11));
      fill(g, head.muzzle, WHITE);
      head.eyes.forEach((eye) => inside(g, eye.white, () => {
        fill(g, eye.white, WHITE); fill(g, eye.pupil, INK);
        g.beginPath(); g.arc(...eye.glint, 9, 0, 7); g.fillStyle = "#fff"; g.fill();
        if (pose.lid > 0.02) { fill(g, eye.cover, FUR); stroke(g, eye.lid, INK, 9); }
      }));
      fill(g, head.nose, PINK); stroke(g, [...head.nose, head.nose[0]], PINK, 8);
      head.mouth.forEach((m) => stroke(g, m, INK, 6));
    });
    head.whiskers.forEach((m) => stroke(g, m, "#ffffff", 4.5));
  }

  function water(g, points) { fill(g, points, "#2f9fd0"); }
  function glass(g, pose) {
    const p = S.glassParts(pose.glass);
    if (pose.puddle > 0) {
      const pool = (r, dx = 0) => S.range(49, (k) => { const a = k * Math.PI * 2; return [880 + dx + Math.cos(a) * r * 116 * pose.puddle, FLOOR_Y - 12 + Math.sin(a) * r * 26 * pose.puddle * (1 + 0.16 * Math.sin(a * 3))]; });
      water(g, pool(1)); fill(g, pool(0.5, -40), "#62c1e6");
    }
    fill(g, [...p.wall], "rgba(236,248,250,.42)");
    if (p.water.length) { water(g, p.water); stroke(g, p.surface, "#9bdcf2", 7); }
    stroke(g, p.wall, "rgba(255,255,255,.95)", 7); fill(g, p.rim, "rgba(255,255,255,.35)"); stroke(g, [...p.rim, p.rim[0]], "#ffffff", 5);
    stroke(g, p.shine, "rgba(255,255,255,.85)", 9);
    pose.drops.forEach(([x, y, z, r]) => { const [px, py] = S.project([x, y, z]); g.beginPath(); g.ellipse(px, py, r * 190, r * 330, 0, 0, 7); g.fillStyle = "#2f9fd0"; g.fill(); g.beginPath(); g.ellipse(px - r * 60, py - r * 90, r * 45, r * 80, 0, 0, 7); g.fillStyle = "#9bdcf2"; g.fill(); });
  }

  function reverse(g) { // the back of the card
    g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r); g.fillStyle = FUR; g.fill();
    g.save(); g.beginPath(); g.roundRect(CARD.x + 34, CARD.y + 34, CARD.w - 68, CARD.h - 68, 26); g.fillStyle = "#1e3538"; g.fill(); g.clip();
    g.strokeStyle = "#35504f"; g.lineWidth = 14;
    for (let i = -14; i < 26; i++) { g.beginPath(); g.moveTo(i * 70, 0); g.lineTo(i * 70 + 1350, 1350); g.stroke(); }
    g.restore();
    g.beginPath(); g.arc(540, 681, 214, 0, 7); g.fillStyle = "#1e3538"; g.fill(); g.lineWidth = 14; g.strokeStyle = FUR; g.stroke();
    g.fillStyle = FUR; g.beginPath(); g.ellipse(540, 742, 84, 66, 0, 0, 7); g.fill(); // a paw print
    [[-104, 678, -0.4], [-40, 606, -0.12], [40, 606, 0.12], [104, 678, 0.4]].forEach(([dx, y, turn]) => { g.beginPath(); g.ellipse(540 + dx, y, 32, 44, turn, 0, 7); g.fill(); });
  }
  // A band of light that slides over the picture when the card tilts. It never crosses the numbers.
  function sheen(g, at, strength) {
    g.save(); g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r); g.clip();
    g.beginPath(); g.rect(0, 0, 1080, 1350); g.rect(0, 906, EDGE_X, 444); g.clip("evenodd");
    g.globalCompositeOperation = "source-atop"; g.globalAlpha = strength;
    const x = -500 + at * 2000, band = g.createLinearGradient(x, 0, x + 420, 150);
    [[0, 0], [0.35, 0.5], [0.5, 0.75], [0.65, 0.5], [1, 0]].forEach(([k, a]) => band.addColorStop(k, `rgba(255,255,255,${a})`));
    g.fillStyle = band; g.fillRect(0, 0, 1080, 1350); g.restore();
  }

  window.Portrait = { room, frame, cat, glass, reverse, sheen };
})();
