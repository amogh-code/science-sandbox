import { stem } from './read';
import { tidy, show } from './units';
import { law, type Law } from '../core/fit';
import { build, trial, type Built } from '../kinds/index';
import type { Measure } from '../kinds/kind';
import type { Knob } from './knobs';

export interface Trials { knob: Knob; xs: number[]; ys: number[]; law: Law; swing: number }
export interface Study { of: Built; measure: Measure; runs: Trials[]; best?: 'max' | 'min'; say: [string, string?] }
const ASK = /\?|^\s*(how|what|which|does|do|is|why|when|where|find|will)\b/i;
export const isQuestion = (t: string) => ASK.test(t) && !/^\s*(what if|what happens (if|when))\b/i.test(t);
/** "What if we dropped" and friends are orders dressed as questions. */
export const plain = (t: string) => t.replace(/^\s*(what if|what happens (if|when)|can you|could you|please|let's|lets|i want to|show me( what happens (if|when))?|simulate|run|try|imagine|suppose)\s+(i|we|you|someone)?\s*/i, m => /show me|simulate|run|try|imagine|suppose|what|let|can|could|please|want/i.test(m) ? '' : m);

function* sweep(b: Built, k: Knob, m: Measure, n = 25): Generator<void, Trials> {
  // Look around the setting that was asked for: a fifth of it to four times it, or the whole range where that means something.
  let lo = k.min, hi = k.max; if (k.dim === 'angle') lo = Math.max(lo, 0.02); else if (k.dim !== 'percent' && !(k.whole && k.max <= 60)) { lo = Math.max(lo, k.v / 5); hi = Math.min(hi, Math.max(k.v * 4, lo * 1.5)); } if (!(hi > lo)) hi = lo * 10 + 1; const xs: number[] = [], ys: number[] = [];
  if (k.whole && hi - lo < n) for (let i = Math.ceil(lo); i <= hi; i++) xs.push(i); else for (let i = 0; i < n; i++) { const q = i / (n - 1); const v = lo + (hi - lo) * q; xs.push(k.whole ? Math.round(v) : v); }
  for (const x of xs) { let y = NaN; try { y = trial(b, { [k.id]: x })[m.id] ?? NaN; } catch { /* a setting the experiment cannot take */ } ys.push(y); yield; }
  const ok = ys.filter(isFinite), hiY = Math.max(...ok), loY = Math.min(...ok); return { knob: k, xs, ys, law: law(xs, ys), swing: ok.length ? (hiY - loY) / Math.max(1e-30, (Math.abs(hiY) + Math.abs(loY)) / 2) : 0 };
}
const NEAR: Record<string, string[]> = { height: ['high', 'higher', 'tall', 'height'], mass: ['mass', 'weight', 'heavy', 'heavier', 'weigh'], angle: ['angle', 'steep', 'tilt', 'steepness'], speed: ['speed', 'fast', 'faster', 'velocity'], length: ['length', 'long', 'longer'], size: ['size', 'big', 'wide', 'width', 'bigger'], field: ['field', 'strong', 'magnet', 'strength'], stiffness: ['stiff', 'stiffness'], vaccinated: ['vaccinate', 'vaccine', 'protect', 'immune'], spread: ['spread', 'infectious', 'r0'], temperature: ['temperature', 'hot'], gap: ['gap', 'apart', 'spacing', 'close'], pull: ['pull', 'amplitude', 'stretch'], energy: ['energy'], wavelength: ['colour', 'color', 'wavelength'], pitch: ['pitch', 'frequency', 'note'] };
const words = (k: Knob) => [...(NEAR[k.id.replace(/ \d+$/, '')] ?? []), ...k.words, k.id].map(stem);

/** Settings that can really be turned. */
export const loose = (b: Built) => b.knobs.list.filter(k => !k.fixed && k.max > k.min && !(k.id.startsWith('mass ') && k.id !== 'mass 1'));
/** Answer a question by running the experiment many times over. */
export function study(q: string, last?: string): Study | null { const g = asking(q, last); for (;;) { const n = g.next(); if (n.done) return n.value; } }
/** The same, one run at a time, so a slow phone can keep drawing in between. */
export function* asking(q: string, last?: string): Generator<void, Study | null> {
  const all: string[] = q.toLowerCase().match(/[a-z0-9]+/g) ?? [], said = (m: Measure) => m.label.toLowerCase().match(/[a-z0-9]+/g)!.every(w => all.includes(w)); const prev = last ? build(last) : null;
  let own = build(q.replace(/\?/g, '')); if (prev && (!own || prev.exp.measures.some(said) || own.sure < 4 || own.kind === prev.kind && !own.r.things.length && !own.r.qty.length && !own.r.worlds.length)) own = prev; if (!own || !own.exp.measures.length) return null; const b: Built = own, toks = all.map(stem);
  const best: Study['best'] = /farthest|furthest|longest|highest|most|fastest|biggest|maximum|best/.test(q) ? 'max' : /least|slowest|shortest|lowest|minimum|quickest/.test(q) ? 'min' : undefined;
  const knobs = loose(b), split = toks.findIndex(t => ['depend', 'change', 'affect', 'matter', 'with', 'on'].includes(t));
  // "How does X change Y" asks for what comes after the verb; "how does Y depend on X" for what comes before.
  const flip = split >= 0 && ['change', 'affect'].includes(toks[split]), fits = (i: number) => split < 0 || (flip ? i > split : i < split || !knobs.some(k => words(k).includes(toks[i])));
  let measure = b.exp.measures[0], ms = -1; for (const m of b.exp.measures) { const ws = m.words.map(stem), i = toks.findIndex((t, i) => ws.includes(t) && fits(i)); if (i >= 0 && (ms < 0 || i < ms)) { ms = i; measure = m; } } measure = b.exp.measures.find(said) ?? measure;
  const asked = knobs.map(k => ({ k, i: toks.findIndex((t, i) => i !== ms && words(k).includes(t)) })).filter(z => z.i >= 0 && !(toks[z.i - 1] === 'how' && toks[z.i] === 'long')).sort((a, b) => a.i - b.i); const open = /what (changes|affects|matters|does .* depend on|decides|sets)|depend on\s*\??$|what can change/i.test(q.trim());
  const list = open || !asked.length ? knobs.slice(0, 6) : [asked.find(z => split < 0 || z.i > split || z.i < ms || best)?.k ?? asked[0].k]; const runs: Trials[] = []; for (const k of list) { const r = yield* sweep(b, k, measure, b.exp.heavy ? 13 : 25); if (r.ys.some(isFinite)) runs.push(r); } runs.sort((a, b) => b.swing - a.swing); if (!runs.length) return null;
  return { of: b, measure, runs: runs.slice(0, 4), best, say: say(runs, measure, best) };
}
const MORE: Record<string, string> = { height: 'higher', mass: 'heavier', angle: 'steeper', length: 'longer', speed: 'faster', size: 'wider', field: 'stronger', stiffness: 'stiffer', distance: 'farther', gap: 'wider apart', 'ball mass': 'heavier', width: 'wider', energy: 'more energy', times: 'heavier', suns: 'heavier', curve: 'flatter', temperature: 'hotter', pitch: 'higher pitch', vaccinated: 'more vaccinated', spread: 'more catching', storeys: 'taller', time: 'later', corner: 'sharper corner', chute: 'higher', pull: 'harder pull', voltage: 'more volts', wavelength: 'redder' };
const LESS: [RegExp, string, string][] = [[/time|year/, 'longer', 'shorter'], [/speed/, 'faster', 'slower'], [/distance|closest|far|highest|height/, 'farther', 'nearer'], [/width|size|gap|curl|crater|stripe|spread of/, 'wider', 'narrower'], [/temperature/, 'hotter', 'colder'], [/pitch/, 'higher', 'lower']];
const more = (k: Knob) => MORE[k.id.replace(/ \d+$/, '')] ?? `more ${k.label}`, turn = (m: Measure, up: boolean) => { const w = LESS.find(l => l[0].test(m.label)); return w ? w[up ? 1 : 2] : `${up ? 'more' : 'less'} ${m.label}`; };
const share = (g: number) => ({ '0.5': 'half', '0.25': 'a quarter of', '0.13': 'an eighth of' })[tidy(g, 2)] ?? tidy(g, 2) + '×';
/** 4 times longer, 2 times the swing time. */
export function rule(r: Trials, m: Measure): string {
  const L = r.law, x = more(r.knob); if (L.kind === 'none') return `${x}: no difference`;
  if (L.kind === 'power') { const f = Math.abs(L.p) < 1 && Number.isInteger(+(1 / L.p).toFixed(6)) ? 2 ** Math.abs(1 / L.p) : 2; return `${f}× ${x}, ${share(f ** L.p)} the ${m.label}`; }
  if (L.kind === 'peak') return `best at ${show(L.x, r.knob.dim)}`; if (L.kind === 'dip') return `lowest at ${show(L.x, r.knob.dim)}`; const up = L.kind === 'line' ? L.b > 0 : L.kind === 'up'; return `${x}, ${turn(m, up)}`;
}
const cap = (s: string) => s.replace(/^./, c => c.toUpperCase());
function say(runs: Trials[], m: Measure, best?: 'max' | 'min'): [string, string?] {
  const a = runs[0], n = runs.reduce((q, r) => q + r.xs.length, 0); if (runs.length === 1) { const L = a.law; if (L.kind === 'none') return [`${cap(more(a.knob))}: no difference.`, `the ${m.label} never changed in ${n} tries`]; if (L.kind === 'power') { const t = rule(a, m).split(', '); return [cap(t[0]) + ',', t.slice(1).join(', ')]; } if (L.kind === 'peak') return [show(L.x, a.knob.dim), `gives the most ${m.label}`]; if (best && L.kind !== 'dip') return ['There is no best.', rule(a, m)]; return [cap(rule(a, m)) + '.', `${n} runs`]; }
  const dead = runs.filter(r => r.law.kind === 'none'), live = runs.filter(r => r.law.kind !== 'none'); return [live.length ? `${cap(live[0].knob.label)} ${/[^s]s$/.test(live[0].knob.label) ? 'matter' : 'matters'} most.` : 'Nothing changes it.', dead.length ? `${dead.map(d => more(d.knob)).join(' or ')} makes no difference at all` : `${n} runs`];
}
/** "now on Mars", "make it 10 kg": change the last sentence instead of starting again. */
export function amend(last: string, t: string): string | null {
  const b = build(last), n = build('drop a ball ' + t); if (!b || !n) return null; let s = last; const w = n.r.worlds[0], old = b.r.worlds[0]; const cut = (i0: number, i1: number, by: string) => { s = s.slice(0, i0) + by + s.slice(i1); };
  if (w) { if (old) { let i0 = old.i0; const the = /the\s+$/i.exec(s.slice(0, i0)); if (the) i0 -= the[0].length; cut(i0, old.i1, (w.it.ofThe ? 'the ' : '') + w.it.id); } else s = s.replace(/\.?\s*$/, ` on ${w.it.ofThe ? 'the ' : ''}${w.it.id}.`); return s; }
  const q = n.r.qty[0]; if (q) { const o = b.r.qty.find(z => z.dim === q.dim); const txt = n.text.slice(q.i0, q.u1); if (o) cut(o.i0, o.u1, txt); else return null; return s; }
  if (/no air|without air|vacuum/i.test(t)) return last.replace(/\.?\s*$/, ' without air.'); return null;
}
