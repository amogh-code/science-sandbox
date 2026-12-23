import { describe, expect, test } from 'vitest';
import { SAID, NOT } from './sentences';
import { KINDS, build } from '../src/kinds/index';
import { amend, loose, plain, study } from '../src/lang/ask';
import { TOUR } from '../src/ui/tour';

describe('reading plain English', () => {
  test('the right experiment for every handwritten sentence', () => { const wrong = SAID.filter(([s, k]) => build(plain(s))?.kind.id !== k).map(([s, k]) => `${s} -> ${build(plain(s))?.kind.id}, not ${k}`); expect(wrong).toEqual([]); });
  test('the right numbers', () => { const wrong: string[] = []; for (const [s, , q] of SAID) for (const [id, v] of Object.entries(q ?? {})) { const z = build(plain(s))?.knobs.list.find(n => n.id === id)?.v; if (z === undefined || Math.abs(z - v) > Math.abs(v) * 0.01 + 1e-9) wrong.push(`${s}: ${id} = ${z}, not ${v}`); } expect(wrong).toEqual([]); });
  test('it says so when it cannot', () => { expect(NOT.filter(n => build(plain(n)))).toEqual([]); });
  test('every example on the page builds its own experiment, and every one runs', () => { for (const k of KINDS) for (const e of k.examples) { const b = build(e); expect(b?.kind.id, e).toBe(k.id); const m = b!.exp.run(); for (const q of b!.exp.measures) expect(m, e).toHaveProperty(q.id); } for (const t of TOUR) expect(build(t), t).not.toBeNull(); });
  test('the same sentence is the same run', () => { for (const t of ['Topple 24 dominoes.', 'Throw 600 needles on the floor and find pi.', 'Smash a tower of blocks with a wrecking ball.']) expect(build(t)!.exp.run()).toEqual(build(t)!.exp.run()); });
});
describe('answering questions by running trials', () => {
  test('finds the rules from textbooks without being told', () => {
    const p = (q: string, last: string) => { const s = study(q, last)!; return s.runs[0].law; };
    expect(p('How does the length change the swing time?', 'Swing a 1 m pendulum.')).toMatchObject({ kind: 'power', p: 0.5 }); expect(p('How does the height change the fall time?', 'Drop a ball from 10 m on the Moon.')).toMatchObject({ kind: 'power', p: 0.5 });
    expect(p('Does the mass matter?', 'Drop a hammer on the Moon.')).toEqual({ kind: 'none' }); const a = p('What angle goes farthest?', 'Throw a ball at 20 m/s on the Moon.'); expect(a.kind).toBe('peak'); if (a.kind === 'peak') expect(Math.abs(a.x * 180 / Math.PI - 45)).toBeLessThan(0.5);
    expect(p('How does the gap change the stripe gap?', 'Shine red light through two slits.')).toMatchObject({ kind: 'power', p: -1 }); expect(p('How does the field change the curl?', 'Fire an electron through a 1 mT magnetic field.')).toMatchObject({ kind: 'power', p: -1 });
  });
  test('the ? stone always answers about the experiment in the tray', () => {
    const wrong: string[] = []; for (const t of TOUR) { const b = build(t)!, m = b.exp.measures[0]; if (!m || b.exp.heavy || !loose(b).length) continue; const s = study(`What changes the ${m.label.replace(/^the /, '')}?`, t); if (s?.of.kind !== b.kind || s.measure.id !== m.id) wrong.push(`${t} -> ${s?.of.kind.id}, ${s?.measure.label}`); } expect(wrong).toEqual([]);
  }, 60000);
  test('changes the last sentence when asked to', () => { expect(amend('Drop a ball on the Moon.', 'now on Mars')).toBe('Drop a ball on Mars.'); expect(amend('Throw a ball at 20 m/s.', 'make it 40 m/s')).toBe('Throw a ball at 40 m/s.'); });
});
