# White studio 3D

Real 3D in Three.js 0.180 from a CDN, no models or textures. `example/assets/`: `acting.js` (pose numbers), `skin.js` (smooth
mesh from a distance function), `cat.js` (the figure), `props.js` (cove, table, glass, water), `film.js` (light, camera, passes).

## What makes the look

- One coloured object in a white room with no horizon. Everything else is white, grey or slate.
- The light is an average: each picture is 96 quick renders with a moved lamp, another spot of the ceiling and a sub-pixel shift.
  Large soft shadows, dark contacts, smooth edges and motion blur all come from that. It replaces path tracing.
- The object is one smooth skin with sharp printed colour, like a vinyl toy. Colour borders are cut in the shader.
- The camera moves slowly and never stops.

## Palette (hex)

- On screen: wall `#e8ebed` to `#f7f9fa`, floor shadow about `#c0c3c4`. Cool white, never cream.
- Material values: fur `#dc7012`, stripes `#7d2805`, white vinyl `#e3e6ea`, pink `#d97b7e`, table `#33475c`, water `#1f93dc`.
- They come out lighter on screen. Keep the brightest channel under 0.86, or the shading burns out.

## Surface and light

- Lamp upper left front `(-4.2, 6.6, 5.2)`, disc radius 1.9, power 2.15. Ceiling: one directional light per pass over the upper
  half-sphere, power 3.0. Ambient only 0.2.
- The wall gets up to 1.42 times the light (vertex colour), as a separate backdrop light would do.
- Vinyl: roughness 0.5, clearcoat 0.3, reflections 0.26. Reflections come from a small built room: two soft boxes, two dark flags.
- Glass: transmission 1 plus an edge layer that is dark where the wall is seen edge-on. On white, glass is only its edges.
- Clear things cast shadow in part of the passes: glass 1 of 4, water 1 of 2.
- Develop step: linear to 0.78, then a soft shoulder on the brightest channel, so orange does not turn yellow. Slight dither.

## Line and texture

- No texture and no noise. Edges are rounded: table 0.05 units, joints blended 0.03-0.09 (1 unit = 300 px).
- Stripes stop 0.03 before a joint, or the pattern is cut in half there.

## Motion (drawings per second, eases, holds)

- 30 drawings a second with a half-frame shutter; only the glass is blurred.
- Camera: sine orbit of 6 degrees each way and a 0.45 unit push, one cycle per loop. Lens about 22 degrees tall.
- Overshoot on head moves, gravity on falls. Eyes first, then head, then paw.
- Way back: glass and water run backwards in 0.66 s while the cat keeps its smug look and does not notice.

## How to put a product screenshot in it

Not tried in the sample; check a still first.

- For a real product: load its own GLB in place of the cat, keep `film.js` and the cove. This is the main use of the style.
- UI: a rounded slab facing the camera with the flat screenshot over it as HTML. Stop the camera while people read.

## Where product colours may go

- The object keeps its true colours. The table or plinth may take a dark brand colour. The room stays white.
- One coloured thing at a time: a second loud object breaks the studio.

## Good for, avoid for

- Good for: product hero shots, hardware, packaging, toys, mascots, launches, clean premium tone.
- Avoid for: dense UI, data, long stories with many places, handmade or nostalgic tone.
- Cost: hardware GPU, a little over 2 minutes for 6 s with 2 workers. Use `PASSES` 16 while you work. A new character is new shape code.

## Mistakes to avoid

- Known weak spots in the sample: the wide floor shadow still shows faint steps from the separate passes, stripe ends are a little
  rough close up, and the empty glass is hard to see against the white. More passes and a finer mesh step fix the first two.
- Shiny black parts show every lamp position as a dot: use plain black and one painted glint.
- Reflections at full strength wash the colours out to pastel.
- Lights near the horizon draw long stripes on the floor: keep the ceiling samples above 20% height.
- Shadow bias over 0.01 leaves a bright ring under everything that stands on something.
- Loading models or fonts after the first frame: register `window.__hf.buildReady` for anything that loads async.
