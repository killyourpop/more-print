// ---------- links (TODO: fill in) ----------
const LINKS = {
  email: "hello@example.com", // TODO: your email
  call: "#",                  // TODO: cal.com / calendly link
  pitch: "#",                 // TODO: pitch.com portfolio link
};

// default "scale" when a print has none: an A5 sits smaller than an A0
const SCALE = { A0: 0.96, A1: 0.9, A2: 0.84, A3: 0.76, A4: 0.68, A5: 0.6 };

// receipt line items, in this order (from each print's "type")
const TYPES = [["poster", "posters"], ["flyer", "flyers"], ["editorial", "editorial"],
  ["stationery", "stationery"], ["packaging", "packaging"], ["merch", "merch"]];

// edit mode only with ?edit in the URL; visitors never load any of it
const EDIT = new URLSearchParams(location.search).has("edit");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");

document.documentElement.classList.add("js");

const $ = (id) => document.getElementById(id);
const thumbOf = (p) => "prints/thumbs/" + p.file.replace(/\.\w+$/, ".webp");
const fullOf = (p) => "prints/" + p.file;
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
  };
}

function setupLinks() {
  $("link-email").href = "mailto:" + LINKS.email;
  $("link-call").href = LINKS.call;
  $("link-pitch").href = LINKS.pitch;
}

function renderReceipt() {
  const d = new Date();
  $("receipt-date").textContent = [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((n) => String(n).padStart(2, "0")).join(".");
  const items = $("receipt-items");
  for (const [type, label] of TYPES) {
    const n = prints.filter((p) => p.type === type).length;
    if (!n) continue;
    const li = el("li");
    li.append(el("span", null, label), el("span", null, "x" + n));
    items.append(li);
  }
  $("receipt-total").textContent = `${prints.length} prints since 13`;
}

function applyLayout(li, p) {
  li.style.setProperty("--col-span", p.colSpan);
  li.style.setProperty("--row-span", p.rowSpan);
  li.querySelector(".print").style.setProperty("--s", p.scale);
}

// gentle paper flutter, played once per hover; never cut short, so no snap on leave
const FLUTTER = [
  { rotate: "0deg", translate: "0 0" },
  { rotate: "-0.6deg", translate: "0 -1px", offset: 0.35 },
  { rotate: "0.4deg", translate: "0 -0.5px", offset: 0.7 },
  { rotate: "0deg", translate: "0 0" },
];
function flutter(img) {
  if (REDUCED.matches || img.flutter?.playState === "running") return;
  img.flutter = img.animate(FLUTTER, { duration: 700, easing: "ease-in-out" });
}

function renderGrid() {
  const grid = $("grid");
  const frag = document.createDocumentFragment();

  prints.forEach((p) => {
    const li = el("li", "cell");
    li.print = p;
    const btn = el("button", "print");
    btn.type = "button";
    btn.setAttribute("aria-label", `${p.title}${p.year ? ", " + p.year : ""}. Open details`);

    const img = el("img");
    img.src = thumbOf(p);
    img.alt = p.title;
    img.loading = "lazy";
    img.decoding = "async";

    const label = el("span", "print__label");
    label.setAttribute("aria-hidden", "true");
    label.append(el("span", null, p.title), el("span", null, [p.format, p.year].filter(Boolean).join(" · ")));

    btn.append(img, label);
    btn.addEventListener("click", () => open(prints.indexOf(p), btn));
    btn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") flutter(img); });
    li.append(btn);
    applyLayout(li, p);
    frag.append(li);
  });

  // 4. now showing
  const soon = el("li", "cell cell--soon");
  const box = el("div", "soon");
  const top = el("p");
  top.style.margin = "0";
  top.append(el("span", "soon__dot"), "now showing");
  const big = el("p", "soon__big", "coming soon");
  big.style.margin = "0";
  const sub = el("p", null, "a print with Klement");
  sub.style.margin = "0";
  box.append(top, big, sub);
  soon.append(box);
  frag.append(soon);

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

  const img = $("panel-img");
  img.src = thumbOf(p); // instant preview, swapped for full size once loaded
  img.alt = p.title;
  const full = new Image();
  const idx = current;
  full.onload = () => { if (current === idx) img.src = full.src; };
  full.src = fullOf(p);

  $("panel-count").textContent = `${String(current + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
  $("panel-title").textContent = p.title;
  $("panel-year").textContent = p.year ?? "";
  $("panel-desc").textContent = p.description;

  const tags = $("panel-tags");
  tags.replaceChildren(...p.tags.map((t) => el("li", t.toLowerCase() === "film" ? "is-film" : null, t)));
  $("panel").scrollTop = 0;

  // warm up neighbours
  [current - 1, current + 1].forEach((j) => { new Image().src = thumbOf(prints[(j + n) % n]); });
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
  "colSpan", "rowSpan", "scale", "type", "description", "tags"];

function setupEdit() {
  document.body.classList.add("is-editing");
  const grid = $("grid");
  grid.querySelectorAll(".cell:not(.cell--soon)").forEach((li) => li.prepend(editControls(li)));

  const bar = el("div", "edit-bar");
  const hint = el("span", null, "edit mode · drag to reorder");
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
      preventOnFilter: false, // keep the slider and buttons usable
      onEnd: () => {
        grid.append(grid.querySelector(".cell--soon")); // "now showing" stays last
        prints = [...grid.querySelectorAll(".cell:not(.cell--soon)")].map((li) => li.print);
      },
    });
  };
  s.onerror = () => { hint.textContent = "edit mode · could not load SortableJS (offline?)"; };
  document.head.append(s);
}

function editControls(li) {
  const p = li.print;
  const box = el("div", "edit-controls");

  const scaleLabel = el("label", null, "scale");
  const range = el("input");
  Object.assign(range, { type: "range", min: 0.6, max: 1, step: 0.01, value: p.scale });
  range.setAttribute("aria-label", `Scale of ${p.title}`);
  const out = el("output", null, p.scale.toFixed(2));
  range.addEventListener("input", () => {
    p.scale = Number(range.value);
    out.textContent = p.scale.toFixed(2);
    applyLayout(li, p);
  });
  scaleLabel.append(range, out);

  box.append(scaleLabel, spanToggle(li, "colSpan", "cols"), spanToggle(li, "rowSpan", "rows"));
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
