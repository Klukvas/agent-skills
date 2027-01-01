---
name: ai-slop-check
description: Check a web UI for 27 design tells (20 core and 7 extended, including cream backgrounds, sparkle icons, emoji as icons, template violet accent, eyebrows, hero and shadow glows, three icon cards, made-up stats, transition-all, leftover placeholders…) and keep them minimal. Use when asked whether a site, landing or storefront looks AI-generated or generic ("AI slop", "выглядит как ИИ", "шаблонно"), before shipping a redesign, or after building a landing page or hero.
---

# AI slop check

Each tell is fine on its own. A page reads as generated when several pile up on one surface.
**Pass = zero hard tells and at most the configured number of soft rules (default four)** per scope, and per page in the visual pass. Every remaining tell
is a deliberate choice with a reason.

For design direction use `frontend-design`; this skill is the check after it.

In an orchestrated session delegate checks to the primary worker. Inside an audit return findings only. Never edit the repository or add exceptions automatically during checks.

## 1. Scan

From anywhere inside the project (the root is the git top level):

```bash
node ~/.claude/skills/ai-slop-check/scan.mjs                  # every scope
node ~/.claude/skills/ai-slop-check/scan.mjs --scope <name>   # one scope
node ~/.claude/skills/ai-slop-check/scan.mjs --json           # every hit
node ~/.claude/skills/ai-slop-check/scan.mjs --strict         # exit 1 unless every scope passes; exit 2 = incomplete coverage or scan error
```

It reads markup, scripts and styles, the user-facing text in them and copy JSON (locale, message and content files),
in English, Ukrainian and Russian. Comments, tests, stories, build output, dependencies and the root `scripts/` are
skipped. Each finding prints `look:` (what the tell is) and `fix:` (what to do instead). A `~` before a hit means that
hit alone is a lighter severity than the rule's verdict. Read the `warnings:` block: skipped files and allowlist
entries that match nothing.

| # | Tell | Severity | # | Tell | Severity |
|---|------|----------|---|------|----------|
| 1 | Arrows on every button | soft | 11 | Blurry and coloured shadow glows | hard |
| 2 | Little dots between words | soft | 12 | Instrument Serif | hard |
| 3 | Overusing eyebrows | soft | 13 | Colored left borders | soft |
| 4 | Cream backgrounds | soft | 14 | Three icon cards in a row | soft |
| 5 | One italic word in the headline | soft | 15 | Pills above the headline | soft |
| 6 | Sparkle icons (hard in copy, hero, badges) | hard | 16 | The word "real" | soft |
| 7 | Everything in a card | soft | 17 | Made up stats | hard |
| 8 | The word "quiet" | soft | 18 | Two word sentences | soft |
| 9 | Numbered sections | soft | 19 | Sections fading on a scroll | soft |
| 10 | Pulsing green dots | soft | 20 | Dithering | hard |

Extended tells are not from the source list; the soft ones share the soft budget: E1 gradient text and purple-to-blue gradients (soft),
E2 made-up social proof such as placeholder avatars and "Trusted by" strips (hard), E3 stock AI verbs such as
supercharge or seamless (soft), E4 component-kit and template defaults left untouched: shadcn theme, indigo/violet
accent, starter page title (soft), E5 emoji used as icons (soft), E6 `transition-all` and cards that zoom on hover
(soft), E7 leftover placeholders
in visible copy: lorem ipsum, TBD, TODO, `[Name]` brackets, `{name}` left in a static HTML page, a price with no
number, 000-000 phones (hard; an intended one goes to the allowlist). Rules live in `rules.mjs` and `rules-extended.mjs`, their longer detectors in `rule-detectors.mjs`.

**App surfaces** (admin, dashboards, account, checkout) follow other conventions: in a scope of kind `app` the tells 3,
7, 9, 13, 14 and E3 are off, and 6 and 11 are soft. Mark such scopes in the project config (step 6); without one, infer app and marketing groups from paths and controls. For ambiguous surfaces use `--kind app` or `--kind marketing`. Never count incomplete coverage as PASS.

## 2. Judge every hit

A hit is a lead, not a verdict. Open the file and decide:

- **A real violet brand** hit by E4: allowlist `untouched-defaults` with the brand as the reason.
- **A real tell**: goes in the report with `file:line` and the fix.
- **A justified use or a false positive** (an alert stripe, a blockquote, a skeleton that pulses, a mocked dashboard in
  a screenshot, a brand that chose its serif): add an allowlist entry with its reason and list it in the report. For a
  hard tell, propose the entry instead of adding it.
