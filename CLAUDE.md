# more print: landing page

## goal
One page showing Ninon's print work (posters, flyers, editorial, merch), from the hand-drawn
car wash poster she made at 13 with Klement (director, best friend) to today.
Audience: a film production company (Bacon). Message: print designer with a real film link.
MVP live with 8–12 prints; the rest gets added later through data only.

## sections
1. hero: layout after inspo 18b9a5f0…: huge stacked Neue Machina lines fill the background
   ("more print / posters / flyers / editorial / merch / film"); fitHeroType() sizes them so the widest
   line has the same margin left and right. A straight (0deg) green receipt sits on the left, vertically centred. Receipt text is in index.html;
   category counts, "date [first year] → today" and the total are filled from prints.json
   (counted per image). Its "book a call" / "full portfolio" links open in a new tab.
2. grid: light grey 4:5 cells, each print centered with a soft shadow. A cell spans 1–2 columns
   and 1–2 rows (colSpan/rowSpan). How big the print sits in its cell = "scale" (0.6–1.0).
   No dense packing: JSON order is kept, so a 2-column cell at the end of a row leaves a gap.
3. side panel: click a print → panel on the right with the print large, title, year,
   description, tags ("film" tag gets highlighted). Prev/next, close, Esc, arrow keys. Full screen on mobile.
4. coming soon: first cell (grid runs newest → oldest), grey fill, red rec dot, "nikita" by klément hucault.
   Cell labels show format · type · year (no title).
5. footer: "let’s cook together" on one line; email, book a call, portfolio, letterboxd (LINKS at the top of main.js).
   Panel: plum background, pill-shaped tags in palette colours.

## interaction
- hover: "paper flutter" (rotate 0 → -0.6deg → 0.4deg → 0, 1px vertical drift, 700ms ease-in-out,
  played once via the Web Animations API in main.js, never cut short), scale 1.02 and a deeper,
  wider shadow over 450ms cubic-bezier(0.22, 1, 0.36, 1); eases back the same way on leave.
  prefers-reduced-motion: shadow change only.
- prints fade in on scroll.

## edit mode (?edit in the URL)
- Visitors never get it: the controls are only built and SortableJS (CDN) only loaded with ?edit.
- Drag cells to reorder (the "now showing" cell stays first); per-cell scale slider, 1/2 toggles
  for cols and rows, x/y position sliders (-30…30 % of the cell, double-click resets); "export json" downloads prints.json in the current order.
- Workflow: run a local server, open /?edit, arrange, export, replace prints.json, commit, push.

## type
Neue Machina (headlines), NeueBit Bold (receipt, labels, tags), DIN Pro (body).
Self-hosted .woff2 in /fonts (scripts/fonts.py converts the installed .otf files).

## colors
off-white #EFEDE6 · black #121212 · receipt green #52DC28 · panel plum #6D254E · rec red #C44D3F · cell grey #F2F2F2
Palette for anything new: #2128E8 #6D254E #AFBFC3 #F0EDE9 #172124 #7BD94C #DDD6C9 #C44D3F #5035DE

## data
prints.json, one entry per print, order in the JSON = order on the page:
{ "file": "01-carwash.webp", "source": "carwash/IMG_0758.JPG", "title": "", "year": 2005,
  "format": "A4", "orientation": "portrait", "colSpan": 1, "rowSpan": 1, "scale": 0.68,
  "type": "poster", "description": "", "tags": [] }
- "file"/"source" can be lists to put several images in one cell (e.g. a poster pair).
- "trim": true cuts printer's crop marks off a PDF render (build script).
- "x"/"y" shift the print inside its cell (% of the cell, default 0).
- GIFs get no shadow; transparent PNGs keep their alpha and get a shape-following shadow.
- Order: newest first.
- Missing layout fields get defaults: colSpan = old "span" or 1, rowSpan = 1,
  scale = by format (A0 .96, A1 .9, A2 .84, A3 .76, A4 .68, A5 .6; SCALE in main.js).
- "source" is the path inside /raw. "type" is poster | flyer | editorial | stationery | packaging | merch
  (receipt line items, TYPES in main.js). No limit on the number of prints.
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

## writing texts
`python3 scripts/descriptions.py export` writes prints.csv (title, year, format, type, tags, description);
edit it in a spreadsheet, then `python3 scripts/descriptions.py import` copies the texts back into prints.json.
Layout fields are never touched.
