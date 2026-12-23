import { carve, finish, soup, type Part, type Soup } from "./mesh.ts";
import { above, any, ball, below, both, bump, cone, cut, drum, egg, fbm, noise, ridge, ring, slab, type P3, type Sdf } from "./sdf.ts";
type C3 = readonly [number, number, number];
const form = (...parts: Omit<Part, "weigh">[]): Soup => { const s = soup(); for (const p of parts) carve(s, { ...p, res: p.res * 1.4, weigh: () => [[0, 1]], rub: 0.2, soot: 0.3 }); finish(s); return s; };
const blend = (a: C3, b: C3, t: number): C3 => { const u = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
const RED: C3 = [0.34, 0.1, 0.085], DEEP: C3 = [0.19, 0.045, 0.042], FAT: C3 = [0.52, 0.45, 0.36], BONE: C3 = [0.5, 0.46, 0.38];
const FROST: C3 = [0.3, 0.335, 0.312], chill = (c: C3): C3 => blend(c, FROST, 0.58);
const beef = (): Soup => {
  const hide = any(10, cone([0, -12, 0], [3, -52, 0], 5, 9), egg([7, -92, 0], [25, 42, 18], [0, 0, 5]), egg([0, -150, 0], [16, 44, 13]), egg([2, -208, 0], [31, 52, 20]), egg([-8, -252, -1], [24, 25, 17]), cone([8, -254, 2], [22, -296, 5], 11, 5), cone([-15, -258, 0], [-26, -290, 0], 12, 8)), hollow = egg([9, -204, 17], [21, 47, 17]), belly = egg([13, -150, 13], [12, 34, 9]);
  const flesh: Sdf = bump(cut(3, hide, hollow, belly), (x, y, z) => { const h = Math.abs(hollow(x, y, z)); return -1.7 * Math.max(0, Math.sin(y * 0.62 + x * 0.1)) ** 2 * Math.max(0, 1 - h / 4) - 1.1 * Math.max(0, ridge(x * 0.05, y * 0.018, z * 0.05)) ** 3 + 0.8 * noise(x * 0.12, y * 0.05, z * 0.12); });
  return form({ sdf: any(1.5, flesh, ball([0, -8, 0], 6), ball([23, -298, 5], 6), ball([-27, -292, 0], 7)), lo: [-46, -312, -28], hi: [44, 4, 30], res: 2.3, mat: 31, paint: (x, y, z) => {
    if (y > -16 || (x > 14 && y < -290) || (x < -20 && y < -286)) return BONE; const inside = hollow(x, y, z) < 3.4 || belly(x, y, z) < 2.6, k = fbm(x * 0.05 + 3, y * 0.028, z * 0.05), m = blend(DEEP, RED, 0.55 + k * 1.1 + 0.25 * noise(x * 0.3, y * 0.05, z * 0.3));
    if (inside) return chill(blend(blend(DEEP, m, 0.5), BONE, Math.max(0, Math.sin(y * 0.62 + x * 0.1) - 0.45) * 1.5)); const cap = 0.5 - z * 0.035 + k * 2.4 + (y < -120 && y > -230 ? 0.25 : -0.1); return chill(blend(m, FAT, (cap - 0.45) * 2.6));
  } }, { sdf: any(0.6, cone([0, 28, 0], [0, 5, 0], 1.7, 1.7), cone([0, 5, 0], [3, -4, 0], 1.7, 1.6), cone([3, -4, 0], [9, -5, 0], 1.6, 1.5), cone([9, -5, 0], [12, 7, 0], 1.5, 0.6)), lo: [-4, -9, -4], hi: [15, 31, 4], res: 0.8, mat: 23, paint: () => [0.5, 0.48, 0.46] });
};
const ladle = (): Soup => {
  const wall = cut(2, both(2, cone([0, -20, 0], [0, 150, 0], 52, 88), both(1, above(0), below(118))), both(1, cone([0, -10, 0], [0, 160, 0], 45, 81), above(12)), slab([92, 116, 0], [22, 12, 13], 4)), lip = cut(1.5, any(4, slab([86, 106, 0], [20, 7, 19], 5, [0, 0, 14])), slab([90, 113, 0], [26, 7, 11], 4, [0, 0, 14]));
  const steel = any(1.5, wall, lip, both(1, ring([0, 118, 0], [0, 1, 0], 80, 5.5), (x) => x - 74), ring([0, 78, 0], [0, 1, 0], 74, 3.6), ring([0, 36, 0], [0, 1, 0], 65, 3.6), drum([0, 84, -112], [0, 84, 112], 8.5, 1.5), drum([0, 84, 74], [0, 84, 92], 19, 2), drum([0, 84, -92], [0, 84, -74], 19, 2), ...[-1, 1].flatMap((s) => [slab([0, 178, s * 101], [6, 104, 4], 1.5), slab([0, 84, s * 101], [15, 17, 5], 3)]), slab([0, 284, 0], [10, 9, 108], 3));
  return form({ sdf: bump(steel, (x, y, z) => -1.6 * Math.max(0, fbm(x * 0.045, y * 0.03, z * 0.045) * 2) * Math.max(0, Math.min(1, (y - 40) / 60))), lo: [-98, -8, -118], hi: [116, 298, 118], res: 3.4, mat: 23, paint: (x, y, z) => { const k = fbm(x * 0.03, y * 0.03, z * 0.03); return blend([0.24, 0.2, 0.185], [0.1, 0.07, 0.06], 0.4 + k * 1.4 + (y > 90 && y < 130 ? 0.35 : 0)); } });
};
const COAT: C3[] = [[0.17, 0.15, 0.14], [0.13, 0.14, 0.13], [0.2, 0.13, 0.1], [0.12, 0.115, 0.12], [0.19, 0.17, 0.13]], FACE: C3 = [0.36, 0.23, 0.17];
const limb = (a: P3, b: P3, c: P3, r = 6): Sdf => any(2, cone(a, b, r, r * 0.82), cone(b, c, r * 0.82, r * 0.62));
const fan = (i: number): Soup => {
  const cloth = any(5, egg([0, -44, 0], [22, 36, 13]), slab([0, -70, 0], [18, 26, 9], 8), egg([0, -15, 0], [25, 10, 11]), egg([0, -4, 1], [9, 9, 8])), head = any(2, egg([0, 11, 2], [7.6, 10.4, 8.6]), cone([0, -6, 0], [0, 6, 1], 5, 5)), jaw = any(1.5, head, egg([0, 6, 7.5], [4.4, 4.2, 3.4]), egg([0, 11.4, 10], [1.3, 2.2, 1.5])), eyes = any(0.1, ball([-3, 13, 10], 1.9), ball([3, 13, 10], 1.9)), mouth = egg([0, 5.4, 11], [2.4, 2.6, 2]);
  const fist = (p: P3): Sdf => any(1.5, egg(p, [4.6, 5.4, 4.4]), egg([p[0], p[1] + 2.4, p[2] + 2.6], [4.2, 2.6, 2.6])), L = (s: number, e: P3, h: P3): [Sdf, Sdf] => [limb([s * 19, -14, 1], e, h), fist([h[0], h[1] + 5, h[2] + 1])];
  const P: { wear: Sdf[]; skin: Sdf[]; gear: Sdf[] }[] = [
    { wear: [cut(1.5, egg([0, 12, -0.5], [10.4, 13, 11]), egg([0, 9.5, 9], [6.6, 9.4, 8])), limb([-20, -16, 2], [-27, -42, 12], [-9, -40, 20])], skin: [cut(0.6, jaw, eyes)], gear: [] },
    { wear: [L(1, [31, 8, 6], [23, 38, 8])[0], limb([-20, -16, 2], [-28, -44, 8], [-20, -60, 18])], skin: [cut(0.6, jaw, eyes, mouth), L(1, [31, 8, 6], [23, 38, 8])[1]], gear: [] },
    { wear: [any(1, cut(1, egg([0, 16, 1], [8.8, 8.4, 9.8]), below(14)), slab([0, 15, 12], [6.4, 0.9, 6], 0.7, [12, 0, 0])), limb([-20, -14, 2], [-25, -10, 16], [-8, 4, 15], 5.4), limb([20, -14, 2], [25, -10, 16], [8, 4, 15], 5.4)], skin: [cut(0.6, jaw, eyes, mouth), egg([-6.4, 7, 13], [2.6, 5, 3.4]), egg([6.4, 7, 13], [2.6, 5, 3.4])], gear: [] },
    { wear: [L(1, [30, 10, 4], [19, 44, 6])[0], L(-1, [-31, 6, 6], [-26, 40, 8])[0]], skin: [cut(0.6, jaw, eyes, mouth), L(1, [30, 10, 4], [19, 44, 6])[1], L(-1, [-31, 6, 6], [-26, 40, 8])[1]], gear: [] },
    { wear: [L(1, [30, 2, 6], [27, 30, 10])[0], limb([-20, -16, 2], [-27, -40, 10], [-14, -46, 20])], skin: [L(1, [30, 2, 6], [27, 30, 10])[1]], gear: [cut(0.5, grown(head, 1.3), eyes), ...[-4, -1.5, 1, 3.5, 6].map((z) => cone([0, 20, z], [0, 31 - Math.abs(z - 1) * 0.6, z - 1.5], 1.7, 0.5)), drum([18, 26, 11], [42, 58, 9], 1.7, 0.5)] },
  ];
  const q = P[i], tone = COAT[i], ink = (c: C3) => (x: number, y: number, z: number): C3 => blend(c, [c[0] * 0.35, c[1] * 0.35, c[2] * 0.35], 0.35 + fbm(x * 0.09, y * 0.09, z * 0.09) * 1.6), box = { lo: [-46, -98, -16] as P3, hi: [46, 64, 26] as P3, res: 3.1, mat: 27 };
  const parts = [{ ...box, sdf: bump(any(3, cloth, ...q.wear), (x, y, z) => -0.9 * ridge(x * 0.06, y * 0.11, z * 0.06 + i) ** 2), paint: ink(tone) }, ...(q.skin.length ? [{ ...box, sdf: any(0.5, ...q.skin), res: 2.1, lo: [-36, -14, -10] as P3, paint: ink(FACE) }] : []), ...(q.gear.length ? [{ ...box, sdf: any(0.4, ...q.gear), res: 2, lo: [-14, -10, -12] as P3, hi: [48, 64, 22] as P3, paint: ink([0.3, 0.28, 0.26]) }] : [])];
  return form(...parts);
};
const grown = (a: Sdf, t: number): Sdf => (x, y, z) => a(x, y, z) - t;
export const PROPS: readonly (readonly [string, () => Soup])[] = [["beef", beef], ["ladle", ladle], ...COAT.map((_, i) => [`fan${i}`, () => fan(i)] as const)];
