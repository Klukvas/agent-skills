---
name: ui-quality
description: UI quality for a screen, form, modal, sheet, table, list, toast, or navigation flow you build or review — loading skeletons, undo with a restore path, touch targets, safe-area insets, tabular numbers, one-time-code fields, form double-submit guards, interruptible motion, empty/error states, long and large data, plus triggered patterns like optimistic updates, command menus, delete collapse, toast stack, checkmark draw, drag lift, button label morph, icon swap, number roll, tab glide or step slide (интерфейс, вёрстка, экран).
---

# UI Quality

The pass that runs after a feature works: what a surface shows while loading, what it does when the user is impatient or acts mid-motion, and how it avoids losing data or charging twice.

## When to use / when not to

Use for a user-facing screen, form, modal, sheet, table, list, toast, or navigation flow — building or reviewing — and for a UI diff, screenshot, or running app when UX quality findings are wanted (интерфейс, вёрстка, экран).

Skip for backend-only work (API, jobs, migrations), CLI or log output, video and HyperFrames compositions, docs and prose, and aesthetic direction — that last one is `frontend-design`.

## Two modes

**Build mode.** Enumerate the surfaces in the change first — `form, modal, sheet/overlay, list/feed, table/detail, navigation, toast` — then apply rules 1–10 wherever the surface exists, and conditionals only where their trigger is true.

**Review mode.** List the surfaces, walk the rules, report findings, produce the skip lines. Do not refactor unless asked.

**Check protocol.** Run each check on the platform it names. When the device, network, or backend is unavailable, record `unverified — needs <device|network|server>`. An unrun check is never a pass. The work is done when every enumerated surface carries a result — a pass with evidence, or an `unverified` line.

## Must rules

1. **Loading shows a skeleton matched to the final layout.** Any fetch filling a list, card, table, or detail view renders a placeholder with the same row height, column count, and block sizes — derived from the data contract you already have, not guessed. Show it after ~150–300 ms so a fast response does not flash. A spinner suits long indeterminate work; a full-page spinner that replaces a known layout does not. No shift when data lands. *Check:* throttle the network, then watch the frames after data arrives.

2. **Undo instead of confirm — only where a restore path exists.** Archive and delete-from-list revert through a soft delete or a deferred commit; the toast's Undo stays reachable 5–8 s and calls that restore — it does not merely close itself. Name the mechanism in the finding (`deleted_at`, `POST /items/:id/restore`). Where the delete is hard and there is no row to restore, the confirm dialog is the correct control. *Check:* click Undo, confirm the record is back.

3. **Touch targets: measure the hit box, not the drawing.** Measure the box that receives the pointer: the element's own rect when the element itself is the target, and the overlay's box when a `::after` pseudo-element does the work — `getBoundingClientRect()` reports only the element, so read the overlay with the DevTools element picker or add the `::after` inset from `getComputedStyle(el, "::after")` to the element rect. WCAG 2.2 SC 2.5.8 (AA) is 24×24 CSS px, and smaller targets pass when spaced — a 24 px circle centred on each target must not intersect its neighbour; inline text links and UA-drawn controls are exempt. SC 2.5.5 (AAA) is 44×44 CSS px. Apple HIG asks 44×44 pt, Material 48×48 dp: `pt` in CSS is 4/3 px (44 pt = 58.67 px) and `dp` is not a CSS unit, so those numbers never go into a stylesheet verbatim.

   ```css
   /* 24px icon drawn inside a 44x44 hit box */
   .icon-button { position: relative; }
   .icon-button::after { content: ""; position: absolute; inset: -10px; }
   ```

   *Check:* read the computed box, then tap the icon at the screen edge with a thumb.

