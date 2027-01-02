# Agent skills for interfaces and video

Seven skills for coding agents that read `SKILL.md` files (Claude Code, Codex and others). They cover how a screen behaves,
how a page looks, what its text says, and which style a video is made in.

| Skill | What it does |
| --- | --- |
| [ui-quality](skills/ui-quality/SKILL.md) | Rules for working screens: skeletons, undo, touch targets, double submit, a polish pass, and small animations with the cases where each one is wrong |
| [ai-slop-check](skills/ai-slop-check/SKILL.md) | Scans a site for 27 signs of a generic, generated look, leftover placeholders included, and keeps them under a limit. English, Ukrainian and Russian copy |
| [color-palettes](skills/color-palettes/SKILL.md) | Sixteen ready palettes with checked contrast, the 60/30/10 rule, a preview page and a contrast script |
| [sales-copy](skills/sales-copy/SKILL.md) | Selling text for small products: headlines, plan cards, button labels, with no invented claims. Ukrainian, Russian, Polish and English |
| [landing-effects](skills/landing-effects/SKILL.md) | One effect per landing page: four scroll and video effects and five for text, with fallbacks for phones and reduced motion |
| [video-styles](skills/video-styles/SKILL.md) | Six illustrated styles for videos made in code, with the same scene in every style, so you choose by eye. Plus a catalogue of 59 more looks (descriptions only) and three video formats |
| [ui-audit](skills/ui-audit/SKILL.md) | Runs the checks above as one read-only audit and merges the findings |

## Video styles

| Paper cutout | Whiteboard | Stop-motion clay |
| --- | --- | --- |
| ![Paper cutout cat pushing a glass off a table](skills/video-styles/styles/paper-cutout/poster.jpg) | ![The same scene drawn with markers on a whiteboard](skills/video-styles/styles/whiteboard/poster.jpg) | ![The same scene in stop-motion clay](skills/video-styles/styles/clay/poster.jpg) |

| Math blueprint | Stat cards | White studio 3D |
| --- | --- | --- |
| ![The same scene as a blueprint with measures and a formula](skills/video-styles/styles/math-blueprint/poster.jpg) | ![The cat from the scene presented on a stat card](skills/video-styles/styles/stat-cards/poster.jpg) | ![The same scene rendered in 3D in a white studio](skills/video-styles/styles/white-studio-3d/poster.jpg) |

Every style has a six-second `sample.mp4`, a recipe with exact values and a working example. Open
`skills/video-styles/gallery.html` locally to compare them side by side.

## Install

Copy the skills you want into your agent's skills folder:

```bash
cp -R skills/ui-quality ~/.claude/skills/
```

## What they need

- `ai-slop-check`: Node.js. `color-palettes` scripts: Python 3.
- `video-styles`: [HyperFrames](https://hyperframes.heygen.com/) and FFmpeg to render. The clay style needs a GPU; white studio 3D is slow to render.
- `ui-audit`: [Morse](https://github.com/Klukvas/morse), which starts its worker, and the third-party `improve-ui` skill.
  Without them use the other skills directly.

The skills refer to each other by name but work separately.

## Licence

[MIT](LICENSE). The video examples load [GSAP](https://gsap.com/) and, in white studio 3D, [Three.js](https://threejs.org/) from a CDN; each has its own
licence.
