// ---------- links (TODO: fill in) ----------
const LINKS = {
  email: "hello@example.com", // TODO: your email
  call: "#",                  // TODO: cal.com / calendly link
  pitch: "#",                 // TODO: pitch.com portfolio link
};

// relative scale inside a cell: an A5 sits smaller than an A0
const SCALE = { A0: 0.96, A1: 0.9, A2: 0.82, A3: 0.74, A4: 0.66, A5: 0.52, A6: 0.44 };

// receipt line items, in this order (from each print's "type")
const TYPES = [["poster", "posters"], ["flyer", "flyers"], ["editorial", "editorial"], ["merch", "merch"]];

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
    prints = await (await fetch("prints.json")).json();
  } catch (e) {
    $("grid").append(el("li", "cell", "could not load prints.json (open the page through a local server)"));
    return;
  }
  renderReceipt();
  renderGrid();
  setupPanel();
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

function renderGrid() {
  const grid = $("grid");
  const frag = document.createDocumentFragment();

  prints.forEach((p, i) => {
    const li = el("li", "cell" + (p.span === 2 ? " cell--span2" : ""));
    const btn = el("button", "print");
    btn.type = "button";
    btn.setAttribute("aria-label", `${p.title}${p.year ? ", " + p.year : ""}. Open details`);
    btn.style.setProperty("--s", SCALE[p.format] ?? 0.7);

    const img = el("img");
    img.src = thumbOf(p);
    img.alt = p.title;
    img.loading = "lazy";
    img.decoding = "async";

    const label = el("span", "print__label");
    label.setAttribute("aria-hidden", "true");
    label.append(el("span", null, p.title), el("span", null, [p.format, p.year].filter(Boolean).join(" · ")));

    btn.append(img, label);
    btn.addEventListener("click", () => open(i, btn));
    li.append(btn);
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
