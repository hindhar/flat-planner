// Photos: single pictures taken from exact camera positions, listed in stills/stills.json.
// Opening one glides the camera to where it was taken and fades it in, so it lands exactly over the live view.
// A strip along the bottom, the arrow keys or a swipe move through the rest.
//
// Each entry: { layout, name, title, position:[x,y,z], yaw, pitch, fov, file }. fov is vertical, in degrees, for the whole picture.
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e };
const REACH = 3;          // metres: further than this, or through a wall, it fades across instead of gliding
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

export class Stills {
  // host: { cam, view, base, calm(), layout(): {name, moved}, clear(x1,z1,x2,z2), enter(), pose(p), leave(), changed() }
  constructor(host) {
    this.host = host; this.all = []; this.open = false; this.gliding = false; this.n = -1; this.turn = 0;
    this.root = document.querySelector("#gallery"); this.strip = document.querySelector("#strip"); this.caption = document.querySelector("#shotName"); this.button = document.querySelector("#photos");
    this.layers = [...this.root.querySelectorAll(".shot-img")];
    this.button.onclick = () => this.show(this.closest());
    this.root.querySelector("#shotPrev").onclick = () => this.step(-1);
    this.root.querySelector("#shotNext").onclick = () => this.step(1);
    this.root.querySelector("#shotClose").onclick = () => this.close();
    // Swipe on a phone
    let x0 = null; this.root.addEventListener("pointerdown", e => { x0 = e.target.closest("button") ? null : e.clientX });
    this.root.addEventListener("pointerup", e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) this.step(e.clientX < x0 ? 1 : -1); x0 = null });
    addEventListener("keydown", e => { if (!this.open) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k || e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); k ? this.step(k) : this.close() } }, true);
    addEventListener("resize", () => { if (this.open && !this.gliding && this.list()[this.n]) this.host.pose(this.fit(this.list()[this.n])) });
  }
  async load() {
    try {
      const r = await fetch(this.host.base + "stills.json"); if (!r.ok) return;
      const j = await r.json(), list = Array.isArray(j) ? j : j.stills || [];
      this.all = list.filter(s => s && s.file && !/^\w+:|\.\./.test(s.file) && (s.position || []).every(Number.isFinite) && s.position?.length === 3 && [s.yaw, s.pitch, s.fov].every(Number.isFinite));
    } catch (e) { /* no photos yet */ }
    this.refresh();
  }
  list() { const l = this.host.layout().name; return this.all.filter(s => s.layout === l && !s.gone) }
  refresh() { this.button.hidden = !this.list().length }
  // The photo taken nearest to where you're standing
  closest() { const p = this.host.cam.position, d = s => Math.hypot(s.position[0] - p.x, s.position[2] - p.z) + (this.host.clear(p.x, p.z, s.position[0], s.position[2]) ? 0 : 20), l = this.list(); return l.reduce((b, s, i) => d(s) < d(l[b]) ? i : b, 0) }

  // The camera pose that makes this photo land exactly over the live view, whatever the window's shape:
  // the photo is shown whole, so the lens widens to take in the bands beside or above it
  fit(s) {
    const w = this.host.view.clientWidth, h = this.host.view.clientHeight, a = s.aspect || 1.5, shown = Math.min(h, w / a), f = 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * h / shown) * 180 / Math.PI;
    return { x: s.position[0], y: s.position[1], z: s.position[2], yaw: s.yaw, pitch: s.pitch, fov: Math.min(150, f) };
  }
  async picture(s) {
    if (s.img) return s.img;
    const i = el("img", { alt: s.title || s.name || "", decoding: "async", draggable: false }); i.src = this.host.base + s.file;
    await i.decode(); s.aspect = i.naturalWidth / i.naturalHeight; return s.img = i;
  }
  step(d) { const l = this.list(); if (l.length > 1) this.show((this.n + d + l.length) % l.length) }

  async show(n) {
    const l = this.list(), s = l[n]; if (!s) return;
    const me = ++this.turn, first = !this.open;
    if (first) { this.open = true; this.host.enter(); this.root.hidden = false; this.thumbs() }
    this.n = n; this.mark(); this.caption.textContent = (s.title || s.name || "Photo") + (this.host.layout().moved ? ", before you moved things" : "");
    let img; try { img = await this.picture(s) } catch (e) { s.gone = true; if (me !== this.turn) return; this.refresh(); this.thumbs(); const left = this.list(); left.length ? this.show(Math.min(n, left.length - 1)) : this.close(); return }
    if (me !== this.turn) return;
    const p = this.host.cam.position, near = Math.hypot(p.x - s.position[0], p.z - s.position[2]) < REACH && this.host.clear(p.x, p.z, s.position[0], s.position[2]);
    if (near && !this.host.calm()) { this.layers.forEach(e => e.classList.remove("on")); this.root.classList.remove("dark"); await this.glide(this.fit(s), me); if (me !== this.turn) return }
    else { this.root.classList.add("dark"); this.host.pose(this.fit(s)) }
    // Two layers take turns, so one photo dissolves into the next
    const [a, b] = this.layers[0].classList.contains("on") ? this.layers : [...this.layers].reverse();
    b.replaceChildren(img); void b.offsetWidth; b.classList.add("on"); a.classList.remove("on"); this.root.classList.add("dark");
    // Have the ones either side ready
    for (const d of [1, -1]) { const q = l[(n + d + l.length) % l.length]; if (q && q !== s) this.picture(q).catch(() => {}) }
  }
  glide(to, me) {
    const from = this.host.pose(), t0 = performance.now(), turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw)), far = Math.hypot(to.x - from.x, to.z - from.z) + Math.abs(turn) * .8, ms = Math.min(1500, 350 + far * 380);
    this.gliding = true;
    return new Promise(done => { const tick = t => { if (me !== this.turn || !this.open) { this.gliding = false; done(); return } const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = ease(k), m = (a, b) => a + (b - a) * e; this.host.pose({ x: m(from.x, to.x), y: m(from.y, to.y), z: m(from.z, to.z), yaw: from.yaw + turn * e, pitch: m(from.pitch, to.pitch), fov: m(from.fov, to.fov) }); if (k < 1) requestAnimationFrame(tick); else { this.gliding = false; done() } }; requestAnimationFrame(tick) });
  }
  close() {
    if (!this.open) return; this.turn++; this.open = false; this.gliding = false; this.layers.forEach(e => e.classList.remove("on")); this.root.classList.remove("dark");
    setTimeout(() => { if (!this.open) { this.root.hidden = true; this.layers.forEach(e => e.replaceChildren()) } }, 350); this.host.leave(); this.button.focus({ preventScroll: true });
  }
  thumbs() { this.strip.replaceChildren(...this.list().map((s, i) => { const b = el("button", { onclick: () => this.show(this.list().indexOf(s)), title: s.title || s.name || "" }, el("img", { src: this.host.base + (s.thumb || s.file), loading: "lazy", decoding: "async", alt: s.title || "Photo " + (i + 1), draggable: false, onerror: () => { s.gone = true; b.remove() } })); b.photo = s; return b })) }
  mark() { const now = this.list()[this.n]; [...this.strip.children].forEach(b => { const i = b.photo === now ? this.n : -1; b.setAttribute("aria-current", i === this.n); if (i === this.n) b.scrollIntoView({ block: "nearest", inline: "center", behavior: this.host.calm() ? "auto" : "smooth" }) }) }
}
