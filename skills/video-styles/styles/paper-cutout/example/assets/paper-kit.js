/* Paper kit: textured cut pieces, one-light shadows and stepped keyframes. No scene knowledge. */
window.Paper = (() => {
  const SPRITE_SCALE = 1.5;
  const LIGHT = { x: 0.56, y: 0.83 }; // direction shadows fall: lamp is up and to the left
  const FAR = 4000; // pieces are drawn this far off canvas so only their shadow lands on it
  const TEX = 1024;

  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let r = Math.imul(a ^ (a >>> 15), 1 | a);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w);
    canvas.height = Math.ceil(h);
    return canvas;
  }

  function mix(hex, target, amount) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(target.slice(1), 16);
    const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * amount);
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }

  /* ---------- surface ---------- */

  function strokeFibres(ctx, random, count, minLen, maxLen, style) {
    for (let i = 0; i < count; i++) {
      const x = random() * TEX, y = random() * TEX, angle = random() * Math.PI * 2;
      const len = minLen + random() * (maxLen - minLen), bend = (random() - 0.5) * len * 0.8;
      const dx = Math.cos(angle) * len, dy = Math.sin(angle) * len;
      style(ctx, random);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dx / 2 - (dy / len) * bend, y + dy / 2 + (dx / len) * bend, x + dx, y + dy);
      ctx.stroke();
    }
  }

  function noiseField(random, cells) {
    const grid = Float32Array.from({ length: cells * cells }, random);
    const smooth = (v) => v * v * (3 - 2 * v);
    return (x, y) => {
      const gx = (x / TEX) * cells, gy = (y / TEX) * cells;
      const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = smooth(gx - x0), fy = smooth(gy - y0);
      const at = (i, j) => grid[((j + cells) % cells) * cells + ((i + cells) % cells)];
      const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
      const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
      return top + (low - top) * fy;
    };
  }

  /* A height field of pulp and pressed fibres, lit from the lamp side: 128 grey is flat. */
  function makeGrain() {
    const random = rng(7);
    const relief = makeCanvas(TEX, TEX), rc = relief.getContext("2d", { willReadFrequently: true });
    rc.fillStyle = "#808080";
    rc.fillRect(0, 0, TEX, TEX);
    strokeFibres(rc, random, 9000, 8, 34, (c, r) => {
      c.lineWidth = 0.6 + r() * 0.8;
      c.strokeStyle = r() < 0.55 ? `rgba(255,255,255,${0.08 + r() * 0.16})` : `rgba(0,0,0,${0.06 + r() * 0.14})`;
    });
    const src = rc.getImageData(0, 0, TEX, TEX).data;
    const pulp = noiseField(random, 256), tooth = noiseField(random, 420), cloud = noiseField(random, 14);
    const height = new Float32Array(TEX * TEX);
    for (let y = 0; y < TEX; y++)
      for (let x = 0; x < TEX; x++)
        height[y * TEX + x] = src[(y * TEX + x) * 4] + pulp(x, y) * 30 + tooth(x, y) * 34;
    const out = rc.createImageData(TEX, TEX), mask = TEX - 1;
    for (let y = 0; y < TEX; y++)
      for (let x = 0; x < TEX; x++) {
        const slope = height[((y + 1) & mask) * TEX + ((x + 1) & mask)] - height[((y - 1) & mask) * TEX + ((x - 1) & mask)];
        const i = (y * TEX + x) * 4, v = 128 + slope * 0.9 + (cloud(x, y) - 0.5) * 34;
        out.data[i] = out.data[i + 1] = out.data[i + 2] = v;
        out.data[i + 3] = 255;
      }
    rc.putImageData(out, 0, 0);
    return relief;
  }

  /* Loose strands that sit on the sheet, light and dark. */
  function makeStrands() {
    const canvas = makeCanvas(TEX, TEX), random = rng(23);
    strokeFibres(canvas.getContext("2d"), random, 1500, 10, 40, (c, r) => {
      c.lineWidth = 0.7 + r() * 0.7;
      c.strokeStyle = r() < 0.68 ? `rgba(255,255,255,${0.12 + r() * 0.3})` : `rgba(10,20,30,${0.1 + r() * 0.2})`;
    });
    return canvas;
  }

  const grain = makeGrain(), strands = makeStrands();

  /* ---------- cutting ---------- */

  /* Scissors leave short straight facets, not a wobble: sample unevenly and join with lines. */
  function cut(d, seed, facet = 13, amp = 0.9) {
    const random = rng(seed), rings = [];
    for (const part of d.split(/(?=M)/).filter((s) => s.trim())) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
      node.setAttribute("d", part);
      const total = node.getTotalLength(), step = Math.min(facet, total / 26), ring = [];
      for (let s = 0; s < total - step * 0.4; s += step * (0.65 + random() * 0.8)) {
        const p = node.getPointAtLength(s);
        ring.push([p.x + (random() - 0.5) * 2 * amp, p.y + (random() - 0.5) * 2 * amp]);
      }
      rings.push(ring);
    }
    return rings;
  }

  function toPath(rings, dx = 0, dy = 0) {
    const path = new Path2D();
    for (const ring of rings) {
      ring.forEach(([x, y], i) => (i ? path.lineTo(x + dx, y + dy) : path.moveTo(x + dx, y + dy)));
      path.closePath();
    }
    return path;
  }

  function surface(ctx, box, random, color, strength) {
    const ox = random() * TEX, oy = random() * TEX;
    const lay = (tile, mode, alpha) => {
      const pattern = ctx.createPattern(tile, "repeat");
      pattern.setTransform(new DOMMatrix().translate(ox, oy).rotate(random() * 360));
      ctx.globalCompositeOperation = mode;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pattern;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    };
    ctx.fillStyle = color;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    lay(grain, "hard-light", 0.62 * strength);
    lay(strands, "source-over", 0.75 * strength);
    const sheen = ctx.createLinearGradient(box.x, box.y, box.x + box.w * 0.7, box.y + box.h);
    sheen.addColorStop(0, "rgba(255,255,255,0.16)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(0,20,40,0.16)");
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = sheen;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  /* One cut sheet as a sprite. opts: seed, facet, amp, edge (px), opacity, scale, strength. */
  function piece(d, color, opts = {}) {
    const { seed = 1, facet = 13, amp = 0.9, edge = 2.4, opacity = 1, scale = SPRITE_SCALE, strength = 1 } = opts;
    const rings = cut(d, seed, facet, amp), points = rings.flat(), pad = 6;
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const box = { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad };
    box.w = Math.max(...xs) + pad - box.x;
    box.h = Math.max(...ys) + pad - box.y;
    const canvas = makeCanvas(box.w * scale, box.h * scale), ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.translate(-box.x, -box.y);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = mix(color, "#06202c", 0.42); // thickness of the sheet, seen on the side away from the lamp
    ctx.fill(toPath(rings, 1.1, 1.7), "evenodd");
    const face = makeCanvas(canvas.width, canvas.height), fc = face.getContext("2d");
    fc.setTransform(ctx.getTransform());
    const path = toPath(rings);
    fc.clip(path, "evenodd");
    surface(fc, box, rng(seed + 501), color, strength);
    fc.lineJoin = "round";
    fc.strokeStyle = mix(color, "#ffffff", 0.36);
    fc.globalAlpha = 0.85;
    fc.lineWidth = edge * 2;
    fc.stroke(path);
    fc.globalAlpha = 0.42; // the lamp catches the rim on its own side
    fc.strokeStyle = "#ffffff";
    fc.lineWidth = edge * 0.9;
    fc.stroke(toPath(rings, 1, 1.5));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(face, 0, 0);
    return { canvas, box, path };
  }

  function place(ctx, sprite) {
    ctx.drawImage(sprite.canvas, sprite.box.x, sprite.box.y, sprite.box.w, sprite.box.h);
  }

  /* ---------- light ---------- */

  function castOne(ctx, paint, dx, dy, blur, color) {
    ctx.save();
    const m = ctx.getTransform();
    ctx.setTransform(new DOMMatrix().translate(-FAR, 0).multiply(m));
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = FAR + dx;
    ctx.shadowOffsetY = dy;
    paint(ctx);
    ctx.restore();
  }

  /* Contact line plus a wide cast shadow. Height is the gap to the sheet below, in px. */
  function shadow(ctx, paint, height, { tint = "5,30,44", onto = false, power = 1 } = {}) {
    ctx.save();
    if (onto) ctx.globalCompositeOperation = "source-atop"; // falls only on paper that is already there
    castOne(ctx, paint, LIGHT.x * height, LIGHT.y * height, height * 0.85 + 2, `rgba(${tint},${0.5 * power})`);
    castOne(ctx, paint, LIGHT.x * 2.6, LIGHT.y * 2.6, 5, `rgba(${tint},${0.46 * power})`);
    ctx.restore();
  }

  function lay(ctx, sprite, height, options) {
    shadow(ctx, (c) => place(c, sprite), height, options);
    place(ctx, sprite);
  }

  /* ---------- time ---------- */

  const ease = {
    linear: (p) => p,
    in: (p) => p * p,
    out: (p) => 1 - (1 - p) ** 3,
    io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
    back: (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2,
  };

  /* keys: [time, value, ease used to arrive]. */
  function key(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [end, to, name = "io"] = keys[i], [start, from] = keys[i - 1];
      if (t <= end) return from + (to - from) * ease[name]((t - start) / (end - start));
    }
    return keys[keys.length - 1][1];
  }

  return { piece, place, lay, shadow, cut, toPath, key, rng, mix, makeCanvas, LIGHT };
})();
