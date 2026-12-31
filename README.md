# Agent skills for interfaces and video

Six skills for coding agents that read `SKILL.md` files (Claude Code, Codex and others). They cover how a screen behaves,
how a page looks, and which style a video is made in.

| Skill | What it does |
| --- | --- |
| [ui-quality](skills/ui-quality/SKILL.md) | Rules for working screens: skeletons, undo, touch targets, double submit, and nine small animations with the cases where each one is wrong |
| [ai-slop-check](skills/ai-slop-check/SKILL.md) | Scans a site for 24 signs of a generic, generated look and keeps them under a limit. English, Ukrainian and Russian copy |
| [color-palettes](skills/color-palettes/SKILL.md) | Ready palettes with checked contrast, the 60/30/10 rule, a preview page and a contrast script |
| [landing-effects](skills/landing-effects/SKILL.md) | One effect per landing page: four to choose from, with fallbacks for phones and reduced motion |
| [video-styles](skills/video-styles/SKILL.md) | Illustrated styles for videos made in code. The same scene in every style, so you choose by eye |
| [ui-audit](skills/ui-audit/SKILL.md) | Runs the checks above as one read-only audit and merges the findings |

## Video styles

| Paper cutout | Whiteboard | Stop-motion clay |
| --- | --- | --- |
| ![Paper cutout cat pushing a glass off a table](skills/video-styles/styles/paper-cutout/poster.jpg) | ![The same scene drawn with markers on a whiteboard](skills/video-styles/styles/whiteboard/poster.jpg) | ![The same scene in stop-motion clay](skills/video-styles/styles/clay/poster.jpg) |

Every style has a six-second `sample.mp4`, a recipe with exact values and a working example. Open
`skills/video-styles/gallery.html` locally to compare them side by side.

## Install

Copy the skills you want into your agent's skills folder:

```bash
cp -R skills/ui-quality ~/.claude/skills/
```

## What they need

- `ai-slop-check`: Node.js. `color-palettes` scripts: Python 3.
- `video-styles`: [HyperFrames](https://hyperframes.heygen.com/) and FFmpeg to render. The clay style needs a GPU.
- `ui-audit`: [Morse](https://github.com/Klukvas/morse), which starts its worker, and the third-party `improve-ui` skill.
  Without them use the other skills directly.

The skills refer to each other by name but work separately.

## Licence

[MIT](LICENSE). The video examples load [GSAP](https://gsap.com/) from a CDN; it has its own licence.
