/** Size of the hole a falling thing leaves. Pi-group scaling for rock and sand (Collins, Melosh and Marcus 2005; Holsapple 1993). */
export function crater(o: { d: number; rho: number; v: number; g: number; ground: number; angle?: number }) {
  const s = Math.sin(o.angle ?? Math.PI / 2), m = Math.PI / 6 * o.rho * o.d ** 3, E = 0.5 * m * o.v ** 2;
  const transient = 1.161 * (o.rho / o.ground) ** (1 / 3) * o.d ** 0.78 * o.v ** 0.44 * o.g ** -0.22 * s ** (1 / 3); const change = 3200 * 9.81 / o.g;
  let final = 1.25 * transient; if (final > change) final = 1.17 * transient ** 1.13 / change ** 0.13; return { transient, final, m, E, complex: final > change };
}
