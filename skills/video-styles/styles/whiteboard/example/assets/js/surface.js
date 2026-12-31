// The physical board: uneven enamel, wiped ghosts, window reflection, aluminium tray with its tools.
const W = 1080, H = 1350, TRAY_Y = 1236;
const TRAY_ERASER = [868, 1284];

function layer(w = W, h = H) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  return [canvas, canvas.getContext("2d")];
}
function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}

function paintGhosts(ctx) {
  // Last week's meeting, wiped badly.
  const [old, o] = layer();
  const pen = createPen(o, 0, () => 1);
  const line = (id, pts, color, w = 8) => pen.stroke("ghost" + id, spline(pts), { color, w, amount: 2 });
  line(1, [[640, 120], [900, 112], [905, 235], [645, 242], [638, 118]], INK.blue);
  line(2, [[770, 245], [772, 330], [768, 390]], INK.black);
  line(3, [[745, 362], [768, 395], [794, 360]], INK.black);
  line(4, [[660, 420], [880, 412], [884, 520], [656, 528], [662, 418]], INK.black);
  [0, 1, 2].forEach((i) => line("t" + i, [[670, 155 + i * 28], [740, 150 + i * 28], [800, 158 + i * 28], [860 - i * 40, 152 + i * 28]], INK.black, 5));
  line(5, [[90, 330], [92, 130], [90, 330], [330, 332]], INK.black);
  line(6, [[95, 300], [150, 250], [200, 270], [260, 180], [320, 140]], "#d8402f");
  line(7, [[80, 1090], [200, 1070], [330, 1096], [470, 1075]], INK.blue);
  line(8, [[90, 1140], [220, 1128], [380, 1145]], INK.black, 6);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  for (let i = -7; i <= 7; i++) { ctx.globalAlpha = 0.013; ctx.filter = "blur(2px)"; ctx.drawImage(old, i * 7, Math.sin(i) * 3); }
  ctx.filter = "blur(1px)"; ctx.globalAlpha = 0.045; ctx.drawImage(old, 0, 0);
  // Grey-blue haze left by the dry eraser, in arcs.
  ctx.filter = "blur(9px)"; ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = hash("sm", i) * 1000, y = 80 + hash("sm", i, 1) * 1100, len = 160 + hash("sm", i, 2) * 320;
    ctx.globalAlpha = 0.035 + 0.035 * hash("sm", i, 3); ctx.lineWidth = 30 + hash("sm", i, 4) * 70;
    ctx.strokeStyle = i % 5 ? "#8d9aab" : "#7f9cc4";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 60, x + len, y + 10); ctx.stroke();
  }
  ctx.restore();
}

