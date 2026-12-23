import type { Knobs } from '../lang/knobs';
import type { Reading } from '../lang/read';
import type { Dim } from '../lang/units';
import type { Stage } from '../tray/stage';
import type { World } from '../know/worlds';

export interface Measure { id: string; label: string; dim: Dim | ''; words: string[] }
export interface Hand { x: number; y: number; px: number; py: number; phase: 'down' | 'move' | 'up'; vx: number; vy: number }
export interface Scene { wait?: boolean; step(dt: number): void; draw(): void; done?: boolean; touch?(h: Hand): boolean }
export interface Experiment {
  world: World;
  /** What can be measured. The first is the headline. */
  measures: Measure[];
  /** Run it without drawing and return the measurements. */
  run(): Record<string, number>;
  scene(s: Stage): Scene;
  stamp?(m: Record<string, number>): [string, string?];
  /** Share of every groove that slumps back each second. */
  settle?: number;
  /** The sentence with its best plot twist. */
  twist?: string;
  /** How much faster than life it plays. */
  speed?: number;
}
export interface Kind { id: string; field: string; cues: Record<string, number>; bonus?(r: Reading): number; make(k: Knobs): Experiment; examples: string[] }

/** Seconds of show for seconds of life: short things in slow motion, long ones hurried. */
export const pace = (life: number, lo = 1.3, hi = 6) => life / Math.min(hi, Math.max(lo, life));
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
