// The chalk kit: the sheet with its grid, lines that draw themselves, and a one-stroke alphabet for formulas.
(function () {
  const { clamp, lerp } = window.Acting;
  const { spline } = window.CatShape;
  const W = 1080, H = 1350;
  const INK = { white: "#eaf1f8", blue: "#7fb2dc", orange: "#ff9f5a", water: "#6fd3ee", value: "#ffd982" };

  function random(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  function canvas(w = W, h = H) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function makeSheet() {
    const c = canvas(), g = c.getContext("2d"), rnd = random(7);
    const light = g.createRadialGradient(430, 470, 80, 540, 675, 960);
    light.addColorStop(0, "#1a3761"); light.addColorStop(0.55, "#142b4e"); light.addColorStop(1, "#0c1b33");
    g.fillStyle = light; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { // old chalk wiped with a dry cloth
      g.save(); g.translate(rnd() * W, rnd() * H); g.rotate(-0.35 + rnd() * 0.3); g.filter = "blur(26px)";
      g.fillStyle = `rgba(150,185,225,${0.02 + rnd() * 0.025})`; g.fillRect(-240, -24, 480, 30 + rnd() * 50); g.restore();
    }
    const step = 32, left = 44, top = 35, cols = 31, rows = 40;
    for (let i = 0; i <= cols; i++) rule(left + i * step, top, left + i * step, top + rows * step, i % 5 === 0);
    for (let i = 0; i <= rows; i++) rule(left, top + i * step, left + cols * step, top + i * step, i % 5 === 0);
    function rule(x0, y0, x1, y1, major) {
      g.strokeStyle = major ? "rgba(142,184,226,.3)" : "rgba(142,184,226,.13)"; g.lineWidth = major ? 1.6 : 1;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.strokeStyle = "rgba(170,205,238,.42)"; g.lineWidth = 2.4; g.strokeRect(left, top, cols * step, rows * step);
    const dots = g.getImageData(0, 0, W, H);
    for (let i = 0; i < dots.data.length; i += 4) { const n = (rnd() - 0.5) * 7; for (let k = 0; k < 3; k++) dots.data[i + k] += n; }
    g.putImageData(dots, 0, 0);
    return c;
  }
  // The tooth of the sheet: chalk stays on the high points only. It never moves.
  function makeTooth() {
    const c = canvas(), g = c.getContext("2d"), rnd = random(21), img = g.createImageData(W, H);
    const coarse = Array.from({ length: 542 * 677 }, rnd);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = 0.55 * coarse[(y >> 1) * 541 + (x >> 1)] + 0.45 * rnd();
      img.data[(y * W + x) * 4 + 3] = 255 * clamp(0.45 + n * 1.05);
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // Part of a polyline between two shares of its length.
  function part(points, from, to) {
    if (points.length < 2 || to <= from) return [];
    const sum = [0];
    for (let i = 1; i < points.length; i++) sum.push(sum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const total = sum[sum.length - 1], a = from * total, b = to * total;
    const at = (d) => {
      let i = 1; while (i < sum.length - 1 && sum[i] < d) i++;
      const k = clamp((d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1));
      return [lerp(points[i - 1][0], points[i][0], k), lerp(points[i - 1][1], points[i][1], k)];
    };
    return [at(a), ...points.filter((_, i) => sum[i] > a && sum[i] < b), at(b)];
  }
  function line(g, points, { color = INK.white, width = 3.4, alpha = 0.95, from = 0, to = 1, dash } = {}) {
    if (from > 0.97) return; // a last speck with round ends would stay as a dot
    const piece = part(points, from, to);
    if (piece.length < 2) return;
    g.save();
    g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width; g.lineCap = "round"; g.lineJoin = "round";
    if (dash) g.setLineDash(dash);
    g.beginPath(); piece.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.restore();
  }
  const trace = (g, points) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };

  // One-stroke letters: [advance width, strokes]. Height 1 is a capital; "~" strokes are straight, others are splines.
  const oval = (cx, cy, rx, ry, turns = 1, start = 0.25) => Array.from({ length: 17 }, (_, i) => { const a = (start + (i / 16) * turns) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const GLYPHS = {
    0: [0.62, [oval(0.31, 0.5, 0.25, 0.49)]],
    1: [0.46, [["~", [0.08, 0.76], [0.28, 1], [0.28, 0]]]],
    2: [0.6, [[[0.07, 0.76], [0.16, 0.95], [0.34, 1], [0.5, 0.84], [0.44, 0.58], [0.05, 0]], ["~", [0.05, 0], [0.55, 0.01]]]],
    3: [0.58, [[[0.08, 0.86], [0.28, 1], [0.48, 0.82], [0.4, 0.58], [0.22, 0.53]], [[0.22, 0.53], [0.46, 0.44], [0.5, 0.2], [0.28, 0], [0.05, 0.13]]]],
    4: [0.62, [["~", [0.4, 1], [0.05, 0.3], [0.58, 0.3]], ["~", [0.42, 0.55], [0.42, 0]]]],
    5: [0.58, [["~", [0.5, 1], [0.14, 1], [0.1, 0.57]], [[0.1, 0.57], [0.32, 0.63], [0.51, 0.4], [0.42, 0.08], [0.2, 0], [0.05, 0.1]]]],
    6: [0.6, [[[0.45, 1], [0.2, 0.75], [0.07, 0.35], [0.16, 0.04], [0.38, 0], [0.52, 0.25], [0.4, 0.5], [0.2, 0.47], [0.08, 0.28]]]],
    7: [0.56, [["~", [0.05, 1], [0.52, 1], [0.2, 0]]]],
    8: [0.6, [[[0.45, 0.85], [0.3, 1], [0.13, 0.84], [0.2, 0.62], [0.42, 0.42], [0.5, 0.18], [0.3, 0], [0.09, 0.18], [0.17, 0.42], [0.4, 0.62], [0.46, 0.84]]]],
    9: [0.6, [[[0.5, 0.72], [0.4, 0.5], [0.2, 0.48], [0.08, 0.72], [0.2, 0.98], [0.42, 0.96], [0.52, 0.7], [0.45, 0.3], [0.25, 0]]]],
    ".": [0.26, [oval(0.1, 0.03, 0.022, 0.022)]],
    "=": [0.72, [["~", [0.1, 0.56], [0.6, 0.57]], ["~", [0.1, 0.32], [0.6, 0.33]]]],
    " ": [0.24, []],
    h: [0.62, [["~", [0.16, 1.02], [0.09, 0]], [[0.11, 0.34], [0.26, 0.6], [0.44, 0.6], [0.46, 0.4], [0.42, 0.08], [0.54, 0.05]]]],
    t: [0.5, [[[0.26, 0.92], [0.19, 0.45], [0.18, 0.1], [0.28, 0], [0.42, 0.1]], ["~", [0.05, 0.62], [0.42, 0.64]]]],
    g: [0.6, [[[0.46, 0.52], [0.26, 0.62], [0.09, 0.4], [0.12, 0.1], [0.28, 0.04], [0.44, 0.3], [0.48, 0.6]], [[0.48, 0.6], [0.44, 0], [0.36, -0.3], [0.18, -0.38], [0.05, -0.24]]]],
    d: [0.62, [[[0.44, 0.5], [0.26, 0.62], [0.08, 0.38], [0.12, 0.06], [0.3, 0.02], [0.44, 0.3]], [[0.54, 1.03], [0.47, 0.5], [0.44, 0.1], [0.56, 0.03]]]],
    s: [0.46, [[[0.38, 0.54], [0.24, 0.63], [0.11, 0.5], [0.22, 0.33], [0.36, 0.2], [0.24, 0], [0.05, 0.09]]]],
    m: [0.88, [["~", [0.09, 0.6], [0.08, 0]], [[0.09, 0.36], [0.24, 0.6], [0.38, 0.54], [0.4, 0.3], [0.39, 0]], [[0.4, 0.36], [0.55, 0.6], [0.7, 0.54], [0.72, 0.28], [0.7, 0.04], [0.8, 0.04]]]],
    c: [0.5, [[[0.42, 0.5], [0.26, 0.63], [0.08, 0.36], [0.16, 0.04], [0.32, 0], [0.44, 0.12]]]],
  };
  const glyphStrokes = Object.fromEntries(Object.entries(GLYPHS).map(([key, [advance, strokes]]) => [key, { advance, strokes: strokes.map((s) => (s[0] === "~" ? s.slice(1) : spline(s, s.length * 6))) }]));
  const textWidth = (text, size) => [...text].reduce((sum, ch) => sum + glyphStrokes[ch].advance * size, 0);
  // Returns the strokes of a text in picture pixels; (x, y) is the left end of the baseline.
  function letters(text, x, y, size, turn = 0) {
    let pen = 0;
    const c = Math.cos(turn), s = Math.sin(turn);
    return [...text].flatMap((ch) => {
      const { advance, strokes } = glyphStrokes[ch], start = pen;
      pen += advance * size;
      return strokes.map((stroke) => stroke.map(([a, b]) => { const u = start + (a + b * 0.1) * size, v = -b * size; return [x + u * c - v * s, y + u * s + v * c]; }));
    });
  }
  // Writes strokes one after another: "to" runs over the whole set.
  function write(g, strokes, style) {
    const { from = 0, to = 1 } = style, n = strokes.length;
    strokes.forEach((stroke, i) => line(g, stroke, { ...style, from: clamp(from * n - i), to: clamp(to * n - i) }));
  }

  window.Chalk = { INK, W, H, canvas, makeSheet, makeTooth, line, trace, letters, textWidth, write, random };
})();