4. **Safe-area insets.** Fixed and sticky bars, sheets, and full-screen containers use `env(safe-area-inset-*)`; nothing actionable under a notch or the home indicator.

   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
   ```

   ```css
   .bottom-bar { padding-bottom: max(16px, env(safe-area-inset-bottom)); }
   ```

   *Check:* on a notched device. Headless Chrome resolves `env(safe-area-inset-bottom)` to `0px`, so a desktop preview cannot pass this check — record `unverified — needs device`.

5. **Tabular numbers.** `font-variant-numeric: tabular-nums` on numbers that update in place or align in columns: timers, counters, prices, table cells, progress percentages. *Check:* digits keep their width as the value changes.

6. **One-time-code field.** `autocomplete="one-time-code"` plus `inputmode="numeric"`; a single field is preferred, and a multi-box variant must survive a paste.

   ```html
   <!-- single field, the default -->
   <input id="code" autocomplete="one-time-code" inputmode="numeric" />
   ```

   ```js
   // multi-box variant
   const cells = [...document.querySelectorAll("input[data-otp]")];
   cells.forEach((cell) => cell.addEventListener("paste", (event) => {
     const code = event.clipboardData.getData("text").replace(/\s/g, "");
     if (code.length !== cells.length) return; // short paste stays in this cell
     event.preventDefault();
     cells.forEach((box, i) => { box.value = code[i]; });
     cells[cells.length - 1].focus();
   }));
   ```

   Strip whitespace, not `\D`, unless the code is numeric by contract. *Check:* request a code on a phone and accept the SMS suggestion; paste a code.

7. **Double-submit guard; idempotency is the server's contract.** The client disables or guards the trigger while in flight — that alone stops nothing at the network layer. The server persists the key with a payload fingerprint and replays the stored response on retry.

   ```js
   const form = document.querySelector("#order-form");
   const button = form.querySelector("button[type=submit]");
   const draft = { idempotencyKey: crypto.randomUUID() }; // once per draft, not per click

   form.addEventListener("submit", async (event) => {
     event.preventDefault();
     if (button.disabled) return;                         // second click is ignored
     button.disabled = true;
     const order = Object.fromEntries(new FormData(form)); // payload captured at submit
     try {
       await fetch("/api/orders", {
         method: "POST",
         headers: { "Idempotency-Key": draft.idempotencyKey },
         body: JSON.stringify(order) });
     } finally { button.disabled = false; }               // a retry reuses the same key
   });
   ```

   Every retry of the same draft reuses `draft.idempotencyKey`. `crypto.randomUUID()` needs a secure context: it is `undefined` on `http://192.168.x.x:3000`, so mint server-side on the first attempt or use the `uuid` package. *Check:* double-click submit, then retry a timed-out request; confirm one row.

8. **Motion is interruptible and reduced-motion aware.** Any transition the user can trigger mid-flight — open/close, expand, drag, sheet, route change — accepts a new target at any moment: spring- or velocity-based, retargetable, never a `setTimeout` chain. Every animation honours `prefers-reduced-motion`: keep the feedback and drop the travel, replacing movement with a short cross-fade (~150 ms). No information is carried by motion alone. *Check:* toggle rapidly, reverse a drag halfway, find the media query in the diff. Physics: see `apple-design` and `emil-design-eng`.

9. **Empty, error, and offline states exist.** A zero-result filter names the next action; a failed request offers retry and preserves typed input; offline says what still works and what will be sent later. A failed load never looks like empty or zero: no "No items yet", no `0` total. Totals and "recent" lists are computed over all data (a server aggregate or query), not over the loaded page. *Check:* force a zero-result filter, then fail the request with DevTools offline; load more than one page of data and compare totals and "recent" with the full set.

10. **The screen survives bad data.** Feed it a name of 100+ characters, 0, 1 and 1000 rows, amounts in the millions, and the longest language the site ships. Text wraps or truncates with the full value reachable, nothing overlaps or scrolls sideways, and the main action stays on screen. Buttons and columns take no fixed width; flex and grid children that hold text get `min-width: 0`. *Check:* seed each case and look at 390 and 1440 px.

