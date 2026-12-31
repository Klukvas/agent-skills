# Paper cutout

Layered paper applique under one lamp, moved like pinned paper puppets. Code: `example/assets/paper-kit.js`
(surface, cutting, shadows, keys; reuse as is), `cat-pieces.js` (the sheets), `scene.js` (acting and paint order).

## What makes the look
- Depth first: 5 nested sheets with irregular holes, dark near the viewer, light far away. The subject stands
  between sheets 3 and 4, so front sheets can hide things (the falling glass leaves behind them).
- Every shape is a separate sheet: `Paper.piece(d, color, {seed})`, drawn with `Paper.lay(ctx, sprite, height)`.
- Shadows know what is under them. Parts of one puppet use `onto: true` (source-atop), so a small shadow never
  leaks on the far wall. The whole puppet then casts one big soft shadow on the wall.
- Eyes are holes cut in the head: eyeball, pupil and lids slide behind the hole, with an inner shadow from the edge.
- Visible brass pins at shoulders and elbows explain the motion.

## Palette (hex)
- Cave, near to far: `#04303f` `#0a586f` `#1a8296` `#3aa7ba` `#79cbd9`; wall `#a9dce6`; disc `#dbf3f7`
- Subject: `#ee7f2d` base, `#f79a45` raised parts, `#c4521b` stripes, `#f7f6f4` white, `#f08f8f` ear, `#cf4a63` nose
- Table: top `#a63d57`, front `#7e2a45`, trim `#d0637a`
- Water `#8fd3f0` / `#5fb8e2`; vellum `#e9f7fc` at 44% opacity; brass `#ffc83d`; ink `#1d2c36`; eye `#d8f08c`
- One warm subject on a cold ground. No beige or cream sheet; whites stay neutral.

## Surface and light
- Grain: 1024 px height map (pulp noise at 4 px, tooth at 2.4 px, 9000 pressed fibres of 8-34 px), lit diagonally,
  laid in `hard-light` at 0.62. Then 1500 loose strands of 10-40 px, 0.7-1.4 px wide, at 0.75.
- `strength`: 1 for colour, 0.7 for white paper, 0.5-0.6 for the darkest sheets and for small thin parts.
- Lamp is up-left: shadows fall along (0.56, 0.83) times height, always in screen space, also on rotated parts.
- Two shadows per piece: contact (offset 2.6 px, blur 5, 46%) and cast (offset = height, blur = 0.85 x height + 2, 50%).
- Heights in px: stripes 4, bib 6, muzzle 9, limb 8-10 at rest and 34 lifted, head 16 at rest and 30-38 in a move,
  cat on table 26, puppet to wall 62, cave sheets 40-60.
- Shadow tint is never black: `5,30,44` on the cold sheets, `72,20,16` on orange, `40,6,24` on the table.
- A final lamp overlay: warm white 17% near the top left, `rgba(2,20,32,.46)` in the far corners.

## Line and texture
- No outlines. The edge is the cut: a 2-3.4 px rim, 36% lighter than the sheet, plus a thin white catch on the lamp
  side and a darker 1-2 px sheet thickness on the other side.
- Scissor edge: sample the path every 9-19 px with +-0.9 px error and join with straight lines. Large sheets: step 22-34,
  error 1.4. Smooth curves read as vector; a wavy noise edge reads as torn.
- Sprites are cut at 1.5x, full-frame sheets at 1x.

## Motion (drawings per second, eases, holds)
- 12 drawings a second: `Math.floor(t * 12) / 12` drives everything, parallax included. No tween between drawings.
- Pieces rotate around a pin and slide; they never bend or stretch. Limbs are two-bone IK with fixed lengths.
- Arrivals: `back` (1.4 overshoot) for head and body, cubic out for pushes, quadratic in for falls and tips.
- Lift before a move: height goes up first, so the shadow opens; it closes on landing.
- Offsets: eyes 1.18 s, head 1.36 s, body 2.12 s, paw 2.18 s; each tail segment lags 0.05 s behind the previous one.
- Head turn without redrawing: muzzle shifts 33 px, eyes 24, brow 15, cheek stripes 5, ears -7; far eye 13% narrower.
- Contact: in pushes the paw reads its x from the glass track, so the two cannot drift.
- Hold the last look about 0.4 s. Moving head gets +-0.35 degree of handling error; a held pose is completely still.
- Parallax: one sine per loop, from -9 px (disc) to +10 px (front sheet).
- Way back: the glass folds up from its base (scaleY 0 to 1.07 to 1), paper drops fly back, limbs swing home.

## How to put a product screenshot in it
- Use the disc's place: a white card sheet at height 30-40 with a 24-40 px paper margin, screenshot on it as is.
- No grain, tint, lamp overlay or rotation over 2 degrees on the screenshot itself. Draw it after the lamp overlay.
  Draw pieces that overlap it (a paw, a leaf) after it, each with its own shadow.
- Clear the central opening: about 600 x 700 px is free if the character moves to one side.
- Not tried in the sample: check the readability of small UI text in a still first.

## Where product colours may go
- Cave: keep five steps of one hue, dark near and light far, about 10-15% lightness between steps.
- Small accents: collar, tag, pins, table trim. The table can take a second brand colour.
- Keep the subject the only large warm (or only large contrasting) area. Shadow tints follow the ground hue.

## Good for, avoid for
- Good for: story shorts, onboarding, kids, health, education, home and food products, seasonal greetings, app mascots.
- Avoid for: dense UI walkthroughs, data-heavy films, hard tech or finance pitches, fast cuts under 1 s per shot.

## Mistakes to avoid
- A bright even rim (52% lighter) turned every sheet into an outlined vector. Keep it at 36% or less.
- Strong fibre relief looks like leather. Pressed fibres stay under 25% alpha; loose strands carry the paper feel.
- Full grain on dark sheets washes them grey: lower `strength`.
- Lids in a lighter orange looked like goggles, and half-closed lids looked bored. Use the head colour, cover about
  17% from above, and raise an arched lower lid for a satisfied look.
- A shut eye needs its own dark lash strip, or the face has no eyes for that drawing.
- A falling object needs room: tipped glass reaches its full height sideways. Leave 230 px between table end and sheet.
- H.264 eats fibre: encode at CRF 18 or lower (2.6 MB for 6 s).
