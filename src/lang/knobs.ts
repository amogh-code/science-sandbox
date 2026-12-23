import { Reading, type Qty, type ThingHit } from './read';
import { show, type Dim } from './units';
import { WORLD, WORLDS, FLUIDS, type World } from '../know/worlds';
import { THING, THINGS, MATERIALS, type Thing } from '../know/things';

export type MarkKind = 'num' | 'thing' | 'world' | 'mat' | 'fluid' | 'place' | 'pick';
/** A live word: what the page lets you drag or swap. */
export interface Mark { i0: number; i1: number; kind: MarkKind; knob?: string; choices?: string[]; tint?: number; dim?: Dim; unit?: string }
export interface Knob { id: string; label: string; words: string[]; dim: Dim | ''; v: number; min: number; max: number; said: boolean; say?: string; q?: Qty; whole?: boolean; fixed?: boolean }
export interface Body { name: string; said: string; it: Thing; m: number; w: number; h: number; cda: number; color?: string; tint: number; count: number; mu: number; e: number; rho: number; unknown?: boolean }
interface NumOpt { min?: number; max?: number; say?: string; cue?: string[]; strict?: boolean; whole?: boolean; label?: string; fixed?: boolean; not?: string[] }

const SWAPS = ['hammer', 'feather', 'bowling ball', 'egg', 'elephant', 'piano', 'cat', 'sheet of paper', 'apple', 'car', 'balloon', 'coin', 'person', 'watermelon'];

/** Hands numbers, things and places from the sentence to an experiment, and remembers what was said and what was assumed. */
export class Knobs {
  list: Knob[] = []; marks: Mark[] = []; notes: string[] = [];
  constructor(public r: Reading, private over: Record<string, number> = {}) {}

  num(id: string, dim: Dim | Dim[], def: number, o: NumOpt = {}): number {
    const dims = Array.isArray(dim) ? dim : [dim], cues = [id, ...(o.cue ?? [])], tk = this.r.toks; let best: Qty | undefined, bs = 0;
    for (const q of this.r.qty) {
      if (q.used || !dims.includes(q.dim)) continue; const before = tk.slice(Math.max(0, q.at - 4), q.at).flatMap(t => [t.stem, t.t]), after = tk.slice(q.end, q.end + 3).flatMap(t => [t.stem, t.t]);
      if (o.not?.some(w => before.slice(-6).includes(w) || after.slice(0, 2).includes(w))) continue;
      const hit = cues.some(c => before.includes(c) || after.includes(c)); if (o.strict && !hit) continue; const s = 1 + (hit ? 3 : 0) - q.at * 0.001; if (s > bs) { bs = s; best = q; }
    }
    let v = def; if (best) { best.used = id; v = best.v; this.marks.push({ i0: best.i0, i1: best.i1, kind: 'num', knob: id, dim: best.dim, unit: best.unit }); }
    if (id in this.over) v = this.over[id];
    const k: Knob = { id, label: o.label ?? id, words: cues, dim: dims[0], v, min: o.min ?? Math.min(def / 10, v), max: Math.max(o.max ?? def * 10, v), said: !!best, say: o.say, q: best, whole: o.whole, fixed: o.fixed };
    if (o.whole) v = k.v = Math.round(v); if (o.min !== undefined && !best) v = Math.max(o.min, v); this.list.push(k); return v;
  }

