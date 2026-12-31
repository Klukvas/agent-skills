# Whiteboard

Canvas 2D, no images. `example/assets/js/`: `marker.js` (ink), `surface.js` (board, tray), `hands.js` (hand sprites),
`acting.js` (keyed tracks), `scene.js` (the drawing), `film.js` (who draws what when, eraser, composite).

## What makes the look

- Two worlds in one frame: a photo-like room (board, tray, hands: gradients, shadows, 30 fps) and a flat drawing (ink, 15 fps).
- Ink sits on the board: composited with `multiply`, with the window reflection drawn over it, not under it.
- Every line has a visible author: strokes grow at the marker tip, and the scene leaves by being wiped.
- Three pens only, the same three that lie in the tray. A darker tone is a second coat, not a new colour.

## Palette (hex)

- Ink: black `#1f2228`, orange `#f5821f`, second orange coat `#e8650c`, blue `#1f7fd6`.
- Board: `#eef1f3` → `#f3f5f6` → `#dde2e6`, cool grey, never pure white and never cream. Vignette `rgba(60,75,92,.26)`.
- Tray: `#f6f8f9`, `#aeb7be`, `#6e7882`; lip `#ffffff` → `#7f8993`. Eraser `#4f7199` on felt `#2c3138`.
- Hand: `#f2c6a4`, `#dda27c`, shadow `#a9694a`, contour `#7c452c`; sleeve `#4d5968`.

## Surface and light

- Enamel waves: 16 soft ellipses, blur 50 px, alpha .3. Without them the board reads as a blank page.
- Ghosts: an old diagram drawn with the same pen, smeared sideways (15 copies, 7 px apart, alpha .013) plus one copy at .045.
- Reflection: 2×3 skewed white panes, blur 7 px, alpha .62 falling to .3, top right. Keep it off the main face.
- Hands and tools cast a shadow down and right: 16/24 px offset, blur 16 px, alpha .32; the offset grows when the hand lifts.

## Line and texture

- Outline 9–10 px at 1080 wide, inner lines 5–7, whiskers 4.5. Width varies ±24% along the stroke, ends round.
- Ink alpha .9 so crossings darken; a small darker dot (.35) where a thin stroke starts and stops.
- Dry streaks: a thin dashed `destination-out` line inside the stroke, alpha .22. Enamel grain is fixed to the board and
  must not boil.
- Fill is hatching: every pass is its own stroke, width 16.5 on a 15.5 gap, alpha .68, so overlaps give dark streaks and misses
  give white slits. Stop about 8 px short of the outline with ±6 px of slop.
- Anchor the hatch to the moving part and turn it with the part, or the fill swims.
- Leave real white: muzzle, chest, paws, eyes, inner ears. Front parts erase the lines behind them.

## Motion (drawings per second, eases, holds)

- Poses at 15 per second, boil at 7.5 per second (seed = id + step), amplitude 1.5 px. Hands and eraser at 30.
- Draw-on speed is constant along the path, pen-up travel costs 35% of its length. Outline first, fill 0.18 s behind it.
- Here: outline 0.56 s, details 0.46 s, fill 0.7 s, water 0.2 s. This is a time-lapse; for an explainer use 3–5 times longer.
- Wipe: 4 horizontal passes in 0.38 s, 14 felt lanes that each remove 86–99% of the ink, residue fades in 0.35 s.
  Average 9 samples per frame for the eraser blur.
- Acting: ease out for hits and looks, cubic in for the tip, real gravity for the fall. Eyes lead the head by 0.2 s.
  Hold the reaction at least 0.35 s.
- One marker comment per beat (a "!", or impact lines), drawn in 0.1 s. It stays until the wipe.

## How to put a product screenshot in it

- Print it: a flat, unfiltered screenshot on white paper with a 14–20 px border, held by two round magnets, rotated at most 1.5°,
  with the same down-right shadow as the hands. Keep it above the ink layer; no boil, grain or multiply on it.
- The marker works around it: circle a button, draw an arrow to it, underline. Never redraw the interface by hand.
- Move the window reflection away from the screenshot and wipe the drawing around it, not the print.
- This part is a rule for use and is not shown in the sample.

## Where product colours may go

- Replace orange (the hero fill) with the brand colour, and the matching tray marker and cap with it.
- Blue may become the second brand colour. Black stays black. Pale brand colours fail as marker ink: pick a darker step.
- The board, tray, hands and sleeve stay neutral.

## Good for, avoid for

- Good for: explainers, how it works, process and comparison, onboarding, B2B and education, a presenter's voice-over.
- Avoid for: luxury, mood or emotion-led films, dense UI demos, anything that needs dark mode or many colours.

## Mistakes to avoid

- White background plus vector line: without waves, ghosts, reflection and tray it is only a clean illustration.
- One flat fill, or one path for the whole hatch: overlaps vanish and the marker feel goes with them.
- Boiling the fill as strongly as the line, or boiling faster than 8 per second: it flickers.
- Hand parts that end in a cut edge. Fade every finger root into the palm.
- Two hands crossing over the face. Order the strokes so each hand keeps to its side.
- Round caps wound opposite to the ribbon: they cancel and leave pale holes at stroke ends.
- An eraser path with diagonals leaves triangles of old drawing. Use level passes that overlap by 40 px.
- Loose dashes for a spill. Water reads only as one hatched tongue leaving the rim, then drops.
