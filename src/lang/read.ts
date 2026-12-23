import { UNITS, SHY, type Dim, type Unit } from './units';
import { WORLDS, FLUIDS, PLACES, type World } from '../know/worlds';
import { THINGS, THING, MATERIALS, type Thing } from '../know/things';

export interface Tok { raw: string; t: string; stem: string; i0: number; i1: number; num?: number }
export interface Qty { v: number; raw: number; dim: Dim; unit: string; k: number; off: number; i0: number; i1: number; u1: number; at: number; end: number; words: boolean; used?: string }
export interface Hit<T> { it: T; id: string; i0: number; i1: number; at: number; end: number; said: string; used?: boolean }
export interface ThingHit extends Hit<Thing> { count: number; countAt?: Qty; mat?: Hit<string>; mass?: Qty; size?: Qty; radius?: boolean; unknown?: boolean }

const ONES: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, half: 0.5, dozen: 12 };
const BIG: Record<string, number> = { hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9, lakh: 1e5, crore: 1e7 };
const ODD: Record<string, string> = { fell: 'fall', fallen: 'fall', threw: 'throw', thrown: 'throw', hung: 'hang', swung: 'swing', shone: 'shine', feet: 'foot', wolves: 'wolf', foxes: 'fox', mice: 'mouse', people: 'person', dominoes: 'domino', leaves: 'leaf', dropped: 'drop', dropping: 'drop', swinging: 'swing', shining: 'shine', firing: 'fire', colliding: 'collide', bouncing: 'bounce', sliding: 'slide', floating: 'float', galaxies: 'galaxy', masses: 'mass', glass: 'glass', fired: 'fire', gases: 'gas', rays: 'ray', lens: 'lens', lenses: 'lens', epidemic: 'epidemic', disease: 'disease', atoms: 'atom', spinning: 'spin', running: 'run', cutting: 'cut', bodies: 'body' };

