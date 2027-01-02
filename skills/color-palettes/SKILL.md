---
name: color-palettes
description: Choose or check a colour palette for a new site, app screen, landing page or video — ready palettes with checked contrast, the 60/30/10 rule, and where the loud colour may go. Use when colours are not decided yet, when a page has too many bright spots, or when asked "подбери цвета", "палитра", "какие цвета", "цвета для сайта/видео". Not for a product whose colours are already approved, except to check how they are used.
---

# Colour palettes

## The rule: 60 / 30 / 10

- **60% base.** Background and large surfaces. Quiet.
- **30% second.** Text, headings, header, footer, dark sections.
- **10% loud.** One colour that marks what the person should press or notice first.

The shares are a feel, not a measurement. What matters is the last one:

1. The loud colour belongs to the main action and to the one state that must be seen. One main button per screen.
2. Do not spend it on decoration: icons, borders, badges, headings, charts and illustrations take the base or the second.
3. If removing the loud colour from a place changes nothing for the user, remove it.
4. Error, warning and success keep their own colours. If the loud colour is red, an error also needs an icon and words.
5. Meaning never rests on colour alone.

## Before choosing

- **The product already has approved colours or tokens: use them.** Do not replace them with a palette from here. Only check
  the rule above and the contrast.
- **No beige, cream or sand backgrounds** in a product interface: they are the most common default of generated pages. Use white or neutral grey.
- Check the choice against the neighbours in the niche: do not land on the competitor's colour.

## Palettes

Values are in `palettes.json`, the visual page is `preview.html`.

| Palette | id | Good for | Avoid for |
| --- | --- | --- | --- |
| Navy and red | `navy-red` | Reliable services: documents, bookings, finance | Screens full of errors: the accent competes with error red |
| Deep teal and orange | `teal-orange` | Dark dashboards, developer tools, video and social cards | Weddings, print documents, long reading |
| Gold and cobalt | `gold-cobalt` | One advertising page, launch video, poster | Any working screen |
| Obsidian and red | `obsidian-red` | Services and dark panels | Screens full of errors: the accent competes with error red |
| Raspberry and butter | `raspberry-butter` | Ads and videos | Working screens |
| Charcoal, violet and lime | `charcoal-violet-lime` | Video and social only | Websites and working screens |
| Black, ocean and ice blue | `black-ocean-ice` | Gadgets, developer tools, dark product pages | Weddings, print documents, long reading |
| Black, forest and mint | `black-forest-mint` | Clothing, nature, sport, money or success themes | Screens with many success states: the accent looks like success green |
| Black, royal purple and hot pink | `black-purple-pink` | Fitness, music, events, video and social | Finance, documents, calm services |
| Polar white, glacier blue and racing red | `polar-glacier-red` | Light product pages, gadgets, travel, delivery | Screens full of errors: the accent competes with error red |
| Matte black, storm grey and safety orange | `black-storm-orange` | Tools, equipment, dark dashboards | Screens full of warnings |
| Dark brown and gold | `brown-gold` | Premium services, jewellery, wellbeing, evening events | Dense working screens |
| Dark brown, chocolate and neon orange | `brown-chocolate-orange` | Coffee, food, audio, courses, evening pages | Screens full of warnings: the accent competes with warning orange |
| Matte black, stone grey and lime | `black-stone-lime` | Travel, outdoor gear, sport, technical products | Screens with many success states: the accent is close to success green |
| Matte black, ocean green and neon red | `black-ocean-red` | Clothing, shops, seasonal offers | Screens full of errors: the accent competes with error red |
| White, forest green and hot pink | `white-forest-pink` | Food, flowers, gifts, shops | Finance, documents, calm services |

- `obsidian-red`: text on the red is black; white on it fails (4.2).
- `raspberry-butter`: the pink passes on the raspberry only just, so `muted` equals `text`; separate by size and weight.
- `charcoal-violet-lime`: the violet is a fill with white text on it, never text on charcoal (3.1). On a website it reads
  as a template colour and `ai-slop-check` may flag it. `second` is a fill in this palette; text uses `text`.
- `black-ocean-ice`: text on the ocean green is black; white on it fails (4.35).
- `black-purple-pink`: text on the pink is dark; white on it fails, although the reference video uses it. The purple is
  too close to the black to separate blocks by itself: add a line or space. On a website purple may be flagged by
  `ai-slop-check`.
- `black-forest-mint`: the forest green is also close to the black; give success states an icon and words.
- `polar-glacier-red`: the glacier blue is a fill with dark text on it, never text on white.
- `black-storm-orange`: the reference uses the grey as the base, but orange on it is too weak (about 2), so here black is
  the base and the grey is the second. Text on the orange is dark.
- `brown-chocolate-orange`, `black-stone-lime`, `black-ocean-red`: text on the loud colour is dark; white on it fails in all
  three. The chocolate is close to the base: add a line or space between blocks.
- `white-forest-pink`: the reference has a vanilla base; here it is neutral white. Text on the pink is dark, and the pink is
  never small text on white.

Offer the two that fit best, name your own pick with one reason, show them in the preview and wait for the choice.
If none fits, build a new one from the product's subject and run it through the check.

## Applying

- Put the values into the project's tokens by role (`base`, `surface`, `second`, `text`, `muted`, `line`, `accent`,
  `on-accent`), never as raw hex in components.
- Text on the loud colour is `on_accent`. White on orange fails (2.4 with a minimum of 4.5), so it is dark there.
- Derive hover, pressed, focus and disabled from the role and check them too. The other theme needs its own values,
  not an inversion.
- In video the same shares hold per shot. In an illustrated style (`video-styles`) its recipe decides where these colours may go.

## Checking

Run `python3 check.py` after any change to `palettes.json`, or `python3 check.py <file>` for a new palette in the same
format. It checks 4.5 for text and 3.0 for the accent as a shape. Then look at real screens: name every place where the
loud colour appears and what it tells the user there.

## Adding a palette

Only after the owner has seen it and kept it: a `palettes.json` entry, a table row, a green check, a rebuilt preview
(`python3 build_preview.py`).
