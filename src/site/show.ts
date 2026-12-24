import { Sand } from '../tray/sand';
import { Stage } from '../tray/stage';
import { comb, wood } from '../tray/rake';
import { Board, type Ink } from '../ui/board';
import { Pebbles } from '../ui/plot';
import { build, type Built } from '../kinds/index';
import { study } from '../lang/ask';
import { show } from '../lang/units';
import type { Scene } from '../kinds/kind';
import { WORLD, type World } from '../know/worlds';

/** A play is a script. Every yield is how many seconds to wait. */
export type Play = (s: Show) => Generator<number, void, unknown>;
interface Spot { word: string; x: number; y: number; w: number }

/** A small tray that runs the real engines by itself. */
export class Show {
  sand: Sand; stage: Stage; board = new Board(); text = ''; typed = -1; scene: Scene | null = null; built: Built | null = null; world: World = WORLD.Earth; running = false; /** Which one the hero tray shows next. */ turn = 0; stamp: [string, string?] | null = null; spots: Spot[] = [];
  private glass = document.createElement('canvas'); private over = document.createElement('canvas'); private script: Generator<number, void, unknown> | null = null; private wait = 0; private dirty = true; private clock = 0; private stampA = 0; private seen = -1; private rakeX: number | null = null; private tip: { x: number; y: number; down: number; tx: number; ty: number; on: boolean } = { x: 0, y: 0, down: 0, tx: 0, ty: 0, on: false }; w = 0; h = 0; fresh = false;
  constructor(public host: HTMLElement, public play: Play | null, first = 'Earth') {
    this.world = WORLD[first]; this.sand = new Sand(this.glass, Stage.look(this.world)); this.stage = new Stage(this.sand, this.over); this.stage.bare = true; this.wear(this.world); this.glass.setAttribute('aria-hidden', 'true'); this.over.setAttribute('aria-hidden', 'true'); this.glass.dataset.busy = ''; host.append(this.glass, this.over); this.size();
    this.glass.addEventListener('webglcontextlost', () => host.classList.remove('live'));
  }
  size() {
    const r = this.host.getBoundingClientRect(), w = Math.round(this.host.clientWidth), h = Math.round(this.host.clientHeight), d = Math.min(devicePixelRatio || 1, 2); void r; if (!w || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.sand.resize(w, h, Math.min(d, 1.5)); this.board.size(w, h, 1.5); this.over.width = Math.round(w * d); this.over.height = Math.round(h * d); this.stage.c.setTransform(d, 0, 0, d, 0, 0); this.restart();
  }
  restart() { this.script = this.play?.(this) ?? null; this.wait = 0; this.wipe(); this.text = ''; this.typed = -1; this.tip.on = false; }
  private wear(w: World) { this.world = this.stage.world = w; this.stage.dark = w.id === 'space'; this.sand.look = this.sand.next = Stage.look(w); }
  wipe() { this.scene = null; this.running = false; this.stamp = null; this.stampA = 0; this.stage.clear(); this.sand.rub(0, this.sand.w); this.sand.sweep = -1e6; this.rakeX = null; this.dirty = true; }

  // ---- what a script can do ----
  private box(top: number) { const s = this.stage, m = this.w * 0.045; s.box = { x: m, y: top, w: this.w - m * 2, h: Math.max(48, this.h - top - (this.h < 180 ? 20 : Math.max(48, this.h * 0.21))) }; }
  *type(text: string) { this.wipe(); this.text = text; this.spots = []; this.built = build(text); this.wear(this.built!.exp.world); for (let i = 0; i <= text.length; i++) { this.typed = i; this.dirty = true; yield text[i] === ' ' ? 0.075 : 0.038; } this.typed = -1; this.dirty = true; yield 0.35; }
  /** Put a sentence up whole and set the scene, without running it. */
  put(text: string) { this.wipe(); this.typed = -1; this.text = text; this.built = build(text)!; this.wear(this.built.exp.world); this.lay(); this.box(this.foot); this.scene = this.built.exp.scene(this.stage); this.scene.wait = false; this.dirty = true; }
  run() { if (!this.scene) this.put(this.text); this.running = true; }
  *over_(extra = 1.2, most = 9) { const t0 = this.clock; while (!this.scene?.done && this.clock - t0 < most) yield 0; try { this.stamp = this.built?.exp.stamp?.(this.built.exp.run()) ?? null; } catch { this.stamp = null; } yield extra; }
  /** Redraw a whole flight at once, the way dragging a number does. */
  whole(text: string) { this.put(text); const s = this.scene!; for (let t = 0; t < 12 && !s.done; t += 0.03) { s.step(0.03); s.draw(); } this.stage.shake = 0; this.running = false; }
  *rake(next: string) { this.sand.next = Stage.look(build(next)?.exp.world ?? this.world); const k = this.w / 900; let x = -30; for (let t = 0; t < 1; t += this.dt / 0.8) { const e = t * t * (3 - 2 * t), nx = -30 + (this.w + 90) * e; comb(this.sand, x, nx, 2.4 * (1 - e * 0.4), Math.max(0.45, k)); x = nx; this.rakeX = x; yield 0; } this.wipe(); }
  *ask(q: string, about: string) {
    this.wipe(); this.text = q; this.built = null; this.wear(WORLD.Earth); for (let i = 0; i <= q.length; i++) { this.typed = i; this.dirty = true; yield q[i] === ' ' ? 0.075 : 0.038; } this.typed = -1; this.lay(); this.box(this.foot); const st = study(q, about)!, r = st.runs[0], L = r.law, lo = Math.min(...r.xs), hi = Math.max(...r.xs), z = Math.round(this.w * 0.042), b = this.stage.box;
    const line: [number, number][] = L.kind === 'power' ? Array.from({ length: 60 }, (_, i) => { const x = lo + (hi - lo) * i / 59; return [x, L.k * x ** L.p]; }) : r.xs.map((x, i) => [x, r.ys[i]]); const p = new Pebbles(this.stage, { x: b.x + this.w * 0.04, y: b.y + z * 0.6, w: b.w - this.w * 0.08, h: b.h - z * 1.1 }, { xs: r.xs, ys: r.ys, line, y0: true, tint: 0, lo: show(lo, r.knob.dim), hi: show(hi, r.knob.dim), caption: '', size: z }); this.scene = { step(dt) { p.step(dt); this.done = p.done; }, draw() { p.draw(); } }; this.running = true; while (!this.scene.done) yield 0; this.stamp = st.say; yield 2.6;
  }
  /** A fingertip that travels to a word and presses it. */
  *reach(word: string, dy = 0) { const s = this.spots.find(q => q.word.startsWith(word)); if (!s) return; if (!this.tip.on) { this.tip.x = this.w * 0.7; this.tip.y = this.h * 0.8; } this.tip.on = true; this.tip.tx = s.x + s.w / 2; this.tip.ty = s.y + dy; for (let t = 0; t < 0.6; t += this.dt) yield 0; for (let t = 0; t < 0.16; t += this.dt) { this.tip.down = Math.min(1, t / 0.12); yield 0; } this.tip.down = 1; }
  *follow(word: string) { const s = this.spots.find(q => q.word.startsWith(word)); if (s) this.tip.tx = s.x + s.w / 2; yield 0; }
  *lift() { for (let t = 0; t < 0.18; t += this.dt) { this.tip.down = Math.max(0, 1 - t / 0.16); yield 0; } this.tip.on = false; }
  dt = 1 / 60;

  frame(dt: number) {
    this.dt = dt; this.clock += dt; const s = this.stage; s.now = this.clock; this.wait -= dt; let guard = 0; while (this.script && this.wait <= 0 && guard++ < 40) { const r = this.script.next(); if (r.done) { this.script = null; break; } this.wait += Math.max(r.value, 0); if (!r.value) { this.wait = 1e-6; break; } }
    if (this.scene && this.running) this.scene.step(dt); if (this.stamp && this.stampA < 1) { this.stampA = Math.min(1, this.stampA + dt * 3.2); this.dirty = true; } if (s.labelled !== this.seen) { this.seen = s.labelled; this.dirty = true; } s.shake = 0; this.draw();
  }
  draw() {
    const s = this.stage, c = s.c; c.clearRect(0, 0, this.w, this.h); if (this.rakeX !== null) { c.save(); c.beginPath(); c.rect(this.rakeX, 0, this.w, this.h); c.clip(); } this.scene?.draw(); if (this.rakeX !== null) { c.restore(); wood(c, this.rakeX, this.h, 26); }
    const t = this.tip; t.x += (t.tx - t.x) * Math.min(1, this.dt * 9); t.y += (t.ty - t.y) * Math.min(1, this.dt * 9); if (t.on) { const r = 15 - t.down * 3; c.save(); c.shadowColor = 'rgba(22,12,2,.5)'; c.shadowBlur = 8 - t.down * 5; c.shadowOffsetX = 7 - t.down * 5; c.shadowOffsetY = 9 - t.down * 6; c.fillStyle = 'rgba(255,248,232,.92)'; c.beginPath(); c.arc(t.x, t.y, r, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 2; c.strokeStyle = 'rgba(66,37,12,.55)'; c.stroke(); c.restore(); }
    if (this.dirty) { this.board.put(this.sand, this.ink()); this.dirty = false; } this.sand.calm = [s.box.y - 8, this.h - (this.stamp ? this.h * 0.2 * this.stampA : -400)]; this.sand.render(this.clock); if (!this.fresh) { this.fresh = true; this.host.classList.add('live'); }
  }
  foot = 0; /** The largest the words may get. */ cap = 30;
  /** Wrap the sentence, colour the words that can be changed, remember where they are. */
  private lay(): Ink[] {
    const c = this.stage.c, size = Math.round(Math.min(this.w * 0.068, this.cap)), x0 = this.w * 0.05, out: Ink[] = [], t = this.typed < 0 ? this.text : this.text.slice(0, this.typed); let x = x0, y = size * 1.35; c.font = `700 ${size}px Quicksand, sans-serif`; const gap = c.measureText(' ').width, marks = this.built?.knobs.marks ?? []; this.spots = [];
    for (const m of this.text.matchAll(/\S+/g)) { const full = m[0], w = c.measureText(full).width; if (x + w > this.w - x0 && x > x0) { x = x0; y += size * 1.22; } const k = marks.find(k => m.index < k.i1 && m.index + full.length > k.i0), part = t.slice(m.index, m.index + full.length), bare = full.replace(/[.,?]$/, ''), bw = c.measureText(bare).width; if (part) { const e: Ink = { text: part, x, y, size, color: k && k.tint !== undefined ? this.stage.hue(k.tint) : this.world.ink }; if (k && this.typed < 0) { if (k.kind === 'num') e.dots = [x, x + bw]; else e.bar = [x, x + bw]; } out.push(e); } this.spots.push({ word: full, x, y: y - size * 0.3, w: bw }); x += w + gap; }
    this.foot = y + size * 0.75; return out;
  }
  private ink(): Ink[] {
    const out = this.lay(), s = this.stage; for (const l of s.labels) if (!l.wait || this.clock > l.wait) out.push({ text: l.text, x: l.x, y: l.y, size: l.size, color: l.color ?? this.world.ink, align: l.align ?? 'left' });
    if (this.stamp && this.h >= 180) { const k = this.stampA * this.stampA * (3 - 2 * this.stampA), c = s.c, [a, b] = this.stamp, t = b && a.length + b.length < 36 && /,$/.test(a) ? `${a} ${b}` : a; c.font = '700 100px Quicksand, sans-serif'; const z = Math.min(this.w * 0.085, this.h * 0.125, this.w * 0.9 / c.measureText(t).width * 100); out.push({ text: t, x: this.w / 2, y: this.h - this.h * 0.05 - (1 - k) * 6, size: z, color: s.hue(0), a: k, align: 'center' }); } return out;
  }
  // ---- what a page can ask for ----
  /** Drop whatever is going on and follow this script instead. */
  cue(script: Play) { this.script = script(this); this.wait = 0; this.tip.on = false; }
  /** Rake, then run one sentence and leave its answer standing. */
  once(text: string) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.jump(text); return; } this.cue(function* (s) { if (s.text) yield* s.rake(text); s.put(text); s.run(); yield* s.over_(0); }); }
  /** The end of an experiment at once, for people who asked for less motion. */
  jump(text: string) { this.script = null; this.put(text); const s = this.scene!; for (let t = 0; t < 14 && !s.done; t += 1 / 60) { this.stage.now = t; s.step(1 / 60); s.draw(); } this.stage.shake = 0; this.running = false; try { this.stamp = this.built?.exp.stamp?.(this.built.exp.run()) ?? null; } catch { this.stamp = null; } this.stampA = 1; this.dirty = true; this.draw(); }
  /** An empty tray with nothing written in it, for a picture of the page's own. */
  free(world: string, make: (s: Stage) => Scene, stamp?: [string, string?]) { this.script = null; this.wipe(); this.built = null; this.text = ''; this.wear(WORLD[world]); this.lay(); const m = Math.max(12, this.w * 0.035); this.stage.box = { x: m, y: m, w: this.w - m * 2, h: this.h - m * 2 }; this.scene = make(this.stage); this.running = true; if (stamp) { this.stamp = stamp; this.stampA = 1; } this.dirty = true; }
  /** A sentence it cannot run. It says so. */
  *refuse(text: string) { if (this.text) yield* this.rake('Drop a ball.'); this.wipe(); this.wear(WORLD.Earth); this.built = null; this.text = text; for (let i = 0; i <= text.length; i++) { this.typed = i; this.dirty = true; yield text[i] === ' ' ? 0.06 : 0.03; } this.typed = -1; this.dirty = true; yield 0.4; this.stamp = ['Not in this sandbox yet.']; yield 0.5; }
  no(text: string) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.script = null; this.wipe(); this.wear(WORLD.Earth); this.built = null; this.typed = -1; this.text = text; this.stamp = ['Not in this sandbox yet.']; this.stampA = 1; this.dirty = true; this.draw(); return; } this.cue(s => s.refuse(text)); }
  /** Draw once, for a page that holds still. */
  dirtyAll() { this.dirty = true; this.draw(); }
  end() { this.sand.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.glass.remove(); this.over.remove(); }
}

