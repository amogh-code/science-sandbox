import { Reading, learnWords, stem } from '../lang/read';
import { Knobs } from '../lang/knobs';
import type { Experiment, Kind } from './kind';
import { MOTION } from './motion';
import { SPACEKINDS } from './space';
import { WAVEKINDS } from './waves';
import { TINYKINDS } from './tiny';
import { LIVINGKINDS } from './living';

export const KINDS: Kind[] = [...MOTION, ...SPACEKINDS, ...WAVEKINDS, ...TINYKINDS, ...LIVINGKINDS];
learnWords(KINDS.flatMap(k => Object.keys(k.cues).flatMap(c => c.split(' '))));
learnWords(['smaller', 'larger', 'heavier', 'lighter', 'twice', 'slowly', 'gently', 'horizontally', 'upwards', 'magnetic', 'vaccinated', 'double', 'frictionless', 'surface', 'planet', 'gravity', 'energy', 'pressure', 'temperature', 'velocity', 'distance', 'height', 'bigger', 'faster', 'slower', 'longer', 'shorter', 'happens', 'watching', 'particles', 'radius', 'diameter', 'depends', 'depend', 'changes', 'change', 'affect', 'farthest', 'furthest', 'highest', 'longest', 'fastest', 'matter', 'weighing', 'starts', 'opens', 'yellow', 'purple', 'orange', 'violet', 'galaxies', 'planets', 'solar', 'system', 'through', 'sheet']);

/** Chemistry, cooking and circuits. Better to say no than to float the salt. */
const NOT_HERE = ['dissolve', 'mix', 'boil', 'burn', 'bake', 'cook', 'fry', 'battery', 'circuit', 'bulb', 'acid', 'react', 'chemical', 'vinegar', 'candle', 'weather'];
learnWords(NOT_HERE);
const elsewhere = (r: Reading) => r.has(...NOT_HERE) && !r.has('drop', 'throw', 'swing', 'float', 'crash');
/** How well a sentence fits each experiment. Every cue word counts once. */
export function rank(r: Reading) {
  return KINDS.map(k => { let s = 0; const seen = new Set<string>(); for (const [c, w] of Object.entries(k.cues)) { const key = c.includes(' ') ? c : stem(c); if (seen.has(key)) continue; if (c.includes(' ') ? r.phrase(c) : r.stems.has(c) || r.stems.has(key)) { seen.add(key); s += w; } } return { k, s: s > 0 ? s + (k.bonus?.(r) ?? 0) : 0 }; }).sort((a, b) => b.s - a.s);
}
export interface Built { text: string; kind: Kind; r: Reading; knobs: Knobs; exp: Experiment; sure: number }
/** Sentence in, experiment out. */
export function build(text: string, over: Record<string, number> = {}, force?: Kind): Built | null {
  const r = new Reading(text), top = force ? [{ k: force, s: 9 }] : rank(r); let { k, s } = top[0]; if (!force && elsewhere(r)) s -= 5; if (s < 2.5) { if (r.things.length && !/\?/.test(text) && !r.odd() && !elsewhere(r)) { k = KINDS[0]; s = 1; } else return null; }
  const knobs = new Knobs(r, over); return { text, kind: k, r, knobs, exp: k.make(knobs), sure: s };
}
/** The same sentence with other numbers: what the study bench runs again and again. */
export const trial = (b: Built, over: Record<string, number>) => { const r = new Reading(b.text), k = new Knobs(r, over); return b.kind.make(k).run(); };
