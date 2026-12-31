// Real hands in front of the board, painted once as sprites. Sprite origin = marker tip (or eraser centre).
const SPRITE = { ox: 260, oy: 260, w: 1500, h: 1850 };
const SKIN = { light: "#f2c6a4", base: "#dda27c", dark: "#a9694a", line: "#7c452c" };

// Closed outline around a centreline with a radius at every point.
function tube(points, radii, roundTip = true) {
  const mid = spline(points, 8), last = mid.length - 1;
  const radius = (i) => {
    const at = (i / last) * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(at));
    return lerp(radii[k], radii[k + 1], at - k);
  };
  const a = [], b = [];
  let heading = 0;
  mid.forEach((p, i) => {
    const q = mid[Math.max(0, i - 1)], r = mid[Math.min(last, i + 1)];
    heading = Math.atan2(r[1] - q[1], r[0] - q[0]);
    a.push([p[0] + Math.sin(heading) * radius(i), p[1] - Math.cos(heading) * radius(i)]);
    b.push([p[0] - Math.sin(heading) * radius(i), p[1] + Math.cos(heading) * radius(i)]);
  });
  const cap = [];
  if (roundTip) for (let i = 1; i < 9; i++) {
    const ang = heading - Math.PI / 2 + (i / 9) * Math.PI;
    cap.push([mid[last][0] + Math.cos(ang) * radius(last), mid[last][1] + Math.sin(ang) * radius(last)]);
  }
  return [...a, ...cap, ...b.reverse()];
}

// `root` = [from, to]: the part melts into the hand between these points instead of ending in a cut edge.
function flesh(target, poly, tone = 0, root = null) {
  const [part, ctx] = layer(SPRITE.w, SPRITE.h);
  ctx.translate(SPRITE.ox, SPRITE.oy);
  const path = polyPath(poly);
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  ctx.save();
  ctx.fillStyle = gradient(ctx, Math.min(...xs), Math.min(...ys), Math.max(...xs) * 0.8, Math.max(...ys), [[0, SKIN.light], [0.55, SKIN.base], [1, "#c98963"]]);
  ctx.fill(path); ctx.clip(path);
  ctx.filter = "blur(9px)"; ctx.strokeStyle = SKIN.dark; ctx.lineWidth = 17; ctx.globalAlpha = 0.6;
  ctx.save(); ctx.translate(-5, -8); ctx.stroke(path); ctx.restore();
  ctx.strokeStyle = "#ffe2c9"; ctx.lineWidth = 9; ctx.globalAlpha = 0.55;
  ctx.save(); ctx.translate(6, 9); ctx.globalCompositeOperation = "soft-light"; ctx.stroke(path); ctx.restore();
  ctx.filter = "none"; ctx.globalAlpha = tone; ctx.fillStyle = "#6e3b26"; ctx.fill(path);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = SKIN.line; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke(path); ctx.restore();
  if (root) {
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = gradient(ctx, ...root[0], ...root[1], [[0, "rgba(0,0,0,0)"], [1, "#000"]]);
    ctx.fillRect(-SPRITE.ox, -SPRITE.oy, SPRITE.w, SPRITE.h);
  }
  target.drawImage(part, -SPRITE.ox, -SPRITE.oy);
}

function crease(ctx, pts, alpha = 0.4, width = 2.4) {
  ctx.save(); ctx.filter = "blur(1px)"; ctx.globalAlpha = alpha; ctx.strokeStyle = SKIN.line; ctx.lineWidth = width; ctx.lineCap = "round";
  ctx.beginPath(); spline(pts).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
}
function nail(ctx, x, y, angle, long = 15, wide = 10) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = gradient(ctx, -long, -wide, long, wide, [[0, "#fbe3d6"], [1, "#e5b39c"]]);
  ctx.beginPath(); ctx.ellipse(0, 0, long, wide, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.4; ctx.strokeStyle = SKIN.line; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}