function paintBoard() {
  const [canvas, ctx] = layer();
  ctx.fillStyle = gradient(ctx, 0, 0, W, H, [[0, "#eef1f3"], [0.45, "#f3f5f6"], [1, "#dde2e6"]]);
  ctx.fillRect(0, 0, W, H);
  // Enamel is never flat: broad soft waves.
  ctx.save(); ctx.filter = "blur(50px)";
  for (let i = 0; i < 16; i++) {
    ctx.globalAlpha = 0.3; ctx.fillStyle = i % 2 ? "#ffffff" : "#d3dae0";
    ctx.beginPath(); ctx.ellipse(hash("en", i) * W, hash("en", i, 1) * H, 240, 55, -0.35, 0, 7); ctx.fill();
  }
  ctx.restore();
  paintGhosts(ctx);
  ctx.save(); ctx.lineWidth = 0.8;
  for (let i = 0; i < 70; i++) {
    const x = hash("sc", i) * W, y = hash("sc", i, 1) * TRAY_Y, a = hash("sc", i, 2) * 0.9 - 0.45, len = 30 + hash("sc", i, 3) * 130;
    ctx.globalAlpha = 0.2; ctx.strokeStyle = i % 2 ? "#ffffff" : "#a9b4bd";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();
  const vignette = ctx.createRadialGradient(500, 560, 420, 540, 640, 1000);
  vignette.addColorStop(0, "rgba(60,75,92,0)"); vignette.addColorStop(1, "rgba(60,75,92,.26)");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  return canvas;
}

// Reflection lies over the ink: that is what makes the surface glossy.
function paintGloss() {
  const [canvas, ctx] = layer();
  ctx.filter = "blur(7px)"; ctx.fillStyle = "#ffffff";
  ctx.setTransform(1, -0.1, -0.24, 1, 760, 150);
  for (let col = 0; col < 2; col++) for (let row = 0; row < 3; row++) {
    ctx.globalAlpha = 0.62 - row * 0.12 - (1 - col) * 0.08;
    ctx.fillRect(col * 172, row * 178, 158, 164);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = "blur(30px)"; ctx.globalAlpha = 0.24;
  ctx.beginPath(); ctx.moveTo(-60, 930); ctx.lineTo(560, 0); ctx.lineTo(700, 0); ctx.lineTo(-60, 1130); ctx.fill();
  return canvas;
}

function paintLyingMarker(ctx, x, y, length, color, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.save(); ctx.filter = "blur(5px)"; ctx.globalAlpha = 0.45; ctx.fillStyle = "#1b222b"; ctx.fillRect(2, 12, length, 14); ctx.restore();
  const tube = (from, to, half, c) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(from, -half, to - from, half * 2, 6); ctx.fill();
    ctx.fillStyle = gradient(ctx, 0, -half, 0, half, [[0, "rgba(255,255,255,.15)"], [0.25, "rgba(255,255,255,.62)"], [0.45, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,.42)"]]);
    ctx.fill();
  };
  tube(0, length * 0.68, 14, "#eceff1");
  ctx.fillStyle = color; ctx.fillRect(length * 0.14, -9, length * 0.32, 18);
  ctx.fillStyle = gradient(ctx, 0, -9, 0, 9, [[0, "rgba(255,255,255,.35)"], [1, "rgba(0,0,0,.3)"]]); ctx.fillRect(length * 0.14, -9, length * 0.32, 18);
  tube(length * 0.65, length, 16, color); tube(-9, 6, 12, color);
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(length * 0.72, -13, length * 0.22, 3);
  ctx.restore();
}

function paintTrayEraser(ctx) {
  const [x, y] = TRAY_ERASER;
  ctx.save(); ctx.translate(x, y);
  ctx.save(); ctx.filter = "blur(6px)"; ctx.globalAlpha = 0.5; ctx.fillStyle = "#1b222b"; ctx.fillRect(-112, 14, 230, 20); ctx.restore();
  ctx.fillStyle = gradient(ctx, 0, 0, 0, 28, [[0, "#565d66"], [1, "#2c3138"]]); ctx.fillRect(-112, -2, 224, 29);
  ctx.fillStyle = "rgba(255,255,255,.09)"; for (let i = 0; i < 28; i++) ctx.fillRect(-110 + i * 8, 0, 3, 26);
  ctx.fillStyle = gradient(ctx, 0, -32, 0, 2, [[0, "#6d8fb5"], [0.25, "#48698f"], [1, "#2d4766"]]);
  ctx.beginPath(); ctx.roundRect(-118, -30, 236, 33, 8); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(-106, -26, 210, 3);
  ctx.restore();
}

function paintTray() {
  const [canvas, ctx] = layer();
  ctx.save(); ctx.filter = "blur(12px)"; ctx.fillStyle = "rgba(40,52,66,.34)"; ctx.fillRect(-30, TRAY_Y - 12, W + 60, 40); ctx.restore();
  ctx.fillStyle = gradient(ctx, 0, TRAY_Y, 0, TRAY_Y + 24, [[0, "#f6f8f9"], [0.18, "#c2c9cf"], [0.55, "#aeb7be"], [0.9, "#8b959e"], [1, "#6e7882"]]);
  ctx.fillRect(0, TRAY_Y, W, 24);
  ctx.fillStyle = gradient(ctx, 0, TRAY_Y + 24, 0, H - 26, [[0, "#7d8791"], [0.35, "#a5aeb6"], [1, "#c5ccd2"]]);
  ctx.fillRect(0, TRAY_Y + 24, W, H - TRAY_Y - 50);
  // Brushed metal and marker dust.
  for (let i = 0; i < 130; i++) {
    ctx.globalAlpha = 0.16; ctx.fillStyle = i % 2 ? "#ffffff" : "#5f6a74";
    ctx.fillRect(hash("br", i) * W - 150, TRAY_Y + hash("br", i, 1) * 114, 130 + hash("br", i, 2) * 420, 1);
  }
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.4; ctx.fillStyle = ["#30353c", "#f5821f", "#1f7fd6"][i % 3];
    ctx.fillRect(hash("du", i) * W, TRAY_Y + 34 + hash("du", i, 1) * 54, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  paintLyingMarker(ctx, 84, 1292, 190, INK.orange, -0.03);
  paintLyingMarker(ctx, 318, 1288, 190, INK.blue, 0.035);
  paintLyingMarker(ctx, 540, 1293, 190, "#24272d", -0.015);
  return canvas;
}
function paintTrayLip() {
  const [canvas, ctx] = layer();
  ctx.fillStyle = gradient(ctx, 0, H - 32, 0, H, [[0, "#ffffff"], [0.14, "#dfe4e8"], [0.5, "#b4bdc4"], [1, "#7f8993"]]);
  ctx.fillRect(0, H - 32, W, 32);
  return canvas;
}

// Fixed enamel grain that eats a little ink; it stays on the board while the lines boil.
function paintGrain() {
  const [canvas, ctx] = layer();
  for (let i = 0; i < 15000; i++) {
    ctx.globalAlpha = 0.08 + hash("g", i, 2) * 0.28;
    const size = 0.8 + hash("g", i, 3) * 1.5;
    ctx.fillRect(hash("g", i) * W, hash("g", i, 1) * TRAY_Y, size * 1.9, size);
  }
  return canvas;
}
