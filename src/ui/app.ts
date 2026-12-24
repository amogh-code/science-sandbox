import { Sand, rgb } from '../tray/sand';
import { Stage } from '../tray/stage';
import { drawPic } from '../tray/pics';
import { comb, wood } from '../tray/rake';
import { Board, type Ink } from './board';
import { Pebbles } from './plot';
import { TOUR } from './tour';
import { build, type Built } from '../kinds/index';
import { amend, asking, isQuestion, loose, plain, rule, type Study } from '../lang/ask';
import type { Mark } from '../lang/knobs';
import { show, tidy } from '../lang/units';
import { share, type Scene } from '../kinds/kind';
import { WORLD, FLUIDS, type World } from '../know/worlds';
import { MATERIALS, THINGS } from '../know/things';
import { PROOFS } from '../know/proof';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SMALL_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const esc = (t: string) => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
const LIVE = new Set(['fall', 'ramp', 'pendulum', 'spring', 'collide', 'orbit', 'hole', 'tunnel', 'impact', 'twoslit', 'doppler', 'prism', 'rainbow', 'lens', 'wind', 'foil', 'magnet', 'single', 'gas', 'decay', 'epidemic', 'seesaw', 'pulley', 'chladni']);

/** Cheap enough to redraw whole while a number is still under your finger. */
const AT_ONCE = new Set(['fall', 'ramp', 'pendulum', 'orbit', 'prism', 'rainbow', 'lens', 'magnet', 'collide', 'spring', 'impact', 'tunnel', 'seesaw', 'pulley']);

/** While a sheet is up, only the dot stays in the corner. */
const tuck = (on: boolean) => (window as unknown as { Amogh?: { tuck(on: boolean): void } }).Amogh?.tuck(on);

export class App {
  sand: Sand; stage: Stage; board = new Board(); text = ''; last = ''; built: Built | null = null; quiz: Study | null = null; scene: Scene | null = null; world: World = WORLD.Moon;
  hold = true; done = false; stampText: [string, string?] | null = null; private stampA = 0; private lineA = 1; private seen = -1; private dirty = true; editing = false; live = false; private hint: [string, string?] | null = null;
  private rake: { t: number; x: number; go: () => void } | null = null; private bench: Pebbles[] = []; private calm = matchMedia('(prefers-reduced-motion: reduce)'); private clock = 0; private stamps = 0; private shakeV = 0; private shakeX = 0; private slow = 0; private frames = 0; scale = 1; still = false; private finger: { x: number; y: number; x0: number; y0: number; t0: number; id: number; t: number; vx: number; vy: number; own: boolean } | null = null; private rects: { el: HTMLElement; m: Mark }[] = []; private visible = true; private idle = 0;