## Conditional patterns

Apply a pattern only when you can name the artefact that makes its trigger true. Otherwise skip it, and record a skip line only for patterns whose surface appears in the diff: `skipped: command menu, predictive back — no nav or Android surface in this diff`.

- **Optimistic update.** Trigger: a single request whose failure is reversible and visible — toggle, like, rename, reorder. Skip for payments, validation-gated writes, and any write whose failure would strand the UI.
- **Command menu.** Trigger: ≥10 actions on one surface, or ≥3 shortcuts already documented. Skip below that.
- **Shortcut hints.** Trigger: the shortcut exists. Show it in menus and tooltips beside the label. Skip inventing shortcuts to satisfy the pattern.
- **Stale-while-revalidate.** Trigger: a client cache — SWR, TanStack Query. Paint cached data instantly, revalidate in the background, expose staleness. Skip when views are one-shot fetches. `Cache-Control: stale-while-revalidate` is an HTTP cache directive (RFC 5861) and does nothing for an in-memory store.
- **Pre-rendering.** Trigger: the next destination is predictable (list → detail, step → step). Prefetch or use `Speculation Rules`. Skip on cold one-shot pages and unpredictable destinations.
- **BlurHash or LQIP.** Trigger: remote images in feeds or grids with reserved space. BlurHash is a ~20–30 character string decoded client-side; LQIP is an inlined low-res raster or dominant colour. Pick one. Skip for icons and text-only pages.
- **View transitions.** Trigger: the same `view-transition-name` on the element in both states or routes — without a name you get only the default root cross-fade. Must degrade without the API. Skip where re-render is already instant.
- **Swipe-to-dismiss sheet.** Trigger: touch surface with a bottom sheet. Needs velocity-aware dismissal, rubber-banding at the limit, and drag-back-up to cancel. Skip on pointer-only layouts and for sheets holding unsaved input.
- **Balanced headlines.** Trigger: display heading of a few lines. `text-wrap: balance` on display headings only. Skip on body copy.
- **Predictive back.** Trigger: an Android app targeting API 36 — back is on by default there, `onBackPressed` stops being called and `KEYCODE_BACK` stops being dispatched; intercept via `OnBackPressedCallback`/`OnBackInvokedCallback` (Compose `PredictiveBackHandler`) and drive custom motion from `BackEventCompat.progress`. `android:enableOnBackInvokedCallback="false"` is a temporary opt-out. Skip on web, where there is nothing to preview.
- **Continuous corners.** Trigger: large-radius cards and sheets. `corner-shape: squircle` is progressive enhancement with a `border-radius` fallback. Skip small radii, where the difference is invisible.
- **Nested hover menus.** Trigger: a pointer device with submenus. Keep the pointer path from trigger to submenu open — safe triangle, or a 150–300 ms close delay. Skip touch-first layouts.
- **Delete collapse.** Trigger: a row or tile leaves a visible list. Fade it, then close the gap in ~200–250 ms so the eye sees which item went; the rows below move by transform (FLIP or the library's layout animation) where the list is long. Start after the delete is accepted, or optimistically with a rollback that puts the row back in place. Move focus to the next row. Pairs with rule 2. Skip for bulk deletes over ~10 rows: remove them at once.
- **Toast stack.** Trigger: two or more toasts can be on screen together. Newest in front, older ones scaled and offset behind it, at most three visible; expand on hover or focus and pause the timers. Errors and toasts with Undo never get buried or expire while covered. Use CSS transitions, not keyframes, so a new toast retargets the stack. Skip when the app shows one toast at a time.
- **Checkmark draw.** Trigger: a rare, meaningful success — a reply sent, an upload finished, a payment confirmed. Draw the stroke once in ~300–400 ms after the server confirms, never before, with text beside it. If a progress ring was already showing, close that ring and draw the check inside it instead of swapping elements; on failure the ring turns into the error state, never a check. Skip for frequent actions such as autosave or toggles.
- **Drag lift.** Trigger: items the user drags to reorder or place. On pick-up raise the item with a small scale (~1.02–1.05) and shadow, track the pointer 1:1, show where it will land, settle on drop, return on cancel or Escape. Requires a keyboard or button path to the same result. Skip where nothing is draggable; do not add dragging for the effect.
- **Button label morph.** Trigger: a button that runs a request and stays on screen — sign in, save, pay. Move from "Save" to "Saving…" to "Saved" in place: crossfade the label and animate the width in ~150–250 ms, no layout shift around the button. The label follows the real request state, never a timer; on failure it returns to the original label with the error next to it. Announce the change through a live region and keep the double-submit guard. Per-letter movement is optional polish, not a reason to add a library. Skip when success navigates away at once.
- **Icon swap through blur.** Trigger: one icon button with two states — menu/close, copy/copied, play/pause, show/hide. Crossfade both icons in the same box with a small scale and ~2–4 px blur in ~150–200 ms; the hit area does not move, and the accessible name or pressed state changes with the icon. Skip for icons that change without a user action and for long lists that switch many icons at once.
- **Number roll (odometer).** Trigger: a single key number that changes while the user watches — a live counter, a total after a filter or plan switch. Roll only the digits that changed in ~200–400 ms with tabular numbers and reserved width; expose the final value once to screen readers. Skip on first load (no count-up from zero), in tables, for numbers that change more than about once a second, and for a price at the moment of payment.
- **Tab glide.** Trigger: tabs or a segmented control where the user switches views in place. One shared highlight moves and resizes to the chosen tab by transform in ~150–250 ms and retargets if another tab is picked mid-flight. Selection and content switch at once; the highlight never delays them. Place it without animation on first load and after resize, keep it correct when the tab row scrolls or labels change length, and keep the selected state readable without colour or motion. Arrow keys work as in any tablist. Skip for page navigation that reloads the whole view.
- **Step slide.** Trigger: a multi-step form or wizard. Next brings the new step in from the right, Back from the left (mirrored in RTL), a short ~16–32 px shift with a fade in ~200–250 ms rather than a full-width sweep. Keep entered data, move focus to the new step's heading, and let browser Back match the direction. With reduced motion use a plain fade. Skip for ordinary page navigation and for steps that only reveal one more field.
- **Search.** Trigger: a list or catalogue people look things up in. Suggestions appear as the person types (wait ~150–250 ms, drop outdated answers), the matching part is marked, arrows and Enter work, Escape closes. Keep recent searches where that is not private. Filters sit next to the field as chips with the number of results, and the query with its filters lives in the URL. A typo is corrected with "Showing results for …" and a way back to the exact words. Nothing found: repeat the query, offer to clear filters or 2–3 near options. Voice, flashlight and terminal looks are decoration. Skip for lists that fit on one screen.
- **Expanding nav item.** Trigger: a bottom bar or compact icon menu with 3–5 destinations. The active item opens into icon plus label while the others stay icons; animate in ~200 ms and retarget on a fast second tap. Every icon keeps an accessible name and its hit area. Skip when all labels fit: visible labels are clearer.

## Easy to understand

Questions for a new screen or flow, based on the known UX laws. A "no" is a finding only if you can name what the user gets wrong or loses.

- **Familiar:** do the cart, search, settings and login look and sit where people expect them from other sites? Be original in the look, not in the controls.
- **Grouped:** is related content closer together than unrelated content, or inside one shared area? A label sits next to its own field.
- **Same look, same behaviour:** does everything that looks like a button act like one, and nothing else look like it?
- **One thing stands out:** can you name the main thing on the screen in two seconds? If three things shout, none does.
- **Revealed in steps:** are rare options behind "More" or a later step, with the common path short?
- **Chosen, not remembered:** do lists, recent items, hints and the earlier answers stay visible, so nobody has to recall them from another screen?
- **The system does the work:** are defaults, known data and calculations filled in instead of asked?
- **Forgiving input:** are spaces, dashes, letter case and phone formats accepted and cleaned up?
- **Ready default:** is the most common choice already selected? Only a free or neutral one: never a paid extra, a longer plan or a consent.
- **No lesson first:** can people start at once, with a hint at the place where it is needed, instead of a tour in a window? They close tours unread.
- **Ends of the list:** are the most important items first and last in a menu or list, not in the middle?
- **Labels at the thing:** do chart lines and steps carry their name right there, rather than in a separate legend?
- **Visible progress:** does a long flow show how far the user is and what is left?
- **A good ending:** does the last screen say what happened and what comes next, rather than drop the user on an empty page?

## Calm motion

Motion that feels busy is usually too slow, too far or endless. Check what already moves; these are limits, not a list of things to add. Times are starting points and the project's motion tokens win.

- **Menus and dropdowns** open in ~120–180 ms and close no slower. Longer reads as lag.
- **Entrances travel little:** ~8–16 px with a fade, not a slide across the screen.
- **Views crossfade.** No blank frame between two tabs, charts or states: the old one stays until the new one is ready.
- **Hover zoom is tiny:** up to ~1.02–1.03, inside a clipped frame, and only on something that can be clicked. `ai-slop-check` E6 flags the habit.
- **Same kind, same timing.** Cards, menus or dialogs of one kind share one duration and one easing.
- **Errors are calm.** They appear in place with a short fade: no bounce, no shake, least of all for payment.
- **Attention pulses stop** after two. An endless pulse reads as an alarm.
- **The more often, the less motion.** An action done dozens of times a day (keyboard selection, search list, switching rows) answers at once, without animation. Save motion for rare events.
- **Late spinner.** In a button or small area show it only after ~300 ms, then keep it at least ~400 ms, so that it never flashes.

## Polish pass

Small defects to look for once the rules above pass. Report them as `minor` or `nit`, except where noted. The project's own tokens win.

- **Fewer alignment lines.** Icon, heading, text and button in one block share one left edge; count the edges and remove the stray one.
- **The next step is big and near.** In a dialog the main button is wide and close to the content; a small cross in the corner is never the only way out.
- **Short menus.** Show the 3–5 common actions first and put the rest under "More". A long list needs groups or search.
- **Every press answers within ~100 ms,** and the result or a progress state is visible within ~400 ms.
- **Neutrals share one hue.** Warm and cool greys are not mixed on one screen.
- **Buttons stay on one line** at 320–390 px in the longest language. Shorten the label or stack the buttons; do not shrink the text.
- **Focus ring is kept.** No `outline: none` without a visible `:focus-visible` replacement (`major`).
- **Small text is not thin.** Below ~18 px use weight 400 or more.
- **Full-height screens use `svh`** with a `vh` fallback: under `100vh` the phone's address bar hides the bottom button (`major` when it does).
- **Overlapping items fade as a group.** Put opacity on the parent, otherwise the overlaps show through.
- **Row highlight extends outward.** The selected background grows past the text, so the label stays on the same line as its neighbours.
- **Shadows on a coloured background** take a darker tone of that colour, not grey or black.
- **Fades over photos are eased** with several stops, so no hard line shows where the gradient ends.
- **Codes and keys** use `font-variant-numeric: slashed-zero` if the font has it, so 0 and O differ.
- **Large quotes** hang the opening mark outside the text edge.
- **Public pages have their own title, description and preview image**; paste the link into a chat to see it.

## Whole-site check

Before the first launch of a public site, or when asked to check the whole site. Skip for a single screen. Crawl the running site; do not judge from code alone.

- **No dead links.** Every internal link, the footer included, opens a real page; no `href="#"` and no empty pages. External links answer.
- **No dead buttons.** Press each one: something visible happens, and success and failure both say so in words (rule 9).
- **Navigation matches the site.** No items for pages that do not exist. On a phone the menu opens, closes and reaches every section.
- **Own 404 page** with a way back, served with status 404, not 200.
- **Logo leads home.** Phone numbers are `tel:` links, email addresses are `mailto:` links.
- **Favicon and app icon** are the product's own, not the framework's.
- **Copyright year** comes from the current date, or is left out.
- **Images** are sized for the place they fill, in a modern format, lazy below the first screen. Name the heaviest files with their weight.
- **No sideways scroll on any page** at 320 and 390 px, not only on the home page (rule 10).
- Titles, descriptions and preview images: see Polish pass. Leftover placeholder text: `ai-slop-check`, E7.

Dead links and buttons are `major`, or `blocker` on the path to sign-up or payment. The rest are `minor`.

## Do not cargo-cult

A pattern that does not apply is a defect, not a bonus. Forcing it to show coverage — a command menu on a 3-action page, a skeleton for data already in memory — ships noise the user pays for, and a silent skip hides a judgement call the reviewer cannot audit.

Match the interaction to the platform the surface runs on: hover menus for pointers, back gestures for Android.

## Conflicts and overlaps

- Physics and motion craft: `apple-design`, `emil-design-eng`. They define how a transition feels; rule 8 only requires that it can be retargeted.
- Aesthetic direction, palette, typography as identity: `frontend-design`.
- WCAG rule text: `web-design-guidelines` fetches its rules from a remote URL and, given no argument, asks which files to review. When it is not loaded, the numbers inline in rules 3–4 are the floor; do not ask which files to review.
- Audit methodology and implementation plans: `improve-ui` is read-only on product source — run it first, then apply its plans here, in build mode.
- Output format: this file's format wins in review mode. `emil-design-eng` mandates a Before/After table and `web-design-guidelines` has its own terse format; three shapes fire on "review my UI". Keep their content, report it in the lines below.
- Precedence: accessibility floor (rules 3–4 here, or `web-design-guidelines` when loaded) > motion physics > this file > aesthetic preference.

## Review output format

One finding per line. Location is `<file>:<line>` with a diff, or `<screen> › <selector>` when reviewing a running app.

```
<severity> <location> — <what is wrong> → <concrete fix>
```

```
blocker src/components/PayButton.tsx:88 — submit fires twice and no server dedupe exists → mint the key at draft creation, persist key + fingerprint server-side, disable while pending
major src/components/OrderList.tsx:42 — spinner then rows shift when data lands → 6 skeleton rows at the final row height after 200 ms
minor src/components/Price.tsx:12 — column-aligned price lacks tabular-nums → add font-variant-numeric: tabular-nums
nit src/components/Sheet.tsx:31 — 300ms close → 200ms ease-out, matching the open
```

- `blocker` — data written twice, a control unreachable, or content unreadable on a real device.
- `major` — a rule missing where its surface clearly exists.
- `minor` — weak but shippable.
- `nit` — taste level, no behavior change.

Default severity when a rule is simply absent: rule 7 → `blocker`; rules 1, 2, 3, 9, 10 → `major`; rules 5, 8 → `minor`; rule 4 → `blocker` on a device, `major` while `unverified`. Report a repeated defect once, listing the extra locations after the first.

Cap at 15 findings: keep the top by severity and append `+N more truncated`. Quote the line or selector you evaluated — a finding you cannot locate is not a finding. Close with the skip lines. If nothing is found, list what was checked.

## Support status

Support facts here are as of 2026-10. Check caniuse or MDN before relying on `corner-shape`, `text-wrap: balance` line caps (Chromium 6, Firefox 10, WebKit uncapped), cross-document `@view-transition`, or `Speculation Rules` (Chromium-only at the time of writing), and ship them as progressive enhancement.