/** The big tray on the home page: a different corner of physics every few seconds. */
export const HERO = ['Drop a piano and a cat from the Eiffel Tower.', 'Crash two galaxies.', 'Shine white light through a glass prism.', 'Topple 14 dominoes.', 'Drop a hammer and a feather on the Moon.', 'Drop two stones in a pond.'];
export const hero = (from = 0): Play => function* (s) { for (let i = from; ; i++) { const t = HERO[i % HERO.length], next = HERO[(i + 1) % HERO.length]; s.turn = i + 1; yield* s.type(t); s.run(); yield* s.over_(1.6, 8); yield* s.rake(next); } };
/** Write anything. */
export const WRITE: Play = function* (s) { for (;;) { for (const [t, next] of [['Drop a piano and a cat.', 'Crash two galaxies.'], ['Crash two galaxies.', 'Topple 14 dominoes.'], ['Topple 14 dominoes.', 'Drop a piano and a cat.']]) { yield* s.type(t); s.run(); yield* s.over_(1.5, 8); yield* s.rake(next); } } };
/** Change a number, then a word. */
export const CHANGE: Play = function* (s) {
  for (;;) {
    const say = (a: number, it = 'cannonball') => `Throw a ${it} at 30 m/s at ${Math.round(a)}°.`; s.put(say(20)); s.run(); yield* s.over_(0.3, 5); s.stamp = null; yield* s.reach('20°', 24); let last = 0;
    for (let t = 0; t < 2.6; t += s.dt) { const a = 20 + 52 * (1 - Math.cos(Math.min(1, t / 2.4) * Math.PI)) / 2, n = Math.round(a / 2) * 2; if (n !== last) { last = n; s.whole(say(n)); yield* s.follow(`${n}°`); } yield 0; }
    yield* s.lift(); yield 0.7; yield* s.reach('cannonball', 20); yield 0.1; s.whole(say(72, 'beach ball')); yield* s.lift(); yield 1.8; yield* s.rake(say(20));
  }
};
/** Ask what changes it. */
export const ASK: Play = function* (s) { for (;;) { const a = 'Swing a 1 m pendulum.'; s.put(a); s.run(); yield 3.4; yield* s.rake(a); yield* s.ask('How does length change the swing time?', a); yield* s.rake(a); } };
