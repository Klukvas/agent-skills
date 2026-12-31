---
name: ui-audit
description: Dispatch a read-only UI audit for a full interface review, /ui-audit or «проверь UI целиком». Covers design consistency, interaction quality, accessibility, generic patterns and visual regressions. For implementation use the Morse design stage.

---

# UI Audit

The main session only dispatches and summarizes. Never inspect source or screenshots, run the app or create internal review subagents in the dispatcher. Read the adjacent morse skill for profile resolution. For standalone review skip branch setup and release. In an authorized repository begin an inspection task, prepare a neutral brief outside the checkout with the scope, local preview instructions and sections 1–5 below, then run the following command using its scripts directory M. Use the existing ID for an active task.

```bash
MORSE_TASK="$ID" MORSE_PACKAGE="$PACKAGE" "$M/run-worker.sh" auto ui-audit "$R" "$BRIEF" "$OUT" medium
```

Only a worker started by the launcher may run the audit. The launcher follows the profile's worker chain and moves to the next worker only when one is out of quota. Missing access or browser, or a chain with no quota left, means report the limitation and any reset times. Never move the audit to another worker by hand or into the main session. A standalone report never authorizes delivery. For implementation the automatic design role follows the same lenses, adds before/after evidence and follows the release contract. Do not dispatch a second audit.

## 1. Pick the surface

Honor the user's scope. If it is broad, pick one deployable app and one surface family that serves a primary task
(the `improve-ui` rule) and say which. Classify it:

- `marketing` — landing, home, storefront, pricing, blog: all three lenses and both short checks below.
- `app` — admin, dashboard, account, checkout, settings: all three and the loud-colour check, judged by `ai-slop-check`'s `app` rules. The
  scanner infers common app paths and accepts explicit scopes. Verify classification and use `--kind app` for an ambiguous app surface. Keep marketing and app findings separate.

## 2. Collect shared evidence once

Use the project's isolated preview, synthetic data and a fresh build. Capture the main pages at 1440 and 390 CSS pixels in all relevant themes and scroll to trigger reveals. Reuse this evidence throughout. For standalone reviews do not require a previous build. For release comparisons follow the supplied screenshot contract. If tools are missing report unverified coverage.

## 3. Run the lenses as one worker

**Ask what to remove first.** For each screen name its one job, then list the elements, fields, steps and repeated text
that job gets done without. Propose removing or hiding each one. Dropping a feature is the owner's call: ask, never
assume.

**Walk the main task.** Go through it on the 390 px view as a newcomer who is interrupted halfway and comes back. At
each step: is the next tap clear, is what was typed still there, what shows when it fails? Trace failures in the code;
a screenshot shows layout, never behaviour.

Read the supplied local skill files directly. Run improve-ui through step 5, ui-quality in review mode, and ai-slop-check through step 4 with the scanner's JSON and strict modes. Compare design contracts and runtime use, keyboard navigation, focus, names, contrast, zoom, touch targets, motion, loading, empty, error and double-submit behavior. Confirm each cited location. Never modify source, add exceptions, write design plans or start another agent. Any unreadable scope is incomplete. Use the actual configured soft budget.

Then run two short checks on the same evidence. They judge use, never taste, and never propose new colours or effects:

- **Loud colour** (`color-palettes`, the 60/30/10 rule and contrast), every surface. Take the product's own accent from its
  tokens; approved colours stay. List each place where the accent appears and what it tells the user there. A finding is an
  accent spent on decoration, an accent that competes with the main action, more than one main action on a screen, or
  text on the accent below its contrast minimum in any state.
- **Landing effects** (`landing-effects`, "Rules for all effects"), `marketing` only and only when an effect already exists.
  A finding is more than one effect on a page, an effect that explains nothing, one that takes over scrolling, or a page
  incomplete without it: no JavaScript, reduced motion, phone. No effect on the page is not a finding.

## 4. Merge

Map every finding to one line:

```
<severity> <location> — <problem> → <fix> [design|quality|slop|colour|effect|remove|flow]
```

Severity:

- `ui-quality` — keep its own severity.
- `improve-ui` — `major` at high confidence, `minor` otherwise.
- `ai-slop-check` — a hard tell is `major`. Soft tells become `minor` lines only when their scope or page is over the
  soft budget; otherwise they appear only in the header count.
- Loud colour — unreadable text or a hidden main action is `major`, the rest `minor`.
- Removal — `minor`; `major` when the extra part stands between the user and the screen's job.
- Main task walk — lost input, a silent failure or no clear next step is `major`, the rest `minor`.
- Landing effects — content or an action unreachable without the effect is `major`, the rest `minor`.

Deduplicate: the same location and the same root cause is one line with both tags, e.g. `[design+slop]`; keep the
more specific fix. When lenses disagree on a fix, the precedence from `ui-quality` decides: accessibility floor >
motion physics > interaction quality > design-system conformance > genericness. Name the losing advice in the line.

## 5. Report

```
<surface> (<kind>)
design: <n> findings · quality: <b> blocker, <M> major, <m> minor · slop: PASS/FAIL (hard x, soft y/budget) · colour: <n> · effects: <n or none> · remove: <n> · flow: <n>

<merged lines, most severe first, at most 15, then "+N more truncated">

Improve first: <one line — the highest-leverage finding and why>
Not checked: <device-only checks, visual pass, lenses that failed to run>
```

Standalone report only. The dispatcher can ask which findings to address. For release work return the required evidence without prompting.

## 6. Hand off fixes

Return fixes to Morse for a scoped dev worker. Recheck the new revision. Preserve separate Work approvals and Pet autonomy.