  /** The things in play, dressed with mass, size, material and a colour of powder. */
  bodies(defs: string[], o: { max?: number; verbs?: string[]; swap?: string[]; skip?: (t: ThingHit) => boolean; massKnob?: boolean } = {}): Body[] {
    let hits: ThingHit[] = [...this.r.things.filter(t => !o.skip?.(t)), ...this.r.strangers(o.verbs ?? ['drop', 'throw', 'launch', 'fire', 'roll', 'slide', 'float', 'toss', 'push', 'kick'])].sort((a, b) => a.at - b.at);
    if (hits.length > (o.max ?? 4)) hits = hits.slice(0, o.max ?? 4);
    const out = hits.map((h, i) => this.dress(h, i, o)); for (const d of defs.slice(out.length ? 99 : 0)) out.push(this.dress(undefined, out.length, o, THING[d]));
    return out;
  }
  private dress(h: ThingHit | undefined, i: number, o: { swap?: string[]; massKnob?: boolean }, def?: Thing): Body {
    const it = h?.it ?? def!, id = `mass ${i + 1}`; let { m, w, h: hh, cda } = it, rho = it.rho ?? 1000, color = it.color, mu = 0.4, e = it.bounce ?? 0.45;
    if (h) this.marks.push({ i0: h.i0, i1: h.i1, kind: 'thing', choices: o.swap ?? SWAPS, tint: i });
    if (h?.countAt) { h.countAt.used = 'count'; }
    if (h?.mat) { const M = MATERIALS[h.mat.it]; const vol = m / rho; rho = M.rho; m = vol * rho; color = M.color; mu = M.mu; e = M.e; this.marks.push({ i0: h.mat.i0, i1: h.mat.i1, kind: 'mat', choices: ['steel', 'wooden', 'rubber', 'gold', 'ice', 'stone', 'foam', 'glass'], tint: i }); }
    if (h?.size) { const s = h.size.v * (h.radius ? 2 : 1), k = s / Math.max(w, it.round ? w : hh); m *= k ** 3; w *= k; hh *= k; cda *= k * k; this.marks.push({ i0: h.size.i0, i1: h.size.i1, kind: 'num', knob: `size ${i + 1}`, dim: 'length', unit: h.size.unit }); }
    if (h?.mass) { const k = Math.cbrt(h.mass.v / m); m = h.mass.v; if (!h.size && it.id !== 'person') { w *= k; hh *= k; cda *= k * k; } this.marks.push({ i0: h.mass.i0, i1: h.mass.i1, kind: 'num', knob: id, dim: 'mass', unit: h.mass.unit }); }
    if (id in this.over) { const k = Math.cbrt(this.over[id] / m); m = this.over[id]; w *= k; hh *= k; cda *= k * k; }
    const name = h?.said ?? it.id; if (o.massKnob !== false) this.list.push({ id, label: `mass of ${/^\w/.test(name) ? 'the ' + it.id : name}`, words: ['mass', 'weight', 'heavy', it.id], dim: 'mass', v: m, min: m / 20, max: m * 20, said: !!h?.mass, q: h?.mass, say: undefined });
    return { name: it.id, said: name, it, m, w, h: hh, cda, color, tint: i, count: h?.count ?? 1, mu, e, rho, unknown: h?.unknown };
  }

  world(def = 'Earth', choices = WORLDS.map(w => w.id)): World {
    const h = this.r.worlds[0]; if (h) { this.marks.push({ i0: h.i0, i1: h.i1, kind: 'world', choices }); return h.it; } return WORLD[def];
  }
  fluid(def?: string) { const h = this.r.fluids.at(-1); if (h) this.marks.push({ i0: h.i0, i1: h.i1, kind: 'fluid', choices: Object.keys(FLUIDS) }); const id = h?.it ?? def; return id ? { id, ...FLUIDS[id] } : undefined; }
  noAir() { const r = this.r; return r.phrase('no air') || r.phrase('without air') || r.phrase('vacuum') || r.phrase('without any air') || r.phrase('ignoring air') || r.phrase('ignore air') || r.phrase('air removed') || r.phrase('no drag') || r.phrase('neglect air'); }
  pick(words: Record<string, string>, def: string): string {
    for (const t of this.r.toks) if (words[t.t] ?? words[t.stem]) { this.marks.push({ i0: t.i0, i1: t.i1, kind: 'pick', choices: [...new Set(Object.keys(words).filter(w => words[w] !== undefined && w === (Object.keys(words).find(z => words[z] === words[w]))))] }); return words[t.t] ?? words[t.stem]; } return def;
  }
  note(s: string) { this.notes.push(s); }
  /** What it filled in for you. */
  assumed() { return this.list.filter(k => !k.said && !k.fixed && k.dim && !k.id.startsWith('mass')).map(k => ({ id: k.id, text: `${k.label} ${show(k.v, k.dim)}`, say: k.say?.replace('{}', show(k.v, k.dim)) })); }
}
export { THINGS };
