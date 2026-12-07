# more print: landing page

## goal
One page showing Ninon's print work (posters, flyers, editorial, merch), from the hand-drawn
car wash poster she made at 13 with Klement (director, best friend) to today.
Audience: a film production company (Bacon). Message: print designer with a real film link.
MVP live with 8–12 prints; the rest gets added later through data only.

## sections
1. hero: off-white background, huge cropped headline "more print" (Neue Machina, black, bleeding
   off the edges like a type specimen). A green receipt card on top holding a short intro in NeueBit:
   name, role, line items, "total: x prints since 13" (counts come from prints.json).
2. grid: light grey cells, each print centered with a soft shadow. portrait = 1 cell,
   landscape or A1/A0 = 2 cells (span). Relative scale by format (SCALE in main.js).
3. side panel: click a print → panel on the right with the print large, title, year,
   description, tags ("film" tag gets highlighted). Prev/next, close, Esc, arrow keys. Full screen on mobile.
4. now showing: last cell, "coming soon: a print with Klement".
5. footer: email, book a call, portfolio (LINKS at the top of main.js).

## interaction
- hover: 2–3px buzz (~150ms) + scale 1.03. No buzz with prefers-reduced-motion.
- prints fade in on scroll.

## type
Neue Machina (headlines), NeueBit Bold (receipt, labels, tags), DIN Pro (body).
Self-hosted .woff2 in /fonts (scripts/fonts.py converts the installed .otf files).

## colors
off-white #EFEDE6 · black #121212 · green #4AA56A (placeholder, swap for the deck hex) · cell grey #F2F2F2

## data
prints.json, one entry per print, order in the JSON = order on the page:
{ "file": "01-carwash.webp", "source": "carwash/IMG_0758.JPG", "title": "", "year": 2005,
  "format": "A4", "orientation": "portrait", "span": 1, "type": "poster",
  "description": "", "tags": [] }
- "source" is the path inside /raw. "type" is poster | flyer | editorial | merch (receipt line items).
- "year" can be null (hidden on the page).

## assets
- /raw is a symlink to `posters:` (one folder per project; `unused/` subfolders are ignored).
- `.venv/bin/python scripts/build.py` converts every prints.json entry:
  pdf → webp of page 1 (via Quick Look), png/jpg → webp ≤1600px, gif copied as is.
  Grid thumbnails: prints/thumbs/<name>.webp at 600px (animated webp for gifs).
  Add `--force` to rebuild. Setup once: `python3 -m venv .venv && .venv/bin/pip install pillow fonttools brotli`.

## adding a print
1. put the source in its folder under `posters:`
2. add an entry to prints.json
3. run `.venv/bin/python scripts/build.py`

## tech
Plain HTML + CSS + vanilla JS (index.html, style.css, main.js), no framework, no build step for the site.
Local preview: `python3 -m http.server 4173`. Deploy: GitHub → Vercel (static). Raw sources are git/vercel-ignored.
