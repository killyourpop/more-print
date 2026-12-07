// ---------- links ----------
const LINKS = {
  email: "hello@example.com", // TODO: your email
  call: "https://cal.com/ninon-moraw/ninon-x-interview",
  pitch: "https://pitch.com/v/takeaways_portfolio_moraw-ninon_bacon-46mi4r",
  letterboxd: "https://letterboxd.com/ninonmoraw/",
};

// default "scale" when a print has none: an A5 sits smaller than an A0
const SCALE = { A0: 0.96, A1: 0.9, A2: 0.84, A3: 0.76, A4: 0.68, A5: 0.6 };

// receipt line items (from each print's "type"); counted per image, so a pair counts as 2
const RECEIPT_TYPES = [["poster", "posters"], ["flyer", "flyers"], ["editorial", "editorial"], ["merch", "merch"]];

// edit mode only with ?edit in the URL; visitors never load any of it
const EDIT = new URLSearchParams(location.search).has("edit");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");

document.documentElement.classList.add("js");

const $ = (id) => document.getElementById(id);
const filesOf = (p) => [].concat(p.file);
const thumb = (f) => "prints/thumbs/" + f.replace(/\.\w+$/, ".webp");
const full = (f) => "prints/" + f;
const isGif = (f) => /\.gif$/i.test(f);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

let prints = [];
let current = -1;
let lastFocus = null;

init();

async function init() {
  setupLinks();
  document.fonts.ready.then(fitHeroType);
  addEventListener("resize", fitHeroType);
  try {
    prints = (await (await fetch("prints.json")).json()).map(withDefaults);
  } catch (e) {
    $("grid").append(el("li", "cell", "could not load prints.json (open the page through a local server)"));
    return;
  }
  renderReceipt();
  renderGrid();
  setupPanel();
  if (EDIT) setupEdit();
}

// fill in missing layout fields ("span" is the old name for colSpan)
function withDefaults(p) {
  return {
    ...p,
    colSpan: p.colSpan ?? p.span ?? 1,
    rowSpan: p.rowSpan ?? 1,
    scale: p.scale ?? SCALE[p.format] ?? 0.7,
    x: p.x ?? 0,
    y: p.y ?? 0,
  };
}

function setupLinks() {
  $("link-email").href = "mailto:" + LINKS.email;
  for (const id of ["link-call", "receipt-call"]) $(id).href = LINKS.call;
  for (const id of ["link-pitch", "receipt-pitch"]) $(id).href = LINKS.pitch;
  $("link-letterboxd").href = LINKS.letterboxd;
}

// ---------- 1. receipt ----------
function renderReceipt() {
  const count = (list) => list.reduce((n, p) => n + filesOf(p).length, 0);
  for (const [type, label] of RECEIPT_TYPES) {
    const n = count(prints.filter((p) => p.type === type));
    const note = type === "poster" ? "incl. the car wash poster, age 13" : null;
    $("receipt-categories").append(receiptRow(String(n), label, "✓", note));
  }
  const years = prints.map((p) => p.year).filter(Boolean);
  if (years.length) $("receipt-date").textContent = `${Math.min(...years)} → today`;
  $("receipt-total").textContent = `${count(prints)} samples`;
}

function receiptRow(qty, item, status, note) {
  const row = el("div", "r-row");
  const name = el("span", null, item);
  if (note) name.append(el("small", null, note));
  row.append(el("span", null, qty), name, el("span", null, status));
  return row;
}

// hero type: the widest line fills the width with the same margin left and right
function fitHeroType() {
  const box = document.querySelector(".hero__type");
  const lines = [...box.children];
  box.style.fontSize = "100px";
  const widest = Math.max(...lines.map((l) => l.getBoundingClientRect().width));
  const margin = parseFloat(getComputedStyle(box).paddingLeft);
  const size = (100 * (box.clientWidth - 2 * margin)) / widest;
  box.style.fontSize = `${size}px`;
  document.querySelector(".hero").style.setProperty("--type-size", `${size}px`);
}

// ---------- 2. grid ----------
function applyLayout(li, p) {
  li.style.setProperty("--col-span", p.colSpan);
  li.style.setProperty("--row-span", p.rowSpan);
  const art = li.querySelector(".print__art");
  art.style.setProperty("--s", p.scale);
  art.style.setProperty("--x", p.x);
  art.style.setProperty("--y", p.y);
}