function sleeve(ctx, x, y, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const arm = polyPath([[0, -98], [60, -108], [1500, -190], [1500, 190], [60, 112], [0, 100]]);
  ctx.fillStyle = gradient(ctx, 0, -130, 0, 140, [[0, "#6b7787"], [0.3, "#4d5968"], [1, "#2a323d"]]); ctx.fill(arm);
  ctx.save(); ctx.clip(arm); ctx.filter = "blur(8px)"; ctx.strokeStyle = "#1e252e"; ctx.lineWidth = 12; ctx.globalAlpha = 0.45;
  for (let i = 0; i < 9; i++) { const u = 130 + i * 118; ctx.beginPath(); ctx.moveTo(u, -160); ctx.quadraticCurveTo(u + 70, -10, u - 20 + hash("sl", i) * 60, 90); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(-14, -104, 62, 210, 16);
  ctx.fillStyle = gradient(ctx, 0, -104, 0, 106, [[0, "#7a8798"], [0.35, "#566373"], [1, "#2e3744"]]); ctx.fill();
  ctx.globalAlpha = 0.28; ctx.strokeStyle = "#1a2029"; ctx.lineWidth = 2;
  for (let i = 0; i < 21; i++) { ctx.beginPath(); ctx.moveTo(-10, -96 + i * 9.6); ctx.lineTo(44, -96 + i * 9.6); ctx.stroke(); }
  ctx.restore();
}

function heldMarker(ctx, color) {
  ctx.save(); ctx.rotate(0.733);
  const part = (from, to, r0, r1, c) => {
    ctx.beginPath(); ctx.moveTo(from, -r0); ctx.lineTo(to, -r1); ctx.lineTo(to, r1); ctx.lineTo(from, r0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.fillStyle = gradient(ctx, 0, -r1, 0, r1, [[0, "rgba(255,255,255,.1)"], [0.28, "rgba(255,255,255,.6)"], [0.5, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,.45)"]]); ctx.fill();
  };
  part(0, 17, 4, 7, color); part(16, 46, 10, 15, "#d9dee2"); part(45, 335, 20, 21, "#eef1f3");
  part(150, 262, 20.5, 20.5, color); part(322, 352, 21, 19, color);
  ctx.restore();
}

function sprite(paint) {
  const [canvas, ctx] = layer(SPRITE.w, SPRITE.h);
  ctx.translate(SPRITE.ox, SPRITE.oy); paint(ctx);
  const [shadow, s] = layer(SPRITE.w, SPRITE.h);
  s.filter = "blur(16px)"; s.drawImage(canvas, 0, 0); s.filter = "none";
  s.globalCompositeOperation = "source-in"; s.fillStyle = "#26313d"; s.fillRect(0, 0, SPRITE.w, SPRITE.h);
  return { canvas, shadow };
}

const paintMarkerHand = (color) => sprite((ctx) => {
  flesh(ctx, tube([[350, 150], [262, 18], [150, 22], [92, 52]], [40, 30, 25, 21]), 0.3, [[335, 95], [285, 35]]);
  flesh(ctx, tube([[330, 170], [228, 26], [128, 30], [84, 62]], [40, 30, 24, 20]), 0.16, [[330, 160], [260, 60]]);
  const back = spline([[216, 128], [268, 64], [335, 54], [402, 126], [456, 235], [528, 372], [440, 470], [362, 480], [288, 422], [212, 350], [166, 268], [174, 196], [216, 128]]);
  flesh(ctx, back);
  crease(ctx, [[300, 105], [340, 170], [392, 260]], 0.16, 8);
  crease(ctx, [[262, 112], [300, 190], [352, 290]], 0.14, 8);
  heldMarker(ctx, color);
  flesh(ctx, tube([[298, 176], [252, 96], [180, 34], [108, 40], [66, 40]], [40, 34, 28, 23, 18]), 0, [[296, 172], [232, 74]]);
  crease(ctx, [[176, 14], [188, 28], [190, 46]]); crease(ctx, [[186, 12], [198, 26], [201, 42]], 0.25);
  crease(ctx, [[112, 22], [117, 34], [116, 50]], 0.3); nail(ctx, 72, 31, 0.05, 14, 9);
  flesh(ctx, tube([[262, 330], [196, 262], [122, 172], [84, 110], [66, 84]], [48, 38, 28, 25, 20]), 0, [[262, 330], [172, 232]]);
  crease(ctx, [[108, 172], [124, 166], [138, 154]]); crease(ctx, [[116, 184], [132, 177], [146, 166]], 0.25);
  nail(ctx, 71, 96, 1.02, 16, 10);
  sleeve(ctx, 418, 392, 0.98);
});

const paintEraserHand = () => sprite((ctx) => {
  ctx.save(); ctx.rotate(0.05);
  ctx.fillStyle = gradient(ctx, -72, 0, -50, 0, [[0, "#23282e"], [1, "#4a515a"]]); ctx.beginPath(); ctx.roundRect(-76, -168, 146, 336, 8); ctx.fill();
  ctx.fillStyle = gradient(ctx, -58, 0, 66, 0, [[0, "#7d9fc4"], [0.2, "#4f7199"], [1, "#2f4a6a"]]); ctx.beginPath(); ctx.roundRect(-58, -170, 126, 340, 12); ctx.fill();
  ctx.restore();
  flesh(ctx, tube([[190, 190], [120, 170], [40, 142], [-12, 122]], [50, 38, 28, 22]), 0.1, [[185, 188], [120, 168]]);
  flesh(ctx, spline([[74, -118], [140, -122], [212, -40], [276, 60], [380, 190], [300, 300], [216, 292], [130, 190], [66, 90], [54, -20], [74, -118]]));
  [[-104, -96], [-52, -52], [0, -6], [48, 40]].forEach(([y0, y1], i) => {
    const reach = [-62, -76, -72, -54][i];
    flesh(ctx, tube([[150, y0 + 40], [92, y0 + 12], [10, y1 - 14], [reach, y1 - 6]], [30, 29, 25, 20]), i * 0.03, [[150, y0 + 40], [84, y0 + 8]]);
    crease(ctx, [[22, y1 - 32], [28, y1 - 14], [24, y1 + 4]], 0.35); nail(ctx, reach - 2, y1 - 9, 0.1, 13, 10);
  });
  sleeve(ctx, 290, 232, 0.98);
});

function placeSprite(ctx, art, x, y, { turn = 0, lift = 0, mirror = false, scale = 1 } = {}) {
  ctx.save(); ctx.translate(x, y);
  if (mirror) ctx.scale(-1, 1);
  ctx.rotate(turn); ctx.scale(scale, scale);
  ctx.save(); ctx.globalAlpha *= 0.32; ctx.translate(16 + lift * 0.5, 24 + lift); ctx.drawImage(art.shadow, -SPRITE.ox, -SPRITE.oy); ctx.restore();
  ctx.drawImage(art.canvas, -SPRITE.ox, -SPRITE.oy);
  ctx.restore();
}
