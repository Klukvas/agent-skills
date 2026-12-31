# Stat cards

A collectible card as one object: HTML text and bars, canvas picture, CSS 3D tilt. `example/assets/`: `acting.js` (pose numbers),
`cat-shape.js` (outlines), `portrait.js` (paint, frame, card back), `card.js` (tilt, flip, numbers).

## What makes the look

- The stats panel is also the table the hero sits on. Picture and numbers are one scene, not two boxes.
- Things leave the frame: tail, paws and puddle cross the border, so the card reads as deep.
- Bars react to the story: each nudge adds mischief. A number that changes with a cause is worth more than one that only fills.
- A white tick on every bar is the thing you compare with. One legend line explains it.

## Palette (hex)

"Deep teal and orange" from the color-palettes skill:
- Ground `#16292b`, panel `#1e3538`, line `#35504f`, text `#e6eeeb`, quiet bar `#9fb3ab`, accent `#ff8a1f`.
- Picture: wall `#bfd3cd` to `#7f9d97`, disc `#dbe8e4`. Fur `#ff8a1f`, shade `#db6410`, stripes `#b3470a`, white `#f4f8f7`. Water `#2f9fd0`.
- The accent marks the frame, the hero and one stat only. If every bar is orange, none matters.

## Surface and light

- Flat colour with one crescent of shade on the lower right (55%) and one soft light spot on the head. No outlines.
- 18 rays behind the hero, 34% white, centred on the chest.
- A light band slides over the picture, 55% on the back layer and 22% on the hero. It never crosses the panel.
- One wide soft shadow under the card; it moves against the tilt.

## Line and texture

- Card 936 x 1194, radius 46, frame 12. Bars 20 high, radius 6, tick 5 wide and 6 taller on both sides.
- Outfit 800 for the name (50) and values (38, tabular figures), 600 for stat names (30). Nothing under 28.
- No paper grain. The back has diagonal stripes and one round sign.

## Motion (drawings per second, eases, holds)

- 30 drawings a second. Tilt is one slow sine per loop: 5 degrees left and right, 1.6 up and down.
- Bars fill in 0.6-0.7 s with a strong ease-out, 0.15 s apart; the number always equals the bar.
- A story jump takes 0.18-0.36 s; the last one overshoots a little. The card gets a 0.3 s knock when the glass lands.
- Way back: a full flip in 0.66 s while the card moves away; the new front comes round with every bar at zero.
- Two plans or competitors: two cards side by side with the same stats in the same order, or this card then a flip to the second.

## How to put a product screenshot in it

Not tried in the sample; check a still first.

- Use the picture area: flat screenshot, 24 px inside the frame, tilt under 3 degrees, no light band over it.
- Keep the panel for 3-4 real numbers from the product.

## Where product colours may go

- Accent, panel and wall take a palette from the color-palettes skill: dark panel, light wall, one loud accent.
- The hero needs a hue that stands out from the wall. Error red is not an accent on a card with scores.

## Good for, avoid for

- Good for: comparing plans or competitors, team or feature introductions, rankings, quizzes, social posts.
- Avoid for: explaining a process, long text, more than four stats, serious medical or legal messages.

## Mistakes to avoid

- Invented numbers about real products or competitors. The cat's stats are a joke; yours need a source.
- Light over the panel: white text disappears for half a second.
- Stats of different scales on the same bar length. Say what 100 means.
- Legs in the same orange as the body vanish: they need a darker edge, 5 px.
- The default purple gradient card with a glow.
