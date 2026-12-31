/* Every sheet of the scene, cut once at load. Cat parts use local coordinates with the pin at 0,0. */
window.PaperPieces = (() => {
  const { piece } = Paper;
  const C = {
    fur: "#ee7f2d", furLight: "#f79a45", furDark: "#c4521b", white: "#f7f6f4", pink: "#f08f8f", nose: "#cf4a63",
    ink: "#1d2c36", eye: "#d8f08c", collar: "#1597a3", brass: "#ffc83d",
    tableTop: "#a63d57", tableFront: "#7e2a45", tableTrim: "#d0637a", water: "#8fd3f0", waterDeep: "#5fb8e2", vellum: "#e9f7fc",
    cave: ["#04303f", "#0a586f", "#1a8296", "#3aa7ba", "#79cbd9"], back: "#a9dce6", disc: "#dbf3f7",
  };
  const ellipse = (x, y, rx, ry) => `M ${x - rx} ${y} A ${rx} ${ry} 0 1 1 ${x + rx} ${y} A ${rx} ${ry} 0 1 1 ${x - rx} ${y} Z`;
  const mirror = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${-x} ${y}`);

  /* Capsule hanging from the pin at 0,0 down to 0,len. */
  const limb = (len, top, low) =>
    `M ${-top} 0 C ${-top} ${-top * 1.25} ${top} ${-top * 1.25} ${top} 0 C ${top} ${len * 0.4} ${low} ${len * 0.6} ${low} ${len}` +
    ` C ${low} ${len + low * 1.2} ${-low} ${len + low * 1.2} ${-low} ${len} C ${-low} ${len * 0.6} ${-top} ${len * 0.4} ${-top} 0 Z`;

  function caveSheet(i, hole) {
    const random = Paper.rng(90 + i), waves = [3, 5, 8, 13].map((n) => ({ n, phase: random() * 6.283, amp: (0.5 + random() * 0.5) / Math.sqrt(n) }));
    const points = [];
    for (let k = 0; k < 150; k++) {
      const a = (k / 150) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const wobble = waves.reduce((sum, w) => sum + Math.sin(a * w.n + w.phase) * w.amp, 0) * hole.rough;
      const ledge = Math.abs(Math.sin(a * 4.5 + i * 1.3)) * hole.rough * 0.8; // rounded bays meeting in points
      const rx = hole.rx + wobble + ledge, ry = hole.ry + wobble + ledge;
      points.push(`${hole.x + Math.sign(c) * Math.abs(c) ** 0.62 * rx} ${hole.y + Math.sign(s) * Math.abs(s) ** 0.62 * ry}`);
    }
    return piece(`M -60 -60 L 1140 -60 L 1140 1410 L -60 1410 Z M ${points.join(" L ")} Z`, C.cave[i], { seed: 40 + i, facet: 22, amp: 1.4, edge: 3.4, scale: 1, strength: [0.5, 0.62, 0.8, 0.9, 0.9][i] });
  }

  function cutSet() {
    return {
      back: piece("M -60 -60 L 1140 -60 L 1140 1410 L -60 1410 Z", C.back, { seed: 3, scale: 1 }),
      disc: piece(ellipse(0, 0, 268, 262), C.disc, { seed: 5, facet: 24, amp: 1.6, scale: 1, edge: 3, strength: 0.6 }),
      caves: [
        caveSheet(0, { x: 548, y: 672, rx: 500, ry: 622, rough: 18 }),
        caveSheet(1, { x: 556, y: 678, rx: 462, ry: 566, rough: 20 }),
        caveSheet(2, { x: 548, y: 640, rx: 412, ry: 490, rough: 26 }),
        caveSheet(3, { x: 540, y: 610, rx: 356, ry: 420, rough: 28 }),
        caveSheet(4, { x: 540, y: 580, rx: 304, ry: 345, rough: 28 }),
      ],
      leaf: piece("M 0 0 C 34 -30 40 -92 0 -150 C -40 -92 -34 -30 0 0 Z", "#187386", { seed: 61, edge: 2.6 }),
      leafLight: piece("M 0 0 C 30 -28 34 -80 0 -128 C -34 -80 -30 -28 0 0 Z", "#2c93a3", { seed: 62, edge: 2.6 }),
      tableTop: piece("M -60 918 L 794 918 L 812 990 L -60 992 Z", C.tableTop, { seed: 11, facet: 34, amp: 1.2, edge: 3 }),
      tableFront: piece("M -60 984 L 813 981 L 808 1046 L -60 1050 Z", C.tableFront, { seed: 12, facet: 34, amp: 1.2, edge: 3 }),
      tableTrim: piece("M -60 1008 L 800 1006 L 799 1016 L -60 1019 Z", C.tableTrim, { seed: 13, facet: 30, amp: 1.2, edge: 1.6 }),
      tableLeg: piece("M 684 1030 L 754 1030 L 738 1330 L 702 1330 Z", C.tableFront, { seed: 14, facet: 30, edge: 3 }),
      glass: piece("M -66 -208 L 66 -208 L 52 -8 C 51 0 45 2 38 2 L -38 2 C -45 2 -51 0 -52 -8 Z", C.vellum, { seed: 21, opacity: 0.44, edge: 4, amp: 0.7, strength: 0.7 }),
      glassRim: piece(ellipse(0, -207, 66, 11), C.vellum, { seed: 22, opacity: 0.62, edge: 3, amp: 0.5 }),
      glassBase: piece("M -50 -20 L 50 -20 L 49 -6 C 48 1 44 2 38 2 L -38 2 C -44 2 -48 1 -49 -6 Z", C.vellum, { seed: 23, opacity: 0.6, edge: 2.4, amp: 0.5 }),
      glassShine: piece("M -46 -182 L -34 -182 L -30 -60 L -38 -60 Z", "#ffffff", { seed: 24, opacity: 0.75, edge: 1, amp: 0.5 }),
      water: piece("M -150 0 C -120 -9 -100 -9 -75 0 C -50 9 -30 9 0 0 C 25 -9 45 -9 75 0 C 100 9 120 9 150 0 L 150 260 L -150 260 Z", C.water, { seed: 25, edge: 4 }),
      waterBack: piece("M -150 -9 C -120 0 -100 0 -75 -9 C -50 -18 -30 -18 0 -9 C 25 0 45 0 75 -9 C 100 -18 120 -18 150 -9 L 150 250 L -150 250 Z", C.waterDeep, { seed: 26, edge: 3 }),
      drop: piece("M 0 -34 C 7 -14 19 -2 19 12 C 19 24 10 31 0 31 C -10 31 -19 24 -19 12 C -19 -2 -7 -14 0 -34 Z", C.water, { seed: 27, edge: 3, amp: 0.7 }),
      dropDeep: piece("M 0 -34 C 7 -14 19 -2 19 12 C 19 24 10 31 0 31 C -10 31 -19 24 -19 12 C -19 -2 -7 -14 0 -34 Z", C.waterDeep, { seed: 28, edge: 3, amp: 0.7 }),
      spill: piece("M -44 -30 C 0 -44 60 -30 84 10 C 104 40 98 86 108 122 C 112 142 90 148 84 128 C 78 106 76 84 64 74 C 58 104 66 142 52 172 C 44 188 28 180 30 160 C 34 128 32 96 20 72 C 8 92 10 112 0 124 C -12 134 -22 122 -16 104 C -8 76 -14 40 -44 26 Z", C.water, { seed: 29, edge: 3.4 }),
      spillDeep: piece("M -40 -22 C 6 -32 50 -14 66 22 C 80 60 74 104 80 150 C 82 168 64 170 60 152 C 54 122 54 90 42 70 C 34 88 38 104 28 116 C 18 122 12 112 14 98 C 16 66 0 34 -40 20 Z", C.waterDeep, { seed: 30, edge: 3 }),
      cat: cutCat(),
    };
  }

  function cutCat() {
    const ear = "M -158 -46 C -170 -110 -166 -168 -152 -208 C -112 -192 -66 -156 -38 -112 Z";
    const earIn = "M -138 -84 C -146 -120 -146 -150 -139 -176 C -114 -162 -90 -142 -72 -116 Z";
    const cheek = "M -128 22 L -216 40 L -178 62 L -206 92 L -158 94 L -166 122 L -100 124 Z";
    const whisker = (x, y, x2, y2) => `M ${x} ${y - 2.6} L ${x2} ${y2 - 0.9} L ${x2} ${y2 + 0.9} L ${x} ${y + 2.6} Z`;
    const thin = { edge: 1, amp: 0.4, strength: 0.6 };
    return {
      torso: piece("M -96 -392 C -136 -280 -160 -160 -152 -52 C -148 2 -110 14 0 14 C 110 14 148 2 152 -52 C 160 -160 136 -280 96 -392 C 66 -436 -66 -436 -96 -392 Z", C.fur, { seed: 101, edge: 3 }),
      bib: piece("M -66 -372 C -84 -300 -72 -236 -44 -196 L -30 -214 L -18 -168 L 0 -196 L 18 -168 L 30 -214 L 44 -196 C 72 -236 84 -300 66 -372 Z", C.white, { seed: 102, strength: 0.7 }),
      flankL: ["M -146 -196 C -116 -196 -94 -186 -80 -172 C -100 -168 -126 -166 -150 -168 Z", "M -152 -140 C -122 -142 -100 -132 -88 -118 C -106 -112 -132 -110 -154 -112 Z"].map((d, i) => piece(d, C.furDark, { seed: 103 + i, edge: 2 })),
      flankR: ["M 146 -196 C 116 -196 94 -186 80 -172 C 100 -168 126 -166 150 -168 Z", "M 152 -140 C 122 -142 100 -132 88 -118 C 106 -112 132 -110 154 -112 Z"].map((d, i) => piece(d, C.furDark, { seed: 105 + i, edge: 2 })),
      haunch: piece(ellipse(0, 0, 66, 88), C.furLight, { seed: 107, edge: 3 }),
      foot: piece("M -58 14 C -66 -22 -28 -30 4 -28 C 40 -28 64 -14 58 14 C 54 24 -52 24 -58 14 Z", C.white, { seed: 108, strength: 0.7 }),
      upper: piece(limb(150, 43, 35), C.furLight, { seed: 109, edge: 2.8 }),
      fore: piece(limb(150, 35, 30), C.furLight, { seed: 110, edge: 2.8 }),
      band: piece("M -35 60 C -14 68 14 68 35 60 L 34 78 C 14 86 -14 86 -34 78 Z", C.furDark, { seed: 111, edge: 1.8 }),
      mitt: piece("M -33 112 L -16 122 L 0 110 L 16 122 L 33 112 C 42 140 48 160 42 178 C 34 198 -34 198 -42 178 C -48 160 -42 140 -33 112 Z", C.white, { seed: 112, strength: 0.7 }),
      toes: [-13, 13].map((x, i) => piece(`M ${x - 2} 170 L ${x + 2} 170 L ${x + 1.4} 191 L ${x - 1.4} 191 Z`, "#9fb0ba", { seed: 113 + i, ...thin })),
      tail: [27, 26, 25, 23, 21].map((w, i) => piece(limb(62, w, w - 2), i === 4 ? C.white : i % 2 ? C.furDark : C.fur, { seed: 120 + i, edge: 2.4 })),
      collar: piece("M -104 -404 C -60 -376 60 -376 104 -404 L 108 -376 C 62 -344 -62 -344 -108 -376 Z", C.collar, { seed: 126 }),
      tag: piece(ellipse(0, 0, 19, 20), C.brass, { seed: 127, edge: 2.4, amp: 0.6 }),
      pin: piece(ellipse(0, 0, 8, 8), C.brass, { seed: 128, edge: 2, amp: 0.3 }),
      ears: [ear, mirror(ear)].map((d, i) => piece(d, C.fur, { seed: 130 + i, edge: 3 })),
      earsIn: [earIn, mirror(earIn)].map((d, i) => piece(d, C.pink, { seed: 132 + i })),
      cheeks: [cheek, mirror(cheek)].map((d, i) => piece(d, C.furLight, { seed: 134 + i })),
      head: piece("M -152 -66 C -122 -132 -52 -138 0 -137 C 52 -138 122 -132 152 -66 C 188 -8 186 62 142 100 C 102 134 52 140 0 140 C -52 140 -102 134 -142 100 C -186 62 -188 -8 -152 -66 Z", C.fur, { seed: 140, edge: 3.2 }),
      brow: ["M -11 -134 L 11 -134 C 12 -108 7 -86 0 -70 C -7 -86 -12 -108 -11 -134 Z", "M -58 -132 L -36 -135 C -30 -112 -30 -96 -34 -80 C -46 -94 -56 -112 -58 -132 Z", "M 58 -132 L 36 -135 C 30 -112 30 -96 34 -80 C 46 -94 56 -112 58 -132 Z"].map((d, i) => piece(d, C.furDark, { seed: 141 + i, edge: 2 })),
      cheekStripes: ["M -174 2 C -152 0 -136 6 -124 16 C -140 20 -158 20 -175 18 Z", "M 174 2 C 152 0 136 6 124 16 C 140 20 158 20 175 18 Z"].map((d, i) => piece(d, C.furDark, { seed: 145 + i, edge: 1.8 })),
      muzzle: piece("M 0 36 C 24 26 74 40 76 78 C 78 112 34 122 0 112 C -34 122 -78 112 -76 78 C -74 40 -24 26 0 36 Z", C.white, { seed: 150, strength: 0.7 }),
      nose: piece("M -20 34 C -10 28 10 28 20 34 C 18 48 6 57 0 58 C -6 57 -18 48 -20 34 Z", C.nose, { seed: 151, amp: 0.5 }),
      whiskers: [[-58, 70, -176, 50], [-60, 82, -182, 84], [-56, 94, -170, 118], [58, 70, 176, 50], [60, 82, 182, 84], [56, 94, 170, 118]].map((w, i) => piece(whisker(...w), "#ffffff", { seed: 152 + i, ...thin })),
      mouth: piece("M -2.6 56 L 2.6 56 L 3 74 C 8 86 24 86 30 74 L 34 77 C 27 94 8 94 0 83 C -8 94 -27 94 -34 77 L -30 74 C -24 86 -8 86 -3 74 Z", C.ink, { seed: 160, ...thin }),
      smile: piece("M -2.6 56 L 2.6 56 L 3 78 C 14 92 38 88 48 64 L 53 66 C 44 98 14 102 0 87 C -14 102 -44 98 -53 66 L -48 64 C -38 88 -14 92 -3 78 Z", C.ink, { seed: 161, ...thin }),
      eyeball: piece(ellipse(0, 0, 60, 60), C.eye, { seed: 170, edge: 0.5 }),
      pupil: piece(ellipse(0, 0, 28, 34), C.ink, { seed: 171, edge: 1.4, amp: 0.6 }),
      glint: piece(ellipse(0, 0, 10, 10.5), "#ffffff", { seed: 172, edge: 0.5, amp: 0.4 }),
      lid: piece("M -64 -120 L 64 -120 L 64 0 C 30 9 -30 9 -64 0 Z", C.fur, { seed: 173, edge: 3 }),
      cheekLid: piece("M -64 -120 L 64 -120 L 64 0 C 34 32 -34 32 -64 0 Z", C.fur, { seed: 175, edge: 3 }),
      lash: piece("M -34 -4 C -18 16 18 16 34 -4 L 37 0 C 20 24 -20 24 -37 0 Z", C.ink, { seed: 176, ...thin }),
      eyeHole: Paper.toPath(Paper.cut(ellipse(0, 0, 44, 48), 174, 10, 0.7)),
    };
  }

  return { cutSet, colors: C };
})();