- **A heuristic that misfires across projects**: propose the change to the rule in the report. Do not edit the global
  skill in the middle of a project task.

Mockups and reference designs (`design/`, `docs/`) count when they are what will be built; say so.

## 3. Look at the pages

Tells 3, 5, 7, 9, 14 and 15 are about composition; code shows them only partly. Start the dev server the project's way
(in the desktop app, `preview_start` from `.claude/launch.json`, or the `run` skill). Screenshot the main pages, home
or landing first, at 1440 and 390 px wide, in each theme the site has. Scroll every page to the bottom so reveal
animations fire. On each page count the soft tells: exceeding the configured soft budget on a page fails it, even if the scanner passes.
Ask: does every block sit in a bordered box, is there a row of three icon cards, an uppercase label above more than one
heading, a pill above the H1, an italic word in a headline, numbered sections, a glow, a pulsing dot, a dithered
picture, a number nobody can back up, an emoji standing in for an icon?

Look also for these; the scanner does not see them. Each counts as one soft tell on a marketing page:
- a fake terminal or code window on a product that is not for developers;
- blurred colour orbs or a dot grid behind the hero;
- neon accents on black, or a set of pastel cards, with no link to the product;
- a list where every line starts with the same checkmark;
- "It's not X, it's Y" sentences;
- no real screen, photo or demo of the product anywhere on the page.

Missing terms or privacy links on a site that takes sign-ups or money are not a style matter: report them separately.
Do not count white backgrounds, a common icon set, a popular font, rounded corners or three price plans by themselves.

Then look at the logo and the name. Swap in a stranger's: if nothing else on the page starts to look out of place,
report it as "generic", even with zero hits. If no server can start, write "visual pass: not checked".

## 4. Report

First line, one per scope: `<scope>: PASS/FAIL (hard x, soft y/budget)`. Then at most five bullets: the real tells with
`file:line` → fix, allowlist entries added or proposed, visual findings per page, what was not checked.

**Done** = every scope passes, or every open hit is explained in the report; the visual pass is done or marked not
checked.

## 5. Fix or propose

- Asked to check: report only.
- Asked to fix, or while building UI: fix local copy and markup yourself (labels, arrows, dots, words, stats, eyebrows,
  pills, reveal classes). Propose, do not slip in, changes to design tokens, fonts, the hero composition or shared theme
  values: they are design decisions.
- Fix by removing or simplifying. Do not swap a tell for its opposite or for a new decorative device: a plain layout
  that says what the offer is beats an unusual one.
- Never fix a tell by landing on the neutral template look (white page, grey cards, black button, default font). Keep
  or bring forward what is specific to this product.
- Do not invent facts to fill a slot: brand or people names, prices, addresses, dates, equipment or product claims. Use
  a clearly marked placeholder such as `[Studio name]`, or leave the slot out. Tells 17 and E2 catch only stats and
  social proof.
- Follow the project's own rules (`CLAUDE.md`, `AGENTS.md`): colors and fonts through its tokens, copy through its i18n
  files in every locale, client or brand work in its overlay.

**While building** a hero, landing or storefront page: before writing it, name the soft tells you choose on purpose
(within the configured budget). After writing it, run the scanner and fix new hits before reporting done.

## 6. Project config (first run)

Propose `.ai-slop.json` at the project root when the project mixes surfaces, has clients or needs exceptions:

```json
{
  "scopes": [
    { "name": "site", "kind": "marketing", "paths": ["apps/web/src", "packages/ui/src"] },
    { "name": "admin", "kind": "app", "paths": ["apps/admin/src"] },
    { "name": "{*}", "kind": "marketing", "paths": ["clients/*/files"] }
  ],
  "ignore": ["apps/web/src/test-support"],
  "softBudget": 4,
  "allowlist": [
    { "rule": "left-borders", "path": "packages/ui/src/alert.tsx", "reason": "Alert stripe." }
  ]
}
```

- `scopes`: separate verdicts, each with `name`, `paths` and `kind` (`marketing` by default, or `app`). One `*` segment
  in a path makes one scope per folder, its name put in place of `{*}`.
- `ignore`: path prefixes to skip.
- `allowlist`: `rule` (an id from the rules files), `path` prefix, optional `contains` (a substring of the hit line) and
  a one-sentence `reason`. An unknown rule id stops the scan.