// gentle paper flutter, played once per hover; never cut short, so no snap on leave
const FLUTTER = [
  { rotate: "0deg", translate: "0 0" },
  { rotate: "-0.6deg", translate: "0 -1px", offset: 0.35 },
  { rotate: "0.4deg", translate: "0 -0.5px", offset: 0.7 },
  { rotate: "0deg", translate: "0 0" },
];
function flutter(node) {
  if (REDUCED.matches || node.flutter?.playState === "running") return;
  node.flutter = node.animate(FLUTTER, { duration: 700, easing: "ease-in-out" });
}

function printImg(f, alt, eager) {
  const img = el("img", isGif(f) ? "is-gif" : null);
  img.src = thumb(f);
  img.alt = alt;
  if (!eager) img.loading = "lazy";
  img.decoding = "async";
  return img;
}

function renderGrid() {
  const grid = $("grid");
  const frag = document.createDocumentFragment();

  // 4. now showing: first, since the grid runs from newest to oldest
  const soon = el("li", "cell cell--soon");
  const box = el("div", "soon");
  const top = el("p", "soon__rec");
  top.append(el("span", "soon__dot"), "coming soon");
  box.append(top, el("p", "soon__big", "nikita"), el("p", null, "klément hucault"));
  soon.append(box);
  frag.append(soon);

  prints.forEach((p) => {
    const li = el("li", "cell");
    li.print = p;
    const btn = el("button", "print");
    btn.type = "button";
    btn.setAttribute("aria-label", `${p.title}${p.year ? ", " + p.year : ""}. Open details`);

    const files = filesOf(p);
    const art = el("span", "print__art");
    art.style.setProperty("--n", files.length);
    files.forEach((f) => art.append(printImg(f, files.length > 1 ? "" : p.title)));

    const label = el("span", "print__label");
    label.setAttribute("aria-hidden", "true");
    label.textContent = [p.format, p.type, p.year].filter(Boolean).join(" · ");

    btn.append(art, label);
    btn.addEventListener("click", () => open(prints.indexOf(p), btn));
    btn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") flutter(art); });
    li.append(btn);
    applyLayout(li, p);
    frag.append(li);
  });

  grid.append(frag);
  fadeIn(grid.querySelectorAll(".cell"));
}

