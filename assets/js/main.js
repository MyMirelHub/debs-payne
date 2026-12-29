const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const hero = $(".hero"), plates = $$(".plate"), dish = $(".dish");
let active = -1, queued = false;
function turn() {
  queued = false;
  const room = hero.offsetHeight - innerHeight;
  const raw = Math.min(1, Math.max(0, scrollY / room)) * (plates.length - 1);
  // Ease between dishes so each one rests at the front for a moment.
  const i = Math.floor(raw), f = raw - i, e = f * f * f * (f * (f * 6 - 15) + 10);
  const at = calm.matches ? Math.round(raw) : i + e;
  const wide = innerWidth >= 800, w = innerWidth, step = 0.74;
  const R = wide ? w * 0.46 : w * 0.95;
  plates.forEach((p, k) => {
    const a = (k - at) * step, x = wide ? R * (1 - Math.cos(a)) : R * Math.sin(a), y = wide ? R * Math.sin(a) : R * (1 - Math.cos(a));
    const s = 1 - Math.min(1, Math.abs(k - at)) * 0.42;
    p.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${a * 60}deg) scale(${s})`;
    p.style.visibility = Math.abs(k - at) > 2.2 ? "hidden" : "";
  });
  if (!calm.matches) hero.style.setProperty("--drift", raw);
  const now = Math.round(at);
  if (now !== active) {
    active = now;
    plates.forEach((p, k) => p.classList.toggle("on", k === now));
    hero.style.setProperty("--tint", plates[now].dataset.tint);
    dish.textContent = plates[now].dataset.name;
  }
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(turn); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
plates.forEach((p, k) => p.addEventListener("click", () => {
  const next = k === active ? (k + 1) % plates.length : k;
  scrollTo({ top: (hero.offsetHeight - innerHeight) * next / (plates.length - 1), behavior: calm.matches ? "auto" : "smooth" });
}));
turn();

const links = $$(".bar div a"), seen = new IntersectionObserver(es => es.forEach(e => {
  const l = links.find(a => a.hash === "#" + e.target.id);
  if (e.isIntersecting) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
}), { rootMargin: "-45% 0px -54% 0px" });
links.forEach(a => seen.observe($(a.hash)));

const figs = $$(".plates figure"), more = $(".more"), FIRST = 12;
let filter = "", all = false;
function show() {
  let n = 0;
  figs.forEach(f => {
    const fits = !filter || f.dataset.c.split(" ").includes(filter);
    f.hidden = !fits || (!filter && !all && n >= FIRST);
    if (fits) n++;
  });
  more.hidden = !!filter || all;
  $(".course-note").hidden = filter !== "course";
}
const morph = fn => document.startViewTransition && !calm.matches ? document.startViewTransition(fn) : fn();
$$(".filters button").forEach(b => b.addEventListener("click", () => morph(() => {
  filter = b.dataset.f;
  $$(".filters button").forEach(x => x.setAttribute("aria-pressed", x === b));
  show();
})));
$("button", more).addEventListener("click", () => { morph(() => { all = true; show(); }); figs[FIRST].querySelector("button").focus({ preventScroll: true }); });
show();

const box = $(".viewer"), big = $("img", box);
let cur = 0, start = null;
const open = () => figs.filter(f => !f.hidden);
function put(k) {
  const list = open(); cur = (k + list.length) % list.length;
  const img = $("img", list[cur]);
  big.srcset = img.srcset; big.sizes = "94vw"; big.src = img.src; big.alt = img.alt;
  big.width = img.getAttribute("width"); big.height = img.getAttribute("height");
  $("figcaption", box).textContent = $("figcaption", list[cur]).textContent;
}
figs.forEach(f => $("button", f).addEventListener("click", () => { put(open().indexOf(f)); box.showModal(); }));
$(".close", box).addEventListener("click", () => box.close());
$(".prev", box).addEventListener("click", () => put(cur - 1));
$(".next", box).addEventListener("click", () => put(cur + 1));
box.addEventListener("click", e => { if (e.target === box) box.close(); });
box.addEventListener("keydown", e => { if (e.key === "ArrowLeft") put(cur - 1); if (e.key === "ArrowRight") put(cur + 1); });
box.addEventListener("touchstart", e => { start = e.touches[0].clientX; }, { passive: true });
box.addEventListener("touchend", e => { const d = e.changedTouches[0].clientX - start; if (Math.abs(d) > 45) put(cur + (d < 0 ? 1 : -1)); });

const tabs = $$('[role="tab"]');
function pick(t, focus) {
  tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
  if (focus) t.focus();
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => pick(t));
  t.addEventListener("keydown", e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
  });
});
pick(tabs[0]);
