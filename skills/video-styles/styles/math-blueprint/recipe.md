# Math blueprint

Canvas 2D, no images, no fonts. `example/assets/`: `acting.js` (pose numbers), `cat-shape.js` (flat outlines from a 3D pose),
`chalk.js` (sheet, lines that draw themselves, one-stroke letters), `scene.js` (what appears when).

## What makes the look

- The construction stays visible: circles, axes and a face cross under the outline, thin and pale. Without them it is only a white outline drawing.
- Every mark has a reason: a dimension measures something in the picture, the number changes when the thing moves.
- Order never breaks: construction, outline, detail, dimension line, label. A label never comes before its line.
- Chalk is flat. No glow, no blur, no neon.

## Palette (hex)

- Sheet `#1a3761` in the light, `#142b4e` middle, `#0c1b33` corners. Grid and frame `rgba(142,184,226)` at 13%, 30% and 42%.
- Chalk white `#eaf1f8` outlines and formula; pale blue `#7fb2dc` construction and dimensions.
- Yellow `#ffd982` only for the value being explained (d, the path, the result). Orange `#ff9f5a` is the subject, cyan `#6fd3ee` the water.

## Surface and light

- Grid step 32 px, every fifth line stronger, one frame line around it. A few wiped smears at 2-4%.
- Tooth: fixed noise used as a mask over all lines (`destination-in`, 45-100%). It is part of the sheet and never moves.

## Line and texture

- Widths at 1080: outline 4.2, detail 2.2-3.6, construction 1.8, letters 3.4-4.8.
- Colour areas are hatching, 2 px lines on an 11 px gap at 50%, not fills. The hatch is anchored to its part and turns with it.
- Front parts erase what is behind them on the line layer; the grid is on another layer and survives.
- Letters are single strokes slanted 10%, so a formula is written, not faded in. Add a missing letter to `GLYPHS`.
- Dash types: axis 16-7-3-7, hidden or guide 9-7, line of sight 4-12, path 11-9.

## Motion (drawings per second, eases, holds)

- 30 drawings a second, smooth. A line grows along its length with smoothstep: outline 0.34-0.42 s, small detail 0.2 s.
- Here the whole picture draws in about 1 s. For an explainer give each step 3-5 times longer and one idea at a time.
- Numbers count with the object, never on their own clock. Dimension arrows follow the object every frame.
- Fast action leaves evidence: five ghost outlines and the dashed path of the centre of mass stay on the sheet.
- The formula is written during the fall, its value on landing, the underline when the cat looks at the viewer.
- Way back: each line runs out from its start (0.28 s), 0.1 s of empty sheet, then the drawing starts again.

## How to put a product screenshot in it

Not tried in the sample; check a still first.

- Place the flat screenshot in a chalk frame with corner marks. No tint, tooth or hatch on it.
- Explain around it: leader lines to a button, a dimension beside it, a formula next to it.

## Where product colours may go

- The subject's orange may become the brand colour if it is light enough on navy (contrast 4.5 or more).
- The sheet may move to another dark blue or green. White, pale blue and yellow keep their jobs.

## Good for, avoid for

- Good for: how something works, calculations, engineering, fintech logic, education, before and after with numbers.
- Avoid for: warm or emotional stories, food, fashion, small children, long text, many colours.

## Mistakes to avoid

- A wrong formula. This one is checked: h = 0.23 m gives t = sqrt(2h/g) = 0.22 s. Check units and rounding every time.
- White eyes left dark inside look empty: fill them with chalk and leave the pupil as sheet.
- Chalk dots left when a line runs out: skip a line once less than 3% of it is left.
- Labels in the path of the action. Falling water crosses the h dimension for a moment here; keep more room if you can.
- H.264 hates the grain: CRF 23 gives 2.6 MB, CRF 16 gives 6 MB with no visible gain.
