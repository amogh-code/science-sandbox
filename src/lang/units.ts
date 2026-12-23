/** Dimensions the sandbox can read. */
export type Dim = 'length' | 'mass' | 'time' | 'speed' | 'angle' | 'temp' | 'volt' | 'amp' | 'ohm' | 'freq' | 'energy' | 'force' | 'stiff' | 'charge' | 'tesla' | 'percent' | 'count' | 'accel' | 'times' | 'c' | 'spin' | 'density';
export interface Unit { dim: Dim; k: number; off?: number; show: string }

const u = (dim: Dim, k: number, show: string, off = 0): Unit => ({ dim, k, show, off });
const table: [string, Unit][] = [
  ['m,metre,metres,meter,meters', u('length', 1, 'm')], ['km,kilometre,kilometres,kilometer,kilometers,kms', u('length', 1e3, 'km')], ['cm,centimetre,centimetres,centimeter,centimeters', u('length', 0.01, 'cm')],
  ['mm,millimetre,millimetres,millimeter,millimeters', u('length', 1e-3, 'mm')], ['micron,microns,um,µm,μm,micrometre,micrometres,micrometer,micrometers', u('length', 1e-6, 'µm')], ['nm,nanometre,nanometres,nanometer,nanometers', u('length', 1e-9, 'nm')],
  ['ft,foot,feet', u('length', 0.3048, 'ft')], ['inch,inches,in', u('length', 0.0254, 'in')], ['mile,miles,mi', u('length', 1609.344, 'miles')], ['yard,yards,yd', u('length', 0.9144, 'yd')],
  ['au', u('length', 1.495978707e11, 'AU')], ['ly,lightyear,lightyears', u('length', 9.4607e15, 'ly')], ['storey,storeys,story,stories,floors', u('length', 3.3, 'storeys')],
  ['kg,kgs,kilo,kilos,kilogram,kilograms', u('mass', 1, 'kg')], ['g,gram,grams,gm,gms', u('mass', 1e-3, 'g')], ['mg,milligram,milligrams', u('mass', 1e-6, 'mg')], ['ton,tons,tonne,tonnes', u('mass', 1e3, 'tonnes')], ['lb,lbs,pound,pounds', u('mass', 0.45359237, 'lb')], ['oz,ounce,ounces', u('mass', 0.0283495, 'oz')],
  ['s,sec,secs,second,seconds', u('time', 1, 's')], ['ms,millisecond,milliseconds', u('time', 1e-3, 'ms')], ['min,mins,minute,minutes', u('time', 60, 'min')], ['h,hr,hrs,hour,hours', u('time', 3600, 'hours')], ['day,days', u('time', 86400, 'days')], ['week,weeks', u('time', 604800, 'weeks')], ['year,years,yr,yrs', u('time', 31557600, 'years')],
  ['m/s,mps', u('speed', 1, 'm/s')], ['km/h,kph,kmh,kmph', u('speed', 1 / 3.6, 'km/h')], ['km/s', u('speed', 1e3, 'km/s')], ['mph', u('speed', 0.44704, 'mph')], ['cm/s', u('speed', 0.01, 'cm/s')], ['c', u('c', 1, 'c')],
  ['°,deg,degree,degrees', u('angle', Math.PI / 180, '°')], ['rad,radian,radians', u('angle', 1, 'rad')],
  ['°c,celsius,centigrade', u('temp', 1, '°C', 273.15)], ['°f,fahrenheit', u('temp', 5 / 9, '°F', 255.372)], ['k,kelvin', u('temp', 1, 'K')],
  ['v,volt,volts', u('volt', 1, 'V')], ['kv,kilovolt,kilovolts', u('volt', 1e3, 'kV')], ['a,amp,amps,ampere,amperes', u('amp', 1, 'A')], ['ω,ohm,ohms', u('ohm', 1, 'ohm')],
  ['hz,hertz', u('freq', 1, 'Hz')], ['khz,kilohertz', u('freq', 1e3, 'kHz')], ['rpm', u('spin', Math.PI / 30, 'rpm')],
  ['j,joule,joules', u('energy', 1, 'J')], ['ev', u('energy', 1.602176634e-19, 'eV')], ['kev', u('energy', 1.602176634e-16, 'keV')], ['mev', u('energy', 1.602176634e-13, 'MeV')],
  ['n,newton,newtons', u('force', 1, 'N')], ['n/m', u('stiff', 1, 'N/m')], ['t,tesla,teslas', u('tesla', 1, 'T')], ['mt,millitesla', u('tesla', 1e-3, 'mT')],
  ['%,percent,per-cent', u('percent', 0.01, '%')], ['m/s2,m/s^2,m/s²', u('accel', 1, 'm/s²')], ['x,times', u('times', 1, 'times')], ['kg/m3,kg/m^3,kg/m³', u('density', 1, 'kg/m³')],
];
export const UNITS = new Map<string, Unit>();
for (const [names, unit] of table) for (const n of names.split(',')) UNITS.set(n, unit);
/** Single letters that mean something else unless they sit right behind a number. */
export const SHY = new Set(['m', 's', 'g', 'a', 'c', 'k', 'v', 'n', 't', 'h', 'j', 'x', 'in', 'min', 'times', 'second', 'story', 'stories', 'floors', 'foot', 'pound', 'yard']);

