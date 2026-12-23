import { Geo } from "./gpu.ts";
import { body } from "./load.ts";
import type { V3 } from "./vec.ts";
export type Herd = { geo: Geo; data: Float32Array; n: number; far: boolean; b?: WebGLBuffer };
export type Spot = { p: V3; s?: number; turn?: number; flip?: boolean; ph?: number; swing?: number };
export type Shelf = Record<string, Geo>;
export const NAMES = ["beef", "ladle", "fan0", "fan1", "fan2", "fan3", "fan4"];
export const herd = (geo: Geo, at: Spot[], far = false): Herd => {
  const data = new Float32Array(at.length * 16);
  at.forEach((a, i) => { const s = a.s ?? 1, c = Math.cos(a.turn ?? 0) * s, n = Math.sin(a.turn ?? 0) * s, m = a.flip ? -1 : 1, ph = a.ph ?? i * 1.7 + 0.4; data.set([c * m, 0, -n * m, a.p[0], 0, s, 0, a.p[1], n, 0, c, a.p[2], ph, (ph * 17.3) % 900, 0, a.swing ?? 0], i * 16); });
  return { geo, data, n: at.length, far };
};
export const unpack = (b: ArrayBuffer): Geo => {
  const v = new DataView(b), n = v.getUint32(0, true), m = v.getUint32(4, true), g = new Geo(false, Math.max(n, Math.ceil(m / 3)));
  for (let i = 0; i < n; i++) { const o = 8 + i * 24, s = (k: number) => v.getInt16(o + k * 2, true) / 100, u = (k: number) => v.getInt8(o + 8 + k) / 127, c = (k: number) => v.getUint8(o + 12 + k) / 255; g.v([s(0), s(1), s(2)], [u(0), u(1), u(2)], [c(0), c(1), c(2)], c(3), v.getInt16(o + 6, true)); }
  for (let i = 0; i < m; i++) g.t(v.getUint32(8 + n * 24 + i * 4, true)); return g;
};
export const stock = async (base: string): Promise<Shelf> => Object.fromEntries(await Promise.all(NAMES.map(async (n) => [n, unpack(await body(`${base}${n}.bin`))] as const)));