  constructor() {
    this.sand = new Sand($('sand') as unknown as HTMLCanvasElement, Stage.look(this.world)); this.stage = new Stage(this.sand, $('over') as unknown as HTMLCanvasElement); this.stage.world = this.world; this.scale = Math.min(devicePixelRatio || 1, 1.5); this.size();
    let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 140) return; w = innerWidth; h = innerHeight; this.size(); this.show(this.text, false); }); new IntersectionObserver(e => { this.visible = e[0].isIntersecting; }).observe($('tray')); this.hands(); this.pen(); this.buttons();
  }
  private size() { const r = $('tray').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), o = this.stage.over; this.sand.resize(Math.round(r.width), Math.round(r.height), this.scale); this.board.size(r.width, r.height, this.scale); o.width = Math.round(r.width * d); o.height = Math.round(r.height * d); this.stage.c.setTransform(d, 0, 0, d, 0, 0); this.dirty = true; }

  /** Take a sentence and make it happen. rake: sweep the old one away first. */
  show(text: string, rake = true, from?: string) {
    text = text.trim(); if (from !== undefined) this.last = from; this.trying = isQuestion(text) ? { text, run: asking(plain(text), this.last || undefined), n: 0 } : null; if (rake && !this.calm.matches && !this.still && this.scene) { this.close(); const nx = this.peek(text); this.sand.next = Stage.look(nx); this.rake = { t: 0, x: -90, go: () => { this.set(text); } }; return; } this.set(text);
  }
  private peek(t: string) { const b = build(plain(t)); return b?.exp.world ?? this.world; }
  /** A question means dozens of whole experiments. They run between frames, starting while the sand is still being raked. */
  private trying: { text: string; run: ReturnType<typeof asking>; n: number; out?: Study | null } | null = null;
  private pump(ms: number) { const q = this.trying; if (!q || q.out !== undefined) return; const t0 = performance.now(); do { const r = q.run.next(); if (r.done) { q.out = r.value; return; } q.n++; } while (performance.now() - t0 < ms); }
  private set(text: string) {
    this.pump(this.still ? Infinity : 12); const q = this.trying; if (q && q.out === undefined) { this.text = text; this.quiz = null; this.built = null; this.words(); this.begin(); return; } this.trying = null;
    this.text = text; this.quiz = q?.out ?? null; this.built = null; let b: Built | null = null; const p = plain(text); if (!this.quiz) { b = build(p); if (!b && this.last) { const a = amend(this.last, text); if (a) { this.text = text = a; b = build(a); } } if (b && p !== text) this.text = text = b.text = p.replace(/^./, c => c.toUpperCase()); if (b) b = build(text) ?? b; }
    this.built = b; if (b) this.last = text; this.keep(text); this.wear(this.quiz ? this.quiz.of.exp.world : b?.exp.world ?? this.world); this.sand.look = this.sand.next = Stage.look(this.world); this.sand.sweep = -1e6; this.words(); this.begin(); history.replaceState(null, '', '#' + encodeURIComponent(this.quiz ? `${this.last} ~ ${text}` : text));
  }
  /** Remember where you were, on this device only. */
  private keep(text: string) { if (this.still || !(this.quiz || this.built)) return; try { localStorage.setItem('sandbox:last', this.quiz ? `${this.last} ~ ${text}` : text); } catch { /* private window */ } }
  private wear(w: World) { this.world = this.stage.world = w; this.stage.dark = w.id === 'space'; const s = document.documentElement.style, ink = w.ink; s.setProperty('--sand', w.sand); s.setProperty('--dark', w.dark); s.setProperty('--ink', ink); }

  /** Lay the sentence out as real text, so it wraps, focuses and reads aloud; the sand copies where each word fell. */
  words() {
    const h = $('line'), t = this.text, marks = (this.built?.knobs.marks ?? []).slice().sort((a, b) => a.i0 - b.i0), out: string[] = []; let at = 0; const w = this.sand.w, n = Math.max(14, t.length), big = w < 700 ? Math.min(w * 0.098, 42) : Math.min(w * 0.058, 84, this.sand.h * 0.105); h.style.setProperty('--size', '1px'); const size = Math.round(big * Math.min(1, Math.max(0.56, Math.sqrt((w < 700 ? 44 : 50) / n)))); $('line').style.setProperty('--size', size + 'px'); $('pen').style.setProperty('--size', size + 'px');
    const run = (s: string) => out.push(s.replace(/\S+/g, x => `<span class="w">${esc(x)}</span>`)); this.rects = []; const used: Mark[] = [];
    for (const m of marks) { if (m.i0 < at) continue; run(t.slice(at, m.i0)); const s = t.slice(m.i0, m.i1), k = this.built!.knobs.list.find(k => k.id === m.knob); const attr = m.kind === 'num' ? `role="slider" aria-label="${esc(k?.label ?? m.knob ?? 'number')}" aria-valuenow="${esc(s)}" aria-valuetext="${esc(k ? show(k.v, k.dim) : s)}"` : `role="button" aria-haspopup="dialog" aria-label="${esc(s)}, swap"`; out.push(`<span class="live ${m.kind === 'num' ? 'num' : 'swap'}" tabindex="0" data-m="${used.length}" ${attr}>${s.replace(/\S+/g, x => `<span class="w">${esc(x)}</span>`)}</span>`); used.push(m); at = m.i1; }
    run(t.slice(at)); h.innerHTML = out.join('').replace(/(role="slider"(?:(?!role=).)*?<\/span><\/span>) (?=<span class="w">[^<]{1,5}<)/g, '$1\u00a0') || '&nbsp;'; h.querySelectorAll<HTMLElement>('.live').forEach(el => this.rects.push({ el, m: used[+el.dataset.m!] })); this.adds(); this.room(); this.dirty = true;
  }
  private get upright() { return this.sand.w < 700; } private get short() { return this.sand.h < 480; }
  /** Where the experiment may stand: under the words, above the stones. */
  private room() { if (this.bare) { const w = this.sand.w, h = this.sand.h; this.stage.box = { x: w * 0.05, y: h * 0.07, w: w * 0.9, h: h * 0.86 }; return; } const s = this.stage, T = $('tray').getBoundingClientRect(), a = $('adds').childElementCount ? $('adds') : $('line'), top = a.getBoundingClientRect().bottom - T.top + (s.small ? 12 : 22), h = this.sand.h, foot = this.upright ? Math.min(226, h * 0.29) : this.short ? 76 : 148, side = s.small ? 14 : 34; s.box = { x: side, y: top, w: this.sand.w - side * 2, h: Math.max(120, h - top - foot) }; }

  private adds() { this.chips(); if (!this.editing && (this.built || this.quiz)) $('adds').append(this.send()); }
  private chips() {
    const box = $('adds'), b = this.built; box.className = ''; box.replaceChildren(); const put = (t: string, go: () => void, label = t) => { const e = document.createElement('button'); e.textContent = t; e.setAttribute('aria-label', label); e.dataset.touch = ''; e.onclick = go; box.append(e); };
    if (this.editing) { if (this.text.trim()) return; box.className = 'plain'; for (const t of ['Drop a cat from ', 'Throw a piano at ', 'What if the Sun ']) put(t.trim() + '…', () => this.fill(t)); return; } if (this.trying) return; if (!b && !this.quiz) { box.className = 'plain'; for (const t of TOUR.slice(2, this.stage.small ? 4 : 5)) put(t, () => this.show(t)); return; } if (!b) { put(this.last, () => this.show(this.last), 'Back to: ' + this.last); box.className = 'plain'; return; }
    const max = this.stage.small ? 2 : 4, say = b.knobs.assumed().filter(a => a.say && a.say.trim() && !/^from 0 /.test(a.say)).slice(0, max - 1); const add = (s: string) => () => this.show(this.text.replace(/\s*\.?\s*$/, '') + ' ' + s + '.', false);
    for (const m of b.knobs.marks) { const t = m.kind === 'thing' && b.r.strangers(['drop', 'throw', 'launch', 'fire', 'roll', 'slide', 'float', 'toss', 'push', 'kick', 'swing', 'hang', 'crash', 'put']).find(x => x.i0 === m.i0); if (t && !t.mass) put(`1 kg ${t.said}?`, () => this.show(this.text.slice(0, m.i0) + '1 kg ' + this.text.slice(m.i0), false), `How heavy is the ${t.said}?`); }
    for (const a of say) put(a.say!, add(a.say!)); if (!b.r.worlds.length && ['fall', 'ramp', 'pendulum', 'spring', 'domino', 'wreck', 'rangoli', 'double', 'cradle', 'pulley', 'seesaw'].includes(b.kind.id) && !b.r.fluids.length) put(['on the Moon', 'on Mars', 'on Jupiter'][this.text.length % 3], add(['on the Moon', 'on Mars', 'on Jupiter'][this.text.length % 3])); else if (b.kind.id === 'fall' && b.exp.world.air && !b.knobs.noAir() && !b.r.fluids.length) put('without air', add('without air'));
  }

  /** Your experiment is a link: pass it on. */
  private send() {
    const b = document.createElement('button'); b.className = 'send'; b.dataset.touch = ''; b.setAttribute('aria-label', 'Send this experiment to someone'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8L12 3.500 16.500 8M5 12v7.500h14V12"/></svg><span>Send</span>'; const say = (t: string) => { b.lastElementChild!.textContent = t; setTimeout(() => { b.lastElementChild!.textContent = 'Send'; }, 1800); };
    b.onclick = async () => { const url = location.href; if (this.sheet && navigator.share) { try { await navigator.share({ title: this.text, url }); } catch { /* closed without sending */ } return; } try { await navigator.clipboard.writeText(url); say('Link copied'); } catch { say('Copy the address above'); } }; return b;
  }

  begin() {
    if (!this.dialled) this.close(); const s = this.stage; s.clear(); this.sand.rub(0, this.sand.w); this.done = false; this.stampText = null; this.stampA = 0; this.bench = []; this.idle = 0; this.live = false; s.shake = 0;
    if (this.trying) { this.scene = this.count(); this.stampText = ['Trying it again and again.']; } else if (this.quiz) this.scene = this.study(this.quiz); else if (this.built) { this.scene = this.built.exp.scene(s); if (this.scene.wait && !this.hold) this.scene.wait = false; } else { this.scene = null; this.stampText = ['Not in this sandbox yet.', 'try one of these']; this.done = true; }
    this.lineA = this.still || this.calm.matches ? 1 : Math.min(this.lineA, 0.999); this.dirty = true; ($('ask') as HTMLButtonElement).disabled = !(this.quiz || this.built?.exp.measures.length && loose(this.built).length);
  }
  /** One pebble for every run so far, laid out in rows of ten. */
  private count(): Scene {
    const s = this.stage, app = this, z = Math.min(46, s.box.w / 11), x0 = s.sand.w / 2 - z * 4.5, y0 = s.box.y + s.box.h * 0.3; let put = 0; return { step() { const q = app.trying; if (!q) return; app.pump(11); while (put < q.n) { const x = x0 + (put % 10) * z, y = y0 + Math.floor(put / 10) * z; s.sand.stroke(x, y, x, y + 0.01, z * 0.36, 5); put++; } if (q.out !== undefined) app.set(q.text); }, draw() { const c = s.c; c.save(); c.shadowColor = 'rgba(22,12,2,.5)'; c.shadowBlur = 5; c.shadowOffsetX = c.shadowOffsetY = 5; for (let i = 0; i < put; i++) { c.fillStyle = (s.dark ? ['#e9e2d2', '#cfc6b4', '#f5efe2'] : ['#6f6a63', '#8d877d', '#5b5650'])[i % 3]; c.beginPath(); c.ellipse(x0 + (i % 10) * z, y0 + Math.floor(i / 10) * z, z * 0.24, z * 0.2, i, 0, 7); c.fill(); } c.restore(); } } as Scene;
  }
  private study(q: Study): Scene {
    const s = this.stage, n = q.runs.length, b = s.box, cols = n === 1 ? 1 : this.upright ? (n > 2 ? 2 : 1) : n, rows = Math.ceil(n / cols), gx = s.small ? 14 : 40, cap = s.small ? 30 : 44, z = s.small ? (cols > 1 ? 13 : 17) : n > 3 ? 17 : 21, W = Math.min((b.w - gx * (cols - 1)) / cols, n === 1 ? 760 : 520), H = Math.min(b.h / rows - cap - 22, W * 0.8), x0 = b.x + (b.w - W * cols - gx * (cols - 1)) / 2, y0 = b.y + (b.h - (H + cap + 22) * rows) / 2 + cap;
    /* On an upright phone the stones stand in the bottom right corner. */ const stones = this.upright && y0 + rows * (H + cap + 22) - cap > $('ask').parentElement!.getBoundingClientRect().top - $('tray').getBoundingClientRect().top ? 58 : 0;
    this.bench = q.runs.map((r, i) => { const L = r.law, lo = Math.min(...r.xs), hi = Math.max(...r.xs), at = (u: number) => lo + (hi - lo) * u, line: [number, number][] | undefined = L.kind === 'power' ? Array.from({ length: 60 }, (_, i) => [at(i / 59), L.k * at(i / 59) ** L.p]) : L.kind === 'line' ? [[lo, L.a + L.b * lo], [hi, L.a + L.b * hi]] : r.xs.map((x, i) => [x, r.ys[i]] as [number, number]).filter(p => isFinite(p[1])); return new Pebbles(s, { x: x0 + (i % cols) * (W + gx), y: y0 + Math.floor(i / cols) * (H + cap + 22), w: W - (Math.floor(i / cols) === rows - 1 && i % cols === cols - 1 ? stones : 0), h: H }, { xs: r.xs, ys: r.ys, line, y0: r.law.kind === 'power' && r.law.p > 0, tint: i, lo: show(lo, r.knob.dim), hi: show(hi, r.knob.dim), caption: n === 1 ? r.knob.label : rule(r, q.measure), size: z }, i * 0.35); });
    const bench = this.bench, app = this; return { step(dt) { for (const p of bench) p.step(dt); this.done = bench.every(p => p.done); }, draw() { for (const p of bench) p.draw(); }, touch(h) { if (h.phase !== 'down') return false; const i = bench.findIndex(p => p.inside(h.px, h.py)); if (i < 0) return false; const j = bench[i].near(h.px, h.py); if (j < 0) return false; app.adopt(q.runs[i].knob.id, q.runs[i].xs[j]); return true; } };
  }
  /** Tap a pebble: go back to the experiment with that setting. */
  private adopt(id: string, v: number) { const b = this.quiz!.of, m = b.knobs.marks.find(m => m.knob === id), k = b.knobs.list.find(k => k.id === id)!; let t = b.text; if (m && k.q) t = t.slice(0, m.i0) + this.num(v, m, k.q.k, k.q.off, k.whole) + t.slice(m.i1); else if (k.say) t = t.replace(/\s*\.?\s*$/, '') + ' ' + k.say.replace('{}', show(v, k.dim)) + '.'; this.show(t); }

  /** Real measurements as pebbles, the engine as one groove. Used to make the pictures further down the page. */
  proof(id: string) {
    const p = PROOFS[id]?.(); if (!p) return; this.bare = true; this.built = null; this.quiz = null; this.hold = false; this.text = p.say; this.wear(WORLD[p.world]); this.sand.look = this.sand.next = Stage.look(this.world); $('line').textContent = ''; $('adds').replaceChildren(); this.room(); const s = this.stage; s.clear(); this.sand.rub(0, this.sand.w); this.stampText = null; this.done = false;
    const w = this.sand.w, h = this.sand.h, z = Math.round(w / 34), one = new Pebbles(s, { x: w * 0.07, y: h * 0.15, w: w * 0.87, h: h * 0.73 }, { ...p, y0: !p.logy, size: z }); this.bench = [one]; this.scene = { step(dt) { one.step(dt); this.done = one.done; }, draw() { one.draw(); } }; this.dirty = true;
  }
  bare = false;

  // ---- time ----
  frame(dt: number, draw = true) {
    const s = this.stage; this.clock += dt; s.now = this.clock; this.idle += dt; if (this.rake) { this.pump(5); return this.sweep(dt, draw); }
    if (this.scene && !(this.scene.wait && this.hold) && !this.editing) { this.scene.step(dt); const e = this.built?.exp.settle; if (e && !this.done) this.sand.settle(e, dt); if (this.scene.done && !this.done) { this.done = true; this.finish(); } }
    // The very first tray hangs still until someone touches it, so say that it can be touched.
    if (this.scene?.wait && this.hold && !this.stampText && this.idle > 0.9) { this.hint = this.stampText = [this.sheet ? 'Tap to let go.' : 'Click to let go.']; this.stampA = 0; } else if (this.hint && !(this.scene?.wait && this.hold)) { if (this.stampText === this.hint) this.stampText = null; this.hint = null; this.stampA = 0; this.dirty = true; }
    if (this.stampText && this.stampA < 1) { this.stampA = Math.min(1, this.stampA + dt * 3.2); this.dirty = true; } if (this.lineA < 1) { this.lineA = Math.min(1, this.lineA + dt * 4); this.dirty = true; } if (s.labelled !== this.seen) { this.seen = s.labelled; this.dirty = true; }
    if (draw) { this.jolt(dt); s.c.clearRect(0, 0, this.sand.w, this.sand.h); this.scene?.draw(); this.paint(); }
  }
  /** One experiment that breaks must not take the tray with it. */
  private jam() { this.scene = null; this.bench = []; this.stage.clear(); this.stampText = ['Something jammed.', 'change the sentence or try the next one']; this.stampA = 0; this.done = true; this.dirty = true; }
  finish() { const b = this.built; if (this.quiz) this.stampText = this.quiz.say; else if (b) { try { this.stampText = b.exp.stamp?.(b.exp.run()) ?? null; } catch { this.stampText = null; } } if (this.stampText) $('said').textContent = this.stampText.filter(Boolean).join('. '); this.dirty = true; }
  private jolt(dt: number) { const s = this.stage; if (s.shake > 0.01 && !this.calm.matches) { this.shakeV += s.shake * 520; s.shake = 0; } this.shakeV += (-this.shakeX * 900 - this.shakeV * 16) * dt; this.shakeX += this.shakeV * dt; const x = Math.abs(this.shakeX) < 0.05 ? 0 : Math.max(-16, Math.min(16, this.shakeX)); $('shake').style.transform = x ? `translate(${(x * 0.4).toFixed(2)}px,${x.toFixed(2)}px) scale(${(1 + Math.max(2 * Math.abs(x) / this.sand.h, Math.abs(x) / this.sand.w)).toFixed(4)})` : ''; }
  private paint() { const s = this.stage, k = this.stampA; this.sand.calm = [s.box.y - 10, this.sand.h - (this.upright ? 150 : this.short ? 70 : 130) * k + (1 - k) * 400]; if (this.dirty) { this.board.put(this.sand, this.ink()); this.dirty = false; } this.sand.render(this.clock); }
  private sweep(dt: number, draw: boolean) {
    const r = this.rake!, w = this.sand.w, s = this.stage; r.t += dt / 0.95; const q = Math.min(1, r.t), e = q * q * (3 - 2 * q), x = -90 + (w + 220) * e; comb(this.sand, r.x, x, 3.5 * (1 - e * 0.4)); r.x = x; if (draw) { s.c.clearRect(0, 0, w, this.sand.h); s.c.save(); s.c.beginPath(); s.c.rect(x, 0, w, this.sand.h); s.c.clip(); this.scene?.draw(); s.c.restore(); wood(s.c, x, this.sand.h); this.paint(); } if (q >= 1) { this.rake = null; this.hold = false; r.go(); }
  }

  /** Read back where the browser put each word, then press it there. */
  private ink(): Ink[] {
    const out: Ink[] = [], T = $('tray').getBoundingClientRect(), c = this.stage.c, size = parseFloat($('line').style.getPropertyValue('--size')), a = 0.2 + 0.8 * this.lineA; c.font = `700 ${size}px Quicksand, sans-serif`; const up = c.measureText('H').fontBoundingBoxAscent; const col = (m?: Mark) => m && m.tint !== undefined ? this.stage.hue(m.tint) : this.world.ink;
    if (!this.bare) document.querySelectorAll<HTMLElement>('#line .w').forEach(el => { const p = el.parentElement!, i = p.classList.contains('live') ? +p.dataset.m! : -1, m = i >= 0 ? this.rects[i]?.m : undefined; const r = el.getBoundingClientRect(), x = r.left - T.left, y = r.top - T.top + up; const e: Ink = { text: el.textContent!, x, y, size, color: col(m), a }; if (m && !this.editing) { if (m.kind === 'num') e.dots = [x, x + r.width]; else e.bar = [x, x + r.width]; } out.push(e); });
    for (const l of this.stage.labels) if (!l.wait || this.clock > l.wait) out.push({ text: l.text, x: l.x, y: l.y, size: l.size, color: l.color ?? this.world.ink, align: l.align ?? 'left' });
    if (this.stampText && !this.editing && !this.bare) { const s = this.stage, A = this.stampA, k = A * A * (3 - 2 * A), [t, u] = this.stampText, w = this.sand.w, h = this.sand.h; const up = this.upright, z0 = up ? 40 : this.short ? 34 : 68, gutter = this.short ? 520 : 660, area = up ? w - 100 : Math.min(w - gutter, 900), x = up ? 20 : 250 + Math.max(0, area) / 2 + (w - gutter - area) / 2, al: CanvasTextAlign = up ? 'left' : 'center'; c.font = `700 100px Quicksand, sans-serif`; const z = Math.min(z0, area / c.measureText(t).width * 100), v = s.small ? 17 : 23, z2 = u ? Math.min(v, area / c.measureText(u).width * 100) : 0, y = up ? h - 100 : h - (this.short ? (u ? 34 : 22) : u ? 56 : 40); out.push({ text: t, x, y: y - (1 - k) * 10, size: z, color: this.stage.hue(0), a: k, align: al }); if (u) out.push({ text: u, x, y: y + z2 * 1.35, size: z2, color: this.world.ink, a: k, align: al }); }
    return out;
  }

  // ---- hands ----
  private hands() {
    const tray = $('tray'), at = (e: PointerEvent | Touch) => { const r = tray.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; const send = (phase: 'down' | 'move' | 'up', px: number, py: number, vx = 0, vy = 0) => { const s = this.stage; return !!this.scene?.touch?.({ x: s.wx(px), y: s.wy(py), px, py, phase, vx: vx / s.k, vy: -vy / s.k }); };
    const start = (px: number, py: number, id: number, when = performance.now()) => { this.close(); this.idle = 0; if (this.rake) return false; const own = send('down', px, py); if (this.scene?.wait) this.scene.wait = false; this.hold = false; this.finger = { x: px, y: py, x0: px, y0: py, t0: when, id, t: performance.now(), vx: 0, vy: 0, own }; return own; };
    const move = (px: number, py: number) => { const f = this.finger; if (!f) return; this.idle = 0; const now = performance.now(), dt = Math.max(1, now - f.t) / 1000; f.vx += ((px - f.x) / dt - f.vx) * 0.4; f.vy += ((py - f.y) / dt - f.vy) * 0.4; if (!send('move', px, py, f.vx, f.vy)) this.sand.stroke(f.x, f.y, px, py, 11, 8); f.x = px; f.y = py; f.t = now; };
    /* A flick is timed by the finger, not by when a busy phone got round to it. */ const end = (flick = false, when = 0) => { const f = this.finger; if (!f) return; if (flick && !f.own && this.scene && when - f.t0 < 600 && Math.abs(f.x - f.x0) > 100 && Math.abs(f.x - f.x0) > 3 * Math.abs(f.y - f.y0) && f.y > this.sand.h * 0.5) { this.finger = null; this.go(f.x < f.x0 ? 1 : -1); return; } const lag = performance.now() - f.t > 90 ? 0 : 1; send('up', f.x, f.y, f.vx * lag, f.vy * lag); this.finger = null; };
    const canvas = $('shake'); canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; canvas.setPointerCapture(e.pointerId); const [x, y] = at(e); if (this.editing) { this.stop(true); return; } start(x, y, e.pointerId); }); canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && this.finger) move(...(at(e) as [number, number])); }); for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, e => { if (e.pointerType !== 'touch') end(); });
    // Touch: grab the thing under the finger and stop the page scrolling only then.
    canvas.addEventListener('touchstart', e => { if (this.editing) { this.stop(true); return; } const t = e.changedTouches[0], [x, y] = at(t); if (start(x, y, t.identifier, e.timeStamp)) e.preventDefault(); }, { passive: false }); canvas.addEventListener('touchmove', e => { const f = this.finger, t = [...e.changedTouches].find(t => t.identifier === f?.id); if (!t || !f) return; if (f.own && e.cancelable) e.preventDefault(); move(...(at(t) as [number, number])); }, { passive: false }); for (const n of ['touchend', 'touchcancel'] as const) canvas.addEventListener(n, e => end(n === 'touchend', e.timeStamp));
    const line = $('line'); let drag: { i: number; x: number; v: number; moved: boolean; el: HTMLElement } | null = null; let queued = false;
    line.addEventListener('pointerdown', e => { const el = (e.target as HTMLElement).closest<HTMLElement>('.num'); if (!el) return; e.preventDefault(); this.close(); this.hold = false; const m = this.rects[+el.dataset.m!].m, k = this.knob(m); drag = { i: +el.dataset.m!, x: e.clientX, v: k.v, moved: false, el }; line.setPointerCapture(e.pointerId); });
    line.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (!drag.moved && Math.abs(d) < 5) return; drag.moved = true; if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (drag) this.turn(drag.i, drag.v, d); }); });
    for (const n of ['pointerup', 'pointercancel'] as const) line.addEventListener(n, () => { const d = drag; drag = null; if (d && !d.moved) { if (this.sheet) this.dial(d.i); else this.write(this.rects[d.i].m); } if (d?.moved) { this.live = false; this.begin(); } });
    let spin = 0; line.addEventListener('wheel', e => { const el = (e.target as HTMLElement).closest<HTMLElement>('.num'); if (!el || e.ctrlKey) return; e.preventDefault(); this.hold = false; const i = +el.dataset.m!; this.turn(i, this.knob(this.rects[i].m).v, Math.sign(-e.deltaY || e.deltaX) * 16, true); clearTimeout(spin); spin = window.setTimeout(() => { this.live = false; this.begin(); }, 260); }, { passive: false });
    line.addEventListener('click', e => { const el = (e.target as HTMLElement).closest<HTMLElement>('.live'); if (!el) return this.write(); if (el.classList.contains('swap')) this.pick(+el.dataset.m!, el); });
    line.addEventListener('keydown', e => { const el = e.target as HTMLElement, i = +(el.dataset.m ?? -1); if (i < 0) return; const m = this.rects[i].m; if (m.kind === 'num' && /^Arrow/.test(e.key)) { e.preventDefault(); this.hold = false; const up = e.key === 'ArrowRight' || e.key === 'ArrowUp'; this.turn(i, this.knob(m).v, up ? 16 : -16, true); this.live = false; this.begin(); (document.querySelector(`[data-m="${i}"]`) as HTMLElement)?.focus(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (m.kind === 'num') this.write(m); else this.pick(i, el); } });
  }
  private knob(m: Mark) { const k = this.built!.knobs.list.find(k => k.id === m.knob), q = this.built!.r.qty.find(q => q.i0 === m.i0)!; return { v: k?.v ?? q.v, min: k?.min ?? q.v / 10, max: k?.max ?? q.v * 10, k: q.k, off: q.off, whole: k?.whole || q.dim === 'count' && Number.isInteger(q.raw) && q.raw >= 1 && !!k?.whole }; }
  private num(v: number, m: Mark, k: number, off: number, whole?: boolean) { const n = (v - off) / k, was = this.text.slice(m.i0, m.i1); if (whole && /^[a-z]/i.test(was) && SMALL_WORDS[Math.round(n)]) return SMALL_WORDS[Math.round(n)]; if (whole) return String(Math.round(n)); const a = Math.abs(n); return a >= 1e6 || a < 1e-3 ? tidy(n).replace('×10', '×10') : String(+n.toPrecision(a >= 100 ? 3 : 2)); }
  /** Drag a number: small ones step, big ones stretch. */
  private turn(i: number, v0: number, dx: number, key = false) {
    const m = this.rects[i].m, k = this.knob(m); let v: number; const line = m.dim === 'angle' || m.dim === 'temp' || m.dim === 'percent' || (k.whole && k.max <= 60); if (line) { const step = (k.max - k.min) / 520; v = v0 + dx * (key ? Math.max(step, k.whole ? 1 / 16 : (k.max - k.min) / 900) : Math.max(step, k.whole ? 1 / 22 : 0)); } else v = v0 * Math.exp(dx / 170); v = Math.min(k.max, Math.max(k.min, v)); if (k.whole) v = Math.round(v);
    const by = this.num(v, m, k.k, k.off, k.whole); if (by === this.text.slice(m.i0, m.i1)) return; const t = this.text.slice(0, m.i0) + by + this.text.slice(m.i1); const b = build(t); if (!b || b.kind !== this.built!.kind) return; this.text = this.last = t; this.built = b; if (b.exp.world !== this.world) { this.wear(b.exp.world); this.sand.look = this.sand.next = Stage.look(this.world); } this.lineA = 1; this.words(); this.begin(); this.lineA = 1; if (AT_ONCE.has(b.kind.id)) { const s = this.scene!; for (let t = 0; t < 12 && !s.done; t += 0.03) { s.step(0.03); s.draw(); } this.stage.shake = 0; this.done = true; } if (LIVE.has(b.kind.id)) { this.live = true; this.finish(); this.stampA = 1; } history.replaceState(null, '', '#' + encodeURIComponent(t));
  }

  // ---- words you swap ----
  close() { const p = $('picker'); if (p.hidden) return; p.hidden = true; this.dialled = false; tuck(false); }
  private pick(i: number, el: HTMLElement) {
    const m = this.rects[i].m, p = $('picker'); this.close(); p.replaceChildren(); p.className = this.sheet ? 'sheet' : ''; p.setAttribute('aria-label', 'Swap it for'); const now = this.text.slice(m.i0, m.i1).toLowerCase(); p.style.gridTemplateColumns = m.kind === 'pick' || m.kind === 'place' ? 'repeat(2, 1fr)' : '';
    for (const id of m.choices ?? []) { const b = document.createElement('button'); b.dataset.touch = ''; b.setAttribute('aria-pressed', String(id.toLowerCase() === now)); const t = m.kind === 'thing' && THINGS.find(t => t.id === id || t.names.split(',').includes(id)); if (t) { const c = document.createElement('canvas'); c.width = 104; c.height = 92; const x = c.getContext('2d')!; x.scale(2, 2); x.translate(26, 23); const s = 40 / Math.max(t.w, t.h); drawPic(x, t.pic, Math.max(t.w * s, t.pic === 'feather' ? 12 : 4), Math.max(t.h * s, 4), t.color, { sh: 3 }); b.append(c); } else if (m.kind === 'world' || m.kind === 'fluid' || m.kind === 'mat') { const d = document.createElement('i'); d.style.background = m.kind === 'world' ? (id === 'Earth' ? '#3f86c9' : WORLD[id].sand) : m.kind === 'fluid' ? FLUIDS[id].tint : (MATERIALS[id] ?? MATERIALS[({ wood: 'wooden', iron: 'steel', water: 'ice' } as Record<string, string>)[id]])?.color ?? '#999'; b.append(d); } else b.className = 'words'; b.append(id); b.onclick = () => { this.hold = false; this.show(this.swap(m, id)); }; p.append(b); }
    p.hidden = false; if (this.sheet) { p.style.cssText = ''; tuck(true); (p.firstElementChild as HTMLElement)?.focus({ preventScroll: true }); return; } const T = $('tray').getBoundingClientRect(), r = el.getBoundingClientRect(), w = p.offsetWidth; p.style.left = Math.min(T.width - w - 10, Math.max(10, r.left - T.left + r.width / 2 - w / 2)) + 'px'; p.style.top = r.bottom - T.top + 14 + 'px'; p.style.maxHeight = Math.max(180, T.height - (r.bottom - T.top) - 40) + 'px'; (p.firstElementChild as HTMLElement)?.focus({ preventScroll: true });
  }
  /** On a phone, words and numbers are changed at the bottom of the screen, where the thumb is. */
  private get sheet() { return matchMedia('(pointer: coarse)').matches; }
  private dialled = false;
  /** A wheel for the thumb: pull it sideways and the number turns. */
  private dial(i: number) {
    this.close(); const p = $('picker'), m = this.rects[i].m, name = this.built!.knobs.list.find(k => k.id === m.knob)?.label ?? 'number'; this.dialled = true; p.className = 'sheet dial'; p.style.cssText = ''; p.setAttribute('aria-label', name); p.innerHTML = `<p>${esc(name)}</p><output></output><button class="pill" data-touch>Type it</button><div class="wheel" role="slider" tabindex="0" aria-label="${esc(name)}"></div>`;
    const wheel = p.querySelector<HTMLElement>('.wheel')!, out = p.querySelector('output')!, unit = /^\s?(m|cm|mm|km|nm|kg|g|s|°|%|m\/s|km\/s|km\/h|k?Hz|m?T|[Mk]?eV|V|tonnes?|°C)(?![a-zA-Z/])/;
    const say = () => { const n = this.rects[i].m, t = this.text.slice(n.i0, n.i1) + (unit.exec(this.text.slice(n.i1))?.[0] ?? ''); if (out.textContent !== t) { out.textContent = t; navigator.vibrate?.(4); } wheel.setAttribute('aria-valuenow', t); };
    let from = 0, v0 = 0, pos = 0, speed = 0, held = -1, at = 0, x = 0, t0 = 0; const move = () => { this.turn(i, v0, pos - from); wheel.style.backgroundPositionX = pos + 'px'; say(); }, rest = () => { this.live = false; this.begin(); };
    wheel.onpointerdown = e => { cancelAnimationFrame(at); held = e.pointerId; wheel.setPointerCapture(held); x = e.clientX; from = pos; v0 = this.knob(this.rects[i].m).v; speed = 0; t0 = e.timeStamp; };
    wheel.onpointermove = e => { if (e.pointerId !== held) return; const d = e.clientX - x, dt = Math.max(1, e.timeStamp - t0); x = e.clientX; t0 = e.timeStamp; speed += (d / dt - speed) * 0.5; pos += d; cancelAnimationFrame(at); at = requestAnimationFrame(move); };
    wheel.onpointerup = wheel.onpointercancel = e => { if (e.pointerId !== held) return; cancelAnimationFrame(at); held = -1; if (e.timeStamp - t0 > 80) speed = 0; let was = performance.now(); const roll = (now: number) => { const dt = Math.min(34, Math.max(0, now - was)); was = now; pos += speed * dt; speed *= Math.exp(-dt / 170); move(); if (Math.abs(speed) > 0.03 && this.dialled) at = requestAnimationFrame(roll); else rest(); }; if (Math.abs(speed) > 0.05 && !this.calm.matches) at = requestAnimationFrame(roll); else { move(); rest(); } };
    wheel.onkeydown = e => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); v0 = this.knob(this.rects[i].m).v; from = pos; pos += /Right|Up/.test(e.key) ? 16 : -16; move(); rest(); }; p.querySelector('button')!.onclick = () => { this.close(); this.write(this.rects[i].m); };
    p.hidden = false; tuck(true); say(); wheel.focus({ preventScroll: true });
  }
  /** Put another word in and mend the grammar around it. */
  swap(m: Mark, id: string) {
    let a = this.text.slice(0, m.i0), b = this.text.slice(m.i1), w = id; const was = this.text.slice(m.i0, m.i1); if (m.kind === 'world') { const the = WORLD[id].ofThe; a = a.replace(/\bthe\s+$/i, ''); w = (the || (id === 'Earth' && /\b(the)\s+$/i.test(this.text.slice(0, m.i0))) ? 'the ' : '') + id; } if (m.kind === 'fluid') { a = a.replace(/\b(the|a|an)\s+$/i, ''); if (id === 'the Dead Sea') w = id; }
    if (m.kind === 'place') { a = a.replace(/\b(the|a|an|my)\s+$/i, ''); w = (/^(plane|roof|table)$/.test(id) ? 'a ' : /^(Burj)/.test(id) ? 'the ' : 'the ') + id; } if (/s$/.test(was) && !/s$/.test(w) && m.kind === 'thing' && /(\d|two|three|four|five|six|seven|eight|nine|ten)\s+$/.test(a)) w += 's'; if (/\b(a|an)\s+$/i.test(a)) a = a.replace(/\b(an?)(\s+)$/i, (_, x: string, s: string) => (/^[aeiou]/i.test(w) ? 'an' : 'a').replace(/^a/, x[0]) + s); if (m.kind !== 'world' && m.kind !== 'place' && a.trim() === '') w = w.replace(/^./, c => c.toUpperCase()); return a + w + b;
  }

  // ---- writing ----
  private pen() {
    const p = $<HTMLTextAreaElement>('pen'); let wait = 0; p.addEventListener('input', () => { this.text = p.value.replace(/\n/g, ' '); if (p.value !== this.text) p.value = this.text; this.built = null; this.words(); this.fitPen(); clearTimeout(wait); wait = window.setTimeout(() => { if (this.editing) this.preview(); }, 260); }); p.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(wait); this.stop(true); } if (e.key === 'Escape') { p.value = this.last; this.stop(true); } }); $('adds').addEventListener('pointerdown', e => { if (this.editing) e.preventDefault(); }); p.addEventListener('blur', () => setTimeout(() => { if (this.editing) this.stop(true); }, 120));
  }
  /** Start a sentence for someone looking at an empty tray. */
  private fill(t: string) { const p = $<HTMLTextAreaElement>('pen'); p.value = t; p.focus({ preventScroll: true }); p.setSelectionRange(t.length, t.length); p.dispatchEvent(new Event('input')); }
  private fitPen() { const p = $('pen'); p.style.height = $('line').offsetHeight + 'px'; }
  /** While you type, the tray sets the scene and waits. */
  private preview() { const b = build(plain(this.text)); if (!b || isQuestion(this.text)) return; const w = b.exp.world; if (w !== this.world) { this.wear(w); this.sand.look = this.sand.next = Stage.look(w); } const s = this.stage; s.clear(); this.sand.rub(0, this.sand.w); this.room(); try { this.scene = b.exp.scene(s); } catch { this.scene = null; } this.dirty = true; }
  write(m?: Mark) { if (this.rake) return; this.close(); this.editing = true; this.hold = false; const p = $<HTMLTextAreaElement>('pen'); this.stampText = null; p.value = this.text; p.hidden = false; $('adds').replaceChildren(); this.words(); this.fitPen(); p.focus({ preventScroll: true }); if (m) p.setSelectionRange(m.i0, m.i1); else p.select(); this.dirty = true; }
  private stop(run: boolean) { const p = $<HTMLTextAreaElement>('pen'), t = p.value.trim(); this.editing = false; p.hidden = true; p.blur(); if (run) { this.lineA = 0.6; this.show(t || this.last || TOUR[0], false); } }

  private buttons() {
    $('write').onclick = () => this.write(); $('again').onclick = () => { this.hold = false; if (this.quiz) this.begin(); else if (this.built) this.begin(); else this.show(this.last || TOUR[0]); }; $('next').onclick = () => this.go(1);
    $('ask').onclick = () => { this.hold = false; if (this.quiz) { this.show(this.last); return; } const m = this.built?.exp.measures[0]; if (m) this.show(`What changes the ${m.label.replace(/^the /, '')}?`, true, this.text); }; document.addEventListener('keydown', e => { if (e.key === 'Escape') { this.close(); return; } this.key(e); });
  }
  go(way: 1 | -1) { if (this.rake) return; this.hold = false; const i = TOUR.indexOf(this.quiz ? this.last : this.text), n = TOUR.length; this.next = ((i >= 0 ? i + way : this.next + way) % n + n) % n; this.show(TOUR[this.next]); }
  /** A laptop needs no buttons: start typing to write, space to run it again, arrows to move on, ? to ask. */
  private key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || this.editing || !this.visible || !$('picker').hidden) return; const on = e.target as HTMLElement; if (on.closest('input,textarea,.live')) return; const press = e.key === ' ' || e.key === 'Enter'; if (press && on.closest('button,a,summary')) return;
    if (e.key === ' ') { e.preventDefault(); if (this.scene?.wait) { this.scene.wait = false; this.hold = false; } else $('again').click(); } else if (e.key === 'ArrowRight') { e.preventDefault(); this.go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); this.go(-1); } else if (e.key === '?') { e.preventDefault(); $('ask').click(); } else if (e.key === 'Enter') { e.preventDefault(); this.write(); } else if (/^[\p{L}\d]$/u.test(e.key)) { this.write(); }
  }
  next = 0; tour = TOUR;

  start() {
    let was = performance.now(), sleep = 0; const tick = (now: number) => { requestAnimationFrame(tick); if (this.still || !this.visible || document.hidden) { was = now; return; } const raw = (now - was) / 1000; const resting = !this.rake && !this.finger && this.idle > 4 && (this.done || !!this.scene?.wait); if (resting && ++sleep % 3) return; was = now; try { this.frame(Math.min(raw, 0.034)); } catch { this.jam(); }
      // Slower machines get coarser sand, not a slower experiment. If it did not help, the screen itself is slow, so put it back.
      if (!resting && !this.rake && this.watch < 4) { this.slow += raw; if (++this.frames >= 45) { const mean = this.slow / this.frames; this.slow = this.frames = 0; const was = this.before; this.before = 0; if (was && mean > was * 0.85) { this.watch = 9; this.scale = this.finer; this.coarse(); } else if (mean > 0.0205 && this.scale > 0.7) { this.watch++; this.before = mean; this.finer = this.scale; this.scale = Math.max(0.7, this.scale * 0.72); this.coarse(); } } } }; requestAnimationFrame(tick);
  }
  private watch = 0; private before = 0; private finer = 1;
  private coarse() { this.size(); if (!this.rake && !this.editing) this.begin(); }
  /** Run ahead without waiting for the clock: used for pictures and tests. */
  skip(seconds: number, step = 1 / 60) { this.still = true; share.ms = Infinity; this.hold = false; if (this.scene) this.scene.wait = false; for (let t = 0; t < seconds; t += step) { this.frame(step, false); this.stage.c.clearRect(0, 0, this.sand.w, this.sand.h); this.scene?.draw(); } this.stampA = this.stampText ? 1 : 0; this.lineA = 1; this.dirty = true; this.frame(1 / 60, true); this.stage.shake = 0; }
}
void rgb; void esc;
