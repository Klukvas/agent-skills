# Stop-motion clay

Real 3D: signed-distance shapes raymarched in one WebGL2 fragment shader (no models, no textures, no Three.js).
Files in `example/assets`: `acting.js` (pose numbers), `clay-shader.js` (shapes and material), `render.js` (passes).

## What makes the look

- Parts are pressed together: `smin` with k 0.05 (limb on body), 0.12 (neck), 0.28 (chest into hips). A visible crease means small k.
- Details are separate pieces of clay with relief, never a painted colour: a rolled stripe is
  `length(vec2(surfaceDistance, lineDistance)) - 0.035`, so it follows any surface under it.
- Silhouettes are lumpy: low noise of 0.016 units on every shape (1 unit = 300 px).
- One pose is held for 2-3 frames, and prints and dents change between poses.
- Every picture is the average of 32 passes with a moved lens, light and sub-pixel: soft shadow, depth of field and
  clean edges come together. This is what makes it a photographed miniature.

## Palette (hex)

On-screen values, in light / in shade:
- Cat ginger `#F79437` / `#9F4B1B`; stripes `#8E3A1E`; paws and bib `#E0DEE2`; nose `#E5969D`, ears `#FBC0C3`; pupils `#27242C`.
- Wall teal `#45BFCB` / `#216879`; floor blue-violet `#5861B2` / `#37407F`; window sky `#BBEEFF`, hill `#8AD681`, sun `#FFE95B`.
- Table `#A56751` / `#834F40`; water `#2971E1`, seen through the glass `#4981DF`; glass rim `#95B7C0`.
- One warm hero on a cool set. No cream or beige: white clay is a neutral grey-white, never above 0.76 albedo.
- The shader's `albedo()` holds linear values; they come out much lighter on screen. Judge a still, not the number.

## Surface and light

- Diffuse with wrap 0.28, plus light bleeding at the shadow edge (0.26, tinted warm) for the waxy feel.
- Specular broad and weak: exponent 20, strength 0.17. Water 38 / 0.42. Eyes 70 / 0.55. The wall 0.07.
- Key lamp upper left front `(-4.6, 7.4, 6.2)`, disc radius 1.25, slightly warm, 2.35. Cool sky fill 0.62, cool side fill 0.55.
- Lens radius 0.15 at distance 11.5, focus on the glass and face: the wall 2 units behind goes soft. Vignette at the corners.
- Glass: up to 3 wall crossings, each adds milk from 9% face-on to 92% at the edge. Water inside is opaque clay.
- Exposure 0.80 before the shoulder. If white clay loses its relief, lower the exposure first.

## Line and texture

- No outlines. Lines are thin rolled strings (mouth radius 0.0125, whiskers 0.0095) or creases.
- Thumb dents: cells of about 0.35 units, depth 0.013-0.033. They carry more than the prints do.
- Fingerprints: on about 60% of the dents, ridges about 5 px apart, height 0.0020. Place the ridge centre near the edge
  of the dent, so it shows arcs; centred rings look like a contour map.
- Relief goes into the normals only, in the local space of the part (head, paw, glass), so prints travel with it.
- Wood is clay too: two browns streaked along the board, grooves between boards, grain dragged with a tool.

## Motion (drawings per second, eases, holds)

- 12 poses a second: `pose = floor(t * 12)`, frames held 3-2-3-2 at 30 fps. Everything reads the pose time, not `t`.
- A held pose is not redrawn: 72 pictures for 6 s.
- Eases: smoothstep between poses, ease-out for a shove, ease-in for a fall. No motion blur, no springs.
- Jitter per pose, seeded: head 0.006 units and 0.7 degrees, paw 0.003, lamp brightness 1.2%.
- Cat pieces get new prints about every 6 poses, each at its own moment. The set never changes: nobody touched it.
- Order: eyes, 2 poses, head, then paw; tail points lag by 0.06 s each. Hold a reaction for at least 6 poses.
- Contact is computed: paw x = glass left side minus paw radius, for as long as the glass is pushed.
- Return: glass and water are squeezed into a marbled ball (2 poses), hop back (3), flatten (1), are pulled up (3).

## How to put a product screenshot in it

Not tried in the sample; start from this and check a still.

- Make a clay frame, phone or board as a rounded box in the set and lay the real screenshot over its flat front as a
  normal HTML layer above the canvas. Keep that surface facing the camera, square to it and in focus.
- No bump, light, tint or blur on the screenshot. A soft inner shadow of 6-10 px from the frame seats it.
- Hold it still while people read: no jitter on the screenshot or its frame. Clay hands and props move around it.

## Where product colours may go

- Wall, floor, window frame and props: any clear product colour; keep the wall 2-3 times darker than white clay.
- One small loud prop may take the brand accent. The hero needs a hue clearly different from the wall.
- Do not recolour skin, fur, eyes or wood to match a brand, and do not use more than 5 clay colours besides white.

## Good for, avoid for

- Good for: friendly consumer products, food, kids, pets, home, short stories with one physical gag, loops.
- Avoid for: dense UI walkthroughs, data, finance or medical seriousness, long text, fast cuts, many characters.
- Cost: needs a hardware GPU; about 3.5 minutes for 6 s at 1080x1350. A new character is new shader code: plan for it.

## Mistakes to avoid

- Moving anything between poses, even the camera: the stop-motion feel is gone at once.
- Overexposure and strong gloss: it turns into a plastic toy.
- Prints everywhere at the same strength. Leave plain areas, keep the face mostly clean.
- Eyelids tilted down outward look sad, inward look angry. Keep them level and high; half-closed plus a smile is smug.
- A pupil that sticks out further than the lid pokes through a blink: hide it when the lid is over 0.75 closed.
- Pupils aimed too low disappear behind the muzzle: limit the downward look to -0.24.
- Projected dents cut off at a cell border leave cracks: fade by the true 3D distance as well.
- White marbling on blue clay looks like the planet Earth: use light-blue streaks.
