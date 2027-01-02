---
name: landing-effects
description: Choose and build one signature scroll or headline effect for a public page — sticky card stack, background colour shift, scroll-driven video, video inside headline letters — with fallbacks for phones, reduced motion and slow networks. Use when building or refreshing a landing page, storefront or promo page, or when asked "эффект для лендинга", "оживи главную", "анимация при скролле", "вау-эффект". Not for dashboards and working screens (ui-quality) or for videos (video-styles).
---

# Landing effects

For public pages only. Working screens use `ui-quality`.

## Rules for all effects

1. **One effect per page.** Two compete and both lose. Small feedback on buttons and links does not count.
2. **The effect must explain something:** an order of steps, a change of topic, how the product works. If it only
   decorates, leave it out.
3. **The page is complete without it.** Text, order and buttons work with no JavaScript, with `prefers-reduced-motion`,
   and before media loads. Search engines see real text.
4. **Never take over scrolling.** No changed speed, no forced snapping, no trapped wheel. The main button is reachable
   at any moment.
5. **Phone first.** Check at 390 px with a touch device. If it only works with a mouse, it is not for us.
6. **Budget.** Animate transform and opacity, no work in a raw scroll handler, no layout shift, no worse largest
   contentful paint. Measure before and after.
7. Check the product's colours and existing motion first; do not add a library when CSS or what is installed can do it.

## Choosing

| Effect | Explains | Good for | Avoid when |
| --- | --- | --- | --- |
| Sticky stack | Steps or parts, one after another | 3–5 short points of equal weight | Long texts, more than 5 cards |
| Colour shift | One topic ended, another began | Pages with 3–6 large sections | Short pages; colours outside the palette |
| Scroll scrub | A process or a product from all sides | One key scene that is worth the weight | The message must be got in five seconds |
| Video in letters | The mood of the product in the first second | One short word, strong footage | Long or thin headings, languages with a long word |

Name one pick with its reason and what it costs. If none explains anything on this page, say so and add nothing.

## Sticky stack

- Each card is `position: sticky` with a growing `top` (about 12–16 px per card), in normal document order. CSS alone
  is enough; a slight scale of the covered cards (down to ~0.95) is optional through a scroll-driven animation.
- A card must fit the visible height minus the header, otherwise its end is never seen: below that height use a plain list.
- No `overflow: hidden` on the parents: it breaks sticky. Focus moving by keyboard must not land under a covering card.
- Fallback: an ordinary column of cards.

## Colour shift

- Each section owns its background and text colour, so contrast is right at every moment. For a soft change fade the page
  background in ~300–400 ms when a section passes the middle of the screen (`IntersectionObserver`).
- Two or three colours from the product's palette (`color-palettes`), the loud colour is not a background.
- Check text contrast during the change, not only at its ends. The header must stay readable over every section.
- Fallback: static section backgrounds.

## Scroll scrub

- 3–6 seconds, one shot, no sound, no cuts. It moves only with scrolling, in both directions, and a caption says in words
  what is happening.
- Seeking a video needs frequent keyframes (every 1–5 frames); on phones a sequence of 60–120 compressed frames on a canvas
  is often smoother. Budget about 2–3 MB on a phone, loaded only near the section, never for the first screen.
- The pinned stretch is at most about 2–3 screens long. The section has a fixed size from the start.
- Fallback for reduced motion, data saving, slow network or an error: the best frame as a picture with the same caption.
- One per site.

## Video in letters

- Real heading text stays in the page. The video sits behind it; the mask is either `background-clip: text` with a still or
  animated image, or an SVG mask over a `<video muted playsinline loop>`. Check Safari separately.
- One short word, heavy weight, very large. Check every language of the site, and the longest one at 390 px.
- The footage must keep contrast with the page over the whole letter for the whole loop; darken it if not.
- A pause control if it moves longer than five seconds. It stops off screen.
- Use only footage the owner has the right to publish. No customers' photos without their consent.
- Fallback: the same word in a solid colour.

## Text effects

A light alternative when a scroll effect is too much. It counts as the page's one effect and follows the same rules.

| Effect | What it does | Use when |
| --- | --- | --- |
| Word wheel | One word in the headline changes in place | The product serves 3–5 kinds of customer or task |
| Drawn underline or circle | A line draws once under or around the key words | One phrase carries the offer |
| Compare | A divider moves between two versions of the text or picture | Before and after is the offer |
| Scroll fill | Words go from pale to full colour as the reader scrolls | One short statement of up to ~25 words |
| Unmask | The headline rises from behind a line once, on load | A calm start; under ~600 ms |

- Word wheel: reserve the width of the longest word in every language, 2–3 s per word, and stop after one round. Screen
  readers get one full sentence.
- Scroll fill: the pale state still passes contrast, or it is decoration over text that is already readable.
- Never split words into letters for screen readers or for languages that join letters.
- Feedback effects ("Copied", tab highlight, button fill) belong to `ui-quality`, not here.

## Page transitions

For a small public site where people browse works or designs. Not for working screens, sign-up or payment.

- **Shared picture:** the clicked card's picture grows into the next page's main picture. The only one that explains
  something: where the person went. Our first choice.
- **Soft wipe:** the new page fades in from one side in ~250–400 ms. Quiet, suits most sites.
- **Curtain** (curved, block, panel, torn paper, label with the page name): hides the page completely. One campaign or
  portfolio site at most, under ~600 ms, never while data is loading behind it as an excuse for slowness.
- Use the browser's View Transitions; without support the page simply opens. Back, a fast second click, opening in a new
  tab and scroll position work as usual. With reduced motion there is no transition.
- Melting gradients and stretched or liquid letters are for video (`video-styles`), not for a site.

## Which tool

Start with CSS and the browser. Add at most one library, load it only on the page that needs it, and name its weight.

| Need | Tool |
| --- | --- |
| Fades, sticky, wipes, page transitions | CSS, View Transitions, scroll-driven animations |
| Motion tied to state in a React app | Motion |
| A long scene with exact timing | GSAP |
| A designer's vector animation that reacts to the user | Rive; for plain playback Lottie |
| A real 3D object that the visitor turns | Three.js, or React Three Fiber in a React app |
| Many moving sprites in 2D | PixiJS |

Ready-made effect kits (React Bits, Aceternity UI, Magic UI) are a source of the generic look: take an idea, rebuild it in
the product's own style. Smooth-scroll libraries such as Lenis break the rule about never taking over scrolling.

## If the page already has them

- **Parallax:** layers move apart by no more than ~10–20% of the scroll distance, and text never moves against its
  background. Off with reduced motion.
- **Ticker:** slow enough to read a whole phrase (about 30–40 px per second), with a pause control, and nothing in it that
  is not also written elsewhere. Better still, replace it with a plain line.

## Left out on purpose

Image trail, tilt card, cursor label, and letters that are magnetic, repelled or trail the cursor need a mouse. Marquee and sideways scroll distract or lose people. Film grain is
for video. Do not add them unless the owner asks for one by name.

## Before calling it done

Look at the page at 1440 and 390 px, with reduced motion, with JavaScript off, by keyboard, and on a slow network.
Scroll fast, back up, and reload in the middle. Report what the effect explains, its weight, and what happens without it.