/** Words down to a rough root: rolling, rolls and rolled all become roll. */
export function stem(w: string): string {
  if (ODD[w]) return ODD[w];
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  for (const [end, min] of [['ing', 6], ['ed', 5]] as const) if (w.length >= min && w.endsWith(end)) { const r = w.slice(0, -end.length); if (/([bdgklmnprt])\1$/.test(r) && !/ll$|ss$/.test(r)) return r.slice(0, -1); return r; }
  if (w.length > 3 && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

function lex(text: string): Tok[] {
  const out: Tok[] = []; const re = /(\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s*(?:×|x|\*)\s*10\s*\^?\s*(-?\d+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)|e([+-]?\d+)(?![a-z]))?|[a-zµμωΩ°]+(?:['’-][a-z]+)*|%|\/|\^?[²2³3](?=\W|$)|[^\s\w]/gi;
  for (const m of text.matchAll(re)) {
    const raw = m[0], i0 = m.index!, t = raw.toLowerCase().replace('’', "'"); const tok: Tok = { raw, t, stem: stem(t), i0, i1: i0 + raw.length };
    if (m[1] !== undefined) { const sup = m[2]?.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).replace('⁻', '-'); tok.num = parseFloat(m[1].replace(/,/g, '')) * 10 ** Number(sup ?? m[3] ?? 0); }
    out.push(tok);
  }
  return out;
}

/** Number words: "two and a half", "a hundred", "twenty five". Returns value and how many tokens it took. */
function wordNumber(tk: Tok[], i: number): [number, number] | null {
  let j = i, total = 0, cur = 0, any = false;
  if ((tk[j].t === 'a' || tk[j].t === 'an') && tk[j + 1] && (BIG[tk[j + 1].t] || tk[j + 1].t === 'dozen')) { cur = 1; j++; if (tk[j].t === 'dozen') return [12, 2]; }
  while (j < tk.length) {
    const w = tk[j].t;
    if (w in ONES) { cur += ONES[w]; any = true; j++; } else if (w in BIG) { cur = (cur || 1) * BIG[w]; if (BIG[w] >= 1000) { total += cur; cur = 0; } any = true; j++; }
    else if (/-/.test(w) && w.split('-').every(p => p in ONES)) { cur += w.split('-').reduce((a, p) => a + ONES[p], 0); any = true; j++; }
    else if (w === 'and' && any && tk[j + 1]?.t === 'a' && tk[j + 2]?.t === 'half') { cur += 0.5; j += 3; } else break;
  }
  return any ? [total + cur, j - i] : null;
}

/** Try to read a unit starting at token i. */
function unitAt(tk: Tok[], i: number, afterDigit: boolean): [Unit, number] | null {
  const a = tk[i]; if (!a) return null; const at = (k: number) => tk[i + k]?.t ?? '';
  if (a.t === '°') { if (/^[cf]$/.test(at(1))) return [UNITS.get('°' + at(1))!, 2]; return [UNITS.get('°')!, 1]; }
  if (/^deg/.test(a.t) && /^(c|f|celsius|fahrenheit|centigrade)$/.test(at(1))) return [UNITS.get('°' + at(1)[0])!, 2];
  const per = at(1) === '/' ? 1 : at(1) === 'per' ? 1 : (at(1) === 'an' || at(1) === 'a') && /^(hour|second)$/.test(at(2)) ? 1 : 0;
  if (per) { const L = UNITS.get(a.t), T = UNITS.get(at(2)); if (L?.dim === 'length' && T?.dim === 'time') {
    if ((/^\^?[²2]$/.test(at(3)) || at(3) === 'squared' || at(3) === 'per')) return [{ dim: 'accel', k: L.k / T.k ** 2, show: 'm/s²' }, at(3) === 'per' ? 5 : 4];
    return [{ dim: 'speed', k: L.k / T.k, show: `${L.show}/${T.show === 'hours' ? 'h' : T.show}` }, 3]; }
    if (L?.dim === 'force' && T?.dim === 'length') return [{ dim: 'stiff', k: L.k / T.k, show: 'N/m' }, 3]; }
  if (a.t === 'light' && /^years?$/.test(at(1))) return [UNITS.get('ly')!, 2];
  const un = UNITS.get(a.t); if (un && (afterDigit || !SHY.has(a.t))) return [un, 1];
  return null;
}

const near = (a: string, b: string): number => { // edit distance with swaps, capped
  if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
};

const COMMON = new Set('the a an and or of to in on at from with by for it its is are was be into onto off over under up down out this that these those if then when while what which who how does do did can will would could should happens happen one other each both same as than more most less very just now let me my your we i you they them there here off through across along around between against per about after before not no without some any all every gets get goes go make makes made put place take come comes look see watch find using use many much long far fast high deep heavy light big small little huge tiny giant short tall wide thick thin low hard soft hot cold new old first second third next last again left right top bottom side middle end start straight still full empty real'.split(' '));
export const VOCAB = new Set<string>();
const addVocab = (s: string) => { for (const w of s.split(/[ ,-]+/)) VOCAB.add(w); };
[...THINGS, ...WORLDS].forEach(x => addVocab(x.names)); Object.values(FLUIDS).forEach(f => addVocab(f.names)); Object.values(MATERIALS).forEach(f => addVocab(f.names)); PLACES.forEach(p => addVocab(p[0])); for (const w of UNITS.keys()) addVocab(w);
export const learnWords = (ws: Iterable<string>) => { for (const w of ws) VOCAB.add(w); };

const phrases = <T>(list: [string, T][]) => list.flatMap(([names, it]) => names.split(',').map(n => ({ words: n.split(' '), it }))).sort((a, b) => b.words.length - a.words.length);
const thingP = phrases(THINGS.map(x => [x.names, x] as [string, Thing])), worldP = phrases(WORLDS.map(x => [x.names, x] as [string, World]));
const fluidP = phrases(Object.entries(FLUIDS).map(([id, f]) => [f.names, id] as [string, string])), placeP = phrases(PLACES.map(p => [p[0], p] as [string, [string, number]]));
const matP = phrases(Object.entries(MATERIALS).map(([id, m]) => [m.names, id] as [string, string]));

/** Everything the sentence says, before anyone decides which experiment it is. */
export class Reading {
  toks: Tok[]; qty: Qty[] = []; things: ThingHit[] = []; worlds: Hit<World>[] = []; fluids: Hit<string>[] = []; places: Hit<[string, number]>[] = []; mats: Hit<string>[] = [];
  stems = new Set<string>(); private taken: boolean[];
  constructor(public text: string) {
    const tk = this.toks = lex(text);
    for (const w of tk) if (w.num === undefined && w.t.length >= 5 && /^[a-z]+$/.test(w.t) && !VOCAB.has(w.t) && !VOCAB.has(w.stem) && !COMMON.has(w.t)) {
      const max = w.t.length >= 8 ? 2 : 1; let best = '', d = max + 0.5; for (const v of VOCAB) { if (v.length < 4) continue; const e = near(w.t, v); if (e < d) { d = e; best = v; } } if (best) { w.t = best; w.stem = stem(best); }
    }
    for (const w of tk) { this.stems.add(w.stem); this.stems.add(w.t); }
    this.taken = tk.map(() => false);
    for (let i = 0; i < tk.length; i++) {
      let v = tk[i].num, n = 1, words = false;
      if (v === undefined) { const w = wordNumber(tk, i); if (!w) continue; [v, n] = w; words = true; if (tk[i].t === 'one' && /^(end|side|of|at)$/.test(tk[i + 1]?.t ?? '')) continue; if (tk[i].t === 'half' && !/^(a|an)$/.test(tk[i + 1]?.t ?? '')) continue; }
      if (tk[i - 1]?.t === '-' && !words && !/\w/.test(text[tk[i - 1].i0 - 1] ?? ' ')) v = -v;
      let j = i + n; if (tk[j]?.t === '-') j++; if (words && tk[i].t === 'half' && /^(a|an)$/.test(tk[j]?.t ?? '')) j++;
      const un = unitAt(tk, j, !words || true), e = un ? j + un[1] : i + n, U = un?.[0];
      this.qty.push({ raw: v, v: U ? v * U.k + (U.off ?? 0) : v, dim: U?.dim ?? 'count', unit: U?.show ?? '', k: U?.k ?? 1, off: U?.off ?? 0, i0: tk[i].i0, i1: tk[i + n - 1].i1, u1: tk[e - 1].i1, at: i, end: e, words });
      for (let q = i; q < e; q++) this.taken[q] = true; i = e - 1;
    }
    const scan = <T>(list: { words: string[]; it: T }[], put: (h: Hit<T>) => void, claim = true) => { for (let i = 0; i < tk.length; i++) { if (this.taken[i]) continue; for (const p of list) { if (p.words.every((w, q) => !this.taken[i + q] && tk[i + q] && (tk[i + q].t === w || tk[i + q].stem === w))) { const e = i + p.words.length; put({ it: p.it, id: '', i0: tk[i].i0, i1: tk[e - 1].i1, at: i, end: e, said: text.slice(tk[i].i0, tk[e - 1].i1) }); if (claim) for (let q = i; q < e; q++) this.taken[q] = true; i = e - 1; break; } } } };
    // Materials only when they describe something: "steel ball", "made of steel".
    for (let i = 0; i < tk.length; i++) if (!this.taken[i]) for (const p of matP) if (tk[i].t === p.words[0]) {
      const nx = tk[i + 1]?.t ?? '', isNoun = !nx || /^(and|on|in|from|down|into|,|\.|falls?|floats?|sinks?|cube)$/.test(nx) || COMMON.has(nx); const ofIt = /^(of|with|on|in|from)$/.test(tk[i - 1]?.t ?? '');
      const thingNamed = thingP.some(q => q.words[0] === tk[i].t && q.words.every((w, z) => tk[i + z]?.t === w || tk[i + z]?.stem === w));
      if (thingNamed && isNoun && !/^(of|with|on)$/.test(tk[i - 1]?.t ?? '')) break; if (thingNamed && thingP.some(q => q.words.length > 1 && q.words.every((w, z) => tk[i + z]?.t === w))) break;
      if (!isNoun || ofIt || !thingNamed) { this.mats.push({ it: p.it, id: p.it, i0: tk[i].i0, i1: tk[i].i1, at: i, end: i + 1, said: tk[i].raw }); this.taken[i] = true; } break;
    }
    scan(fluidP, h => { h.id = h.it; this.fluids.push(h); }, false); scan(placeP, h => { h.id = h.it[0]; const p = tk[h.at - 1]?.t, q = tk[h.at - 2]?.t; if (/^(from|off|of|over)$/.test(p) || (/^(the|a|an|my)$/.test(p) && /^(from|off|of|over)$/.test(q))) this.places.push(h); }, false);
    for (const p of this.places) for (let q = p.at; q < p.end; q++) this.taken[q] = true;
    scan(worldP, h => { h.id = h.it.id; this.worlds.push(h); });
    scan(thingP, h => { if (/^(mass|weight)$/.test(tk[h.at].t) && (tk[h.at + 1]?.t === 'of' || tk[h.at + 1]?.num !== undefined || /^(of|with|the)$/.test(tk[h.at - 1]?.t ?? '') || tk[h.at - 2]?.t === 'with')) return; this.things.push({ ...h, id: h.it.id, count: 1 }); });
    this.dress();
  }

  /** Tie numbers and materials to the things they describe. */
  private dress() {
    const tk = this.toks;
    for (const th of this.things) {
      let i = th.at - 1;
      for (; i >= 0; i--) {
        const q = this.qty.find(q => q.end === i + 1); if (q) { if (q.dim === 'mass') { th.mass = q; q.used = 'mass'; } else if (q.dim === 'length' && tk[q.end]?.t !== 'high') { th.size = q; q.used = 'size'; } else if (q.dim === 'count') { th.count = Math.max(1, Math.round(q.raw)); th.countAt = q; q.used = 'count'; } else break; i = q.at; continue; }
        const m = this.mats.find(m => m.at === i); if (m) { th.mat = m; m.used = true; continue; }
        if (tk[i].num === undefined && /^(wide|big|small|little|heavy|light|large|tiny|huge|giant|solid|red|blue|green|yellow|black|white|round|hot|-|identical|thick|long)$/.test(tk[i].t)) continue; break;
      }
      const stop = this.things.find(o => o.at > th.at)?.at ?? tk.length;
      for (const q of this.qty) if (!q.used && q.at >= th.end && q.at < Math.min(stop, th.end + 6)) { const mid = tk.slice(th.end, q.at).map(x => x.t).join(' ');
        if (q.dim === 'mass' && /^(of|weighing|with a mass of|of mass|that weighs|\(|which weighs|with mass|,)?$/.test(mid)) { th.mass = q; q.used = 'mass'; }
        if (q.dim === 'length' && (/(diameter|radius|size)/.test(mid) || /^(wide|across|thick)$/.test(tk[q.end]?.t ?? '') || /^(in|of)$/.test(tk[q.end]?.t ?? '') && /diameter/.test(tk[q.end + 1]?.t ?? ''))) { th.size = q; th.radius = /radius/.test(mid); q.used = 'size'; } }
      if (!th.mat) { const m = this.mats.find(m => !m.used && m.at >= th.end && m.at <= th.end + 3 && /^(of|from)$/.test(tk[m.at - 1]?.t ?? '')); if (m) { th.mat = m; m.used = true; } }
    }
  }
  /** Does it say something nobody here has a word for? */
  odd() { return this.toks.some((t, i) => !this.taken[i] && /^[a-z]{3,}$/.test(t.t) && !VOCAB.has(t.t) && !VOCAB.has(t.stem) && !COMMON.has(t.t)); }
  has(...s: string[]) { return s.some(x => x.includes(' ') ? this.phrase(x) : this.stems.has(x)); }
  phrase(p: string) { return (' ' + this.toks.map(t => t.t).join(' ') + ' ').includes(' ' + p + ' '); }
  /** Nouns after a verb that nobody recognised, such as "drop a toaster". */
  strangers(verbs: string[]): ThingHit[] {
    const tk = this.toks, out: ThingHit[] = []; let on = false;
    for (let i = 0; i < tk.length; i++) {
      if (verbs.includes(tk[i].stem)) { on = true; continue; } if (!on) continue;
      if (/^(from|on|off|in|into|at|down|onto|over|through|to|with|without|\.|\?)$/.test(tk[i].t)) break;
      if (/^(a|an|the|my|one|and|two)$/.test(tk[i].t) && tk[i + 1] && !this.taken[i + 1] && /^[a-z][a-z-]+$/.test(tk[i + 1].t) && !COMMON.has(tk[i + 1].t)) {
        let j = i + 1; while (tk[j + 1] && !this.taken[j + 1] && /^[a-z][a-z-]+$/.test(tk[j + 1].t) && !COMMON.has(tk[j + 1].t)) j++;
        const said = this.text.slice(tk[i + 1].i0, tk[j].i1); out.push({ it: { ...THING.block, id: said, names: said, m: 1, w: 0.25, h: 0.25, cda: 1.05 * 0.0625, pic: 'crate' }, id: said, i0: tk[i + 1].i0, i1: tk[j].i1, at: i + 1, end: j + 1, said, count: 1, unknown: true }); i = j;
      }
    }
    return out;
  }
}
