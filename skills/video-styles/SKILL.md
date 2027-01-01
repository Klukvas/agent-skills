---
name: video-styles
description: Pick and apply an illustrated animation style for a video — whiteboard, paper cutout, clay, math blueprint, stat cards, white studio 3D — from samples that show one scene in every style. Use before making a drawn or character video when the look is not decided, or when the owner asks "в каком стиле", "выбор анимации", "стиль видео", "покажи варианты стиля". Not for UI motion (ui-quality) or for copying one given video (reverse-any-video).
---

# Video styles

A library of illustrated looks for HyperFrames videos. Each style has a sample of the same scene, a recipe with exact
values and a working example to copy from.

## Choosing

1. If the owner already named a style, go to "Applying".
2. Otherwise read the table, pick the three that fit the product, the message and where the video will be shown.
3. Show those three samples (`styles/<id>/sample.mp4`) or the whole `gallery.html`, one line each on why it fits.
   Name your own pick. Wait for the choice.
4. Never mix two styles in one video unless the change of style is the idea of the video. For that case follow
   "One scene, many looks" in `formats.md`.

| Style | id | Good for | Avoid for |
| --- | --- | --- | --- |
| Paper cutout | `paper-cutout` | Story shorts, onboarding, health, education, home and food products, greetings, mascots | Dense UI walkthroughs, data, hard tech or finance pitches, very fast cuts |
| Whiteboard | `whiteboard` | Explainers, how it works, processes and comparisons, B2B and education with a voice-over | Luxury or mood films, dense UI demos, dark or many-coloured brands |
| Stop-motion clay | `clay` | Friendly consumer products, food, kids, pets, home; one short physical gag; loops | Dense UI, data, finance or medical tone, long text, fast cuts, many characters. The most expensive to reuse: a new character is new shader code |
| Math blueprint | `math-blueprint` | How something works, calculations, engineering, fintech logic, education: a drawing with measures and a formula | Warm or emotional stories, food, fashion, small children, long text |
| Stat cards | `stat-cards` | Comparing plans or competitors, feature or team introductions, rankings, quizzes, social posts | Explaining a process, more than four stats, long text, serious medical or legal messages |
| White studio 3D | `white-studio-3d` | Product hero shots, hardware, packaging, toys, mascots, launches with a clean premium tone | Dense UI, data, stories with many places, handmade tone. Slow to render: use few passes while working |

Quick pick by the job: a story → `paper-cutout` or `clay`; a process with a voice-over → `whiteboard`; a mechanism with
numbers → `math-blueprint`; A against B → `stat-cards`; one object to admire → `white-studio-3d`.

More looks, with a description but no sample yet, are in `catalog.md`: read it when none of these six fits, when the
owner wants something new or names another look. The owner sends a reference video → add its new looks there.

## Applying

1. Read `styles/<id>/recipe.md` completely, then `/hyperframes` for the render contract.
2. Start from `styles/<id>/example/index.html`: reuse its textures, filters, timing helpers and colours. Replace the scene.
3. Keep the style's frame rate feel (many of these look right only at 8–12 drawings a second), its texture and its light.
   These three carry the look more than the drawing does.
4. The product's own colours replace the sample palette only where the recipe allows it. Real UI screenshots stay flat
   and readable: put them on a surface inside the style, never redraw or distort them.
5. Compare a still from the new video with the sample side by side before showing it.

## Adding a style

Follow `scene.md` exactly, write `recipe.md` with the same headings as the existing ones, render `sample.mp4`
(under 3 MB), add a table row and a gallery card. A style is added only after the owner has seen the sample and kept it.

Rebuild the gallery with `python3 build_gallery.py`. The product screenshot sections of the recipes are advice that no
sample has shown yet: check that part first when a video needs a real screen.
