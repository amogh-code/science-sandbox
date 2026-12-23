/** Places an experiment can happen. Gravity in m/s², air density in kg/m³, radius in m, mass in kg. */
export interface World { id: string; names: string; g: number; air: number; R: number; M: number; sand: string; dark: string; ink: string; spark: number; ofThe?: boolean; H?: number }
const w = (id: string, names: string, g: number, air: number, R: number, M: number, sand: string, dark: string, ink: string, spark = 0.4, ofThe = false, H = 8500): World => ({ id, names, g, air, R, M, sand, dark, ink, spark, ofThe, H });
// Values: NASA planetary fact sheets. Sand colours are what a tray of that ground would look like.
export const WORLDS: World[] = [
  w('Earth', 'earth,home', 9.81, 1.225, 6.371e6, 5.972e24, '#e9c78d', '#7d5327', '#42250c', 0.55),
  w('Moon', 'moon,lunar', 1.62, 0, 1.7374e6, 7.342e22, '#bdbcb7', '#55555a', '#25252b', 0.25, true),
  w('Mars', 'mars,martian', 3.71, 0.02, 3.3895e6, 6.417e23, '#b96a4a', '#4d2014', '#2a0d06', 0.25, false, 11100),
  w('Jupiter', 'jupiter', 24.79, 0.16, 6.9911e7, 1.898e27, '#dcc3a4', '#8a5a3c', '#46240f', 0.3, false, 27000),
  w('Saturn', 'saturn', 10.44, 0.19, 5.8232e7, 5.683e26, '#ead8a6', '#94783e', '#46340c', 0.3, false, 59500),
  w('Venus', 'venus', 8.87, 65, 6.0518e6, 4.867e24, '#e3c25a', '#8a5d12', '#442a00', 0.2, false, 15900),
  w('Mercury', 'mercury', 3.7, 0, 2.4397e6, 3.301e23, '#a59a8f', '#4a423d', '#1f1a17', 0.35),
  w('Uranus', 'uranus', 8.69, 0.42, 2.5362e7, 8.681e25, '#a9d3d3', '#4a7c80', '#0e3337', 0.5, false, 27700),
  w('Neptune', 'neptune', 11.15, 0.45, 2.4622e7, 1.024e26, '#7d9fd6', '#30508c', '#0b1c40', 0.5, false, 19700),
  w('Pluto', 'pluto', 0.62, 0, 1.1883e6, 1.303e22, '#dccfc2', '#83685a', '#3a261d', 0.6),
  w('Titan', 'titan', 1.352, 5.43, 2.5747e6, 1.345e23, '#c2914a', '#5f3d12', '#2c1900', 0.2, false, 21000),
  w('Sun', 'sun', 274, 0, 6.957e8, 1.989e30, '#f0c04a', '#a8660f', '#4a2500', 0.9, true),
  w('space', 'space,void,vacuum of space,deep space', 0, 0, 0, 0, '#34363f', '#0e0f14', '#f1e8d2', 1.4),
];
export const WORLD = Object.fromEntries(WORLDS.map(x => [x.id, x])) as Record<string, World>;

/** Fluids things can fall through or float on: density, viscosity (Pa s). */
export const FLUIDS: Record<string, { names: string; rho: number; mu: number; tint: string }> = {
  water: { names: 'water,lake,pool,river,pond,bath,tub,bucket', rho: 998, mu: 1.0e-3, tint: '#2f7f95' },
  'salt water': { names: 'salt water,saltwater,sea,ocean,seawater,brine,sea water,salty water', rho: 1025, mu: 1.07e-3, tint: '#1f6f86' },
  'the Dead Sea': { names: 'dead sea,the dead sea', rho: 1240, mu: 2.5e-3, tint: '#2a8a86' },
  honey: { names: 'honey,syrup', rho: 1420, mu: 10, tint: '#b06a06' },
  oil: { names: 'oil,cooking oil', rho: 915, mu: 0.08, tint: '#a08a1a' },
  mercury: { names: 'liquid mercury,quicksilver', rho: 13534, mu: 1.53e-3, tint: '#7c838c' },
  milk: { names: 'milk', rho: 1030, mu: 2e-3, tint: '#cfc7b4' },
};

/** Heights people say by name, in metres. */
export const PLACES: [string, number][] = [
  ['burj khalifa', 828], ['eiffel tower', 330], ['qutub minar', 72.5], ['statue of liberty', 93], ['empire state building', 443], ['leaning tower of pisa', 56], ['tower of pisa', 56], ['tower', 56], ['big ben', 96], ['taj mahal', 73],
  ['mount everest', 8849], ['everest', 8849], ['plane', 10000], ['aeroplane', 10000], ['airplane', 10000], ['helicopter', 300], ['skyscraper', 300], ['building', 30], ['roof', 8], ['rooftop', 8], ['cliff', 50], ['bridge', 40], ['table', 0.75], ['desk', 0.75], ['shelf', 1.8], ['tree', 6], ['balcony', 10], ['window', 6], ['ladder', 3], ['hot air balloon', 600], ['edge of space', 39000], ['stratosphere', 39000], ['space station', 408000],
];