function fadeIn(cells) {
  if (!("IntersectionObserver" in window)) {
    cells.forEach((c) => c.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  cells.forEach((c) => io.observe(c));
}

// ---------- 3. side panel ----------
function setupPanel() {
  $("panel-close").addEventListener("click", close);
  $("scrim").addEventListener("click", close);
  $("panel-prev").addEventListener("click", () => show(current - 1));
  $("panel-next").addEventListener("click", () => show(current + 1));
  document.addEventListener("keydown", (e) => {
    if (current < 0) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(current - 1);
    else if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "Tab") trapFocus(e);
  });
}

function open(i, trigger) {
  lastFocus = trigger;
  $("panel").hidden = false;
  $("scrim").hidden = false;
  document.body.classList.add("is-locked");
  show(i);
  $("panel-close").focus();
}

function close() {
  if (current < 0) return;
  $("panel").hidden = true;
  $("scrim").hidden = true;
  document.body.classList.remove("is-locked");
  current = -1;
  lastFocus?.focus();
}

function show(i) {
  const n = prints.length;
  current = (i + n) % n;
  const p = prints[current];
  const idx = current;

  const files = filesOf(p);
  const figure = $("panel-figure");
  figure.style.setProperty("--n", files.length);
  figure.replaceChildren(...files.map((f, k) => {
    const img = printImg(f, files.length > 1 ? `${p.title} (${k + 1} of ${files.length})` : p.title, true);
    const big = new Image(); // thumbnail first, swapped for full size once loaded
    big.onload = () => { if (current === idx) img.src = big.src; };
    big.src = full(f);
    return img;
  }));

  $("panel-count").textContent = `${String(current + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
  $("panel-title").textContent = p.title;
  $("panel-year").textContent = p.year ?? "";
  $("panel-desc").textContent = p.description;

  const tags = $("panel-tags");
  tags.replaceChildren(...p.tags.map((t) => el("li", t.toLowerCase() === "film" ? "is-film" : null, t)));
  $("panel").scrollTop = 0;

  // warm up neighbours
  [current - 1, current + 1].forEach((j) => filesOf(prints[(j + n) % n]).forEach((f) => { new Image().src = thumb(f); }));
}

function trapFocus(e) {
  const f = $("panel").querySelectorAll("button");
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// ---------- edit mode (?edit) ----------
const SORTABLE_URL = "https://cdn.jsdelivr.net/npm/sortablejs@1.15.6/Sortable.min.js";
const FIELD_ORDER = ["file", "source", "title", "year", "format", "orientation",
  "colSpan", "rowSpan", "scale", "x", "y", "type", "description", "tags"];

function setupEdit() {
  document.body.classList.add("is-editing");
  const grid = $("grid");
  grid.querySelectorAll(".cell:not(.cell--soon)").forEach((li) => li.prepend(editControls(li)));

  const bar = el("div", "edit-bar");
  const hint = el("span", null, "edit mode / drag to reorder");
  const exportBtn = el("button", null, "export json");
  exportBtn.type = "button";
  exportBtn.addEventListener("click", exportJson);
  bar.append(hint, exportBtn);
  document.body.append(bar);

  const s = document.createElement("script");
  s.src = SORTABLE_URL;
  s.onload = () => {
    Sortable.create(grid, {
      animation: 180,
      forceFallback: true, // pointer-based drag: works the same with mouse, trackpad and touch
      draggable: ".cell:not(.cell--soon)",
      filter: ".edit-controls",
      preventOnFilter: false, // keep the sliders and buttons usable
      onEnd: () => {
        grid.prepend(grid.querySelector(".cell--soon")); // "now showing" stays first
        prints = [...grid.querySelectorAll(".cell:not(.cell--soon)")].map((li) => li.print);
      },
    });
  };
  s.onerror = () => { hint.textContent = "edit mode / could not load SortableJS (offline?)"; };
  document.head.append(s);
}

function slider(li, key, name, min, max, step, digits) {
  const p = li.print;
  const label = el("label", null, name);
  const range = el("input");
  Object.assign(range, { type: "range", min, max, step, value: p[key] });
  range.setAttribute("aria-label", `${name} of ${p.title}`);
  const out = el("output", null, Number(p[key]).toFixed(digits));
  range.addEventListener("input", () => {
    p[key] = Number(range.value);
    out.textContent = p[key].toFixed(digits);
    applyLayout(li, p);
  });
  range.addEventListener("dblclick", () => { // double-click resets position
    if (key === "scale") return;
    range.value = 0;
    range.dispatchEvent(new Event("input"));
  });
  label.append(range, out);
  return label;
}

function editControls(li) {
  const box = el("div", "edit-controls");
  box.append(
    slider(li, "scale", "scale", 0.6, 1, 0.01, 2),
    spanToggle(li, "colSpan", "cols"),
    spanToggle(li, "rowSpan", "rows"),
    slider(li, "x", "x", -30, 30, 1, 0),
    slider(li, "y", "y", -30, 30, 1, 0),
  );
  return box;
}

function spanToggle(li, key, name) {
  const p = li.print;
  const seg = el("span", "edit-seg", name);
  const buttons = [1, 2].map((n) => {
    const b = el("button", null, String(n));
    b.type = "button";
    b.setAttribute("aria-label", `${name}: ${n}`);
    b.setAttribute("aria-pressed", String(p[key] === n));
    b.addEventListener("click", () => {
      p[key] = n;
      buttons.forEach((x, i) => x.setAttribute("aria-pressed", String(i + 1 === n)));
      applyLayout(li, p);
    });
    return b;
  });
  seg.append(...buttons);
  return seg;
}

function exportJson() {
  const data = prints.map((p) => {
    const { span, ...rest } = p; // drop the old field name
    const ordered = {};
    for (const k of FIELD_ORDER) if (k in rest) ordered[k] = rest[k];
    for (const k in rest) if (!(k in ordered)) ordered[k] = rest[k];
    ordered.scale = Math.round(ordered.scale * 100) / 100;
    return ordered;
  });
  const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
  const a = el("a");
  a.href = URL.createObjectURL(blob);
  a.download = "prints.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