/** A number a person would write: 3 significant figures, no float dust. */
export function tidy(v: number, digits = 3) {
  if (!isFinite(v)) return '∞'; if (v === 0) return '0';
  const a = Math.abs(v); if (a >= 1e6 || a < 1e-3) { const e = Math.floor(Math.log10(a)), m = +(v / 10 ** e).toPrecision(2); return `${m}×10${[...String(e)].map(c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`; }
  const r = +v.toPrecision(digits); return a >= 1000 ? Math.round(r).toLocaleString('en-US') : String(r);
}

const nice: Partial<Record<Dim, [number, string, number][]>> = {
  length: [[9.4607e15, 'light years', 1], [1.495978707e11, 'AU', 0.1], [1e3, 'km', 1], [1, 'm', 1], [0.01, 'cm', 1], [1e-3, 'mm', 1], [1e-6, 'µm', 1], [1e-9, 'nm', 1], [1e-15, 'fm', 0]],
  time: [[31557600e9, 'billion years', 1], [31557600e6, 'million years', 1], [31557600, 'years', 2], [86400, 'days', 2], [3600, 'hours', 2], [60, 'min', 2], [1, 's', 0.1], [1e-3, 'ms', 1], [1e-6, 'µs', 1], [1e-9, 'ns', 0]],
  mass: [[1e3, 'tonnes', 1], [1, 'kg', 1], [1e-3, 'g', 1], [1e-6, 'mg', 0]],
  energy: [[4.184e15, 'megatons of TNT', 1], [1e9, 'GJ', 1], [1e6, 'MJ', 1], [1e3, 'kJ', 1], [1, 'J', 1], [1e-3, 'mJ', 0]],
  freq: [[1e6, 'MHz', 1], [1e3, 'kHz', 1], [1, 'Hz', 0]],
};
/** SI value to something readable: 5400 s becomes 1.5 hours. */
export function show(v: number, dim: Dim | '' | string): string {
  const n = nice[dim as Dim]; const a = Math.abs(v);
  if (dim === 'energy' && a > 0 && a < 1e-9) { const e = a / 1.602176634e-19; return e >= 1e6 ? `${tidy(e / 1e6)} MeV` : e >= 1e3 ? `${tidy(e / 1e3)} keV` : `${tidy(e)} eV`; }
  if (n) { const pick = a === 0 ? n.find(r => r[0] === 1)! : n.find(r => a >= r[0] * r[2] * 0.9995) ?? n[n.length - 1]; return `${tidy(v / pick[0])} ${pick[1]}`; }
  if (dim === 'speed') return a >= 1e4 ? `${tidy(v / 1e3)} km/s` : `${tidy(v)} m/s`;
  if (dim === 'angle') return `${tidy(v * 180 / Math.PI)}°`;
  if (dim === 'temp') return `${tidy(v - 273.15)} °C`;
  if (dim === 'percent') return `${tidy(v * 100)}%`;
  if (dim === 'accel') return `${tidy(v)} m/s²`; if (dim === 'stiff') return `${tidy(v)} N/m`; if (dim === 'force') return `${tidy(v)} N`;
  if (dim === 'c') return `${tidy(v)} c`; if (dim === 'tesla') return `${tidy(v)} T`; if (dim === 'volt') return `${tidy(v)} V`;
  if (dim === 'count') return Math.abs(v) >= 1e6 ? `${tidy(v / 1e6)} million` : Math.round(v).toLocaleString('en-US');
  if (dim === 'times') return `${tidy(v)}×`;
  return tidy(v);
}
