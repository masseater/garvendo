import { add, at, lerp, Mesh, mixV, ribbon, smooth, STRIDE, stroke, type V } from "./geo.ts";
import { ON, X, type Pose } from "./pose.ts";
import type { Rgb } from "./palette.ts";
import type { Joints } from "./rig.ts";
export const LANE = { top: -9, slope: 0.4 };
const BULK = [{ arm: 9.5, leg: 11.5, trunk: [15, 14, 18, 9], head: 19 }, { arm: 18, leg: 19, trunk: [29, 35, 41, 22], head: 21 }, { arm: 7, leg: 9, trunk: [11, 10, 13, 8], head: 22 }, { arm: 8, leg: 8.5, trunk: [11, 10.5, 14.5, 8], head: 16 }];
export type Limb = "haN" | "haF" | "anN" | "anF" | "tip" | "butt" | "both";
export const limbOf = (ch: number, slot: string, j: Joints): Limb => {
  if (ch === 0) return slot === "5A" ? "butt" : "tip"; const foot: Limb = j.anF[0] > j.anN[0] ? "anF" : "anN";
  if (ch === 2) return ["5A", "jA", "T"].includes(slot) ? "haN" : foot;
  if (ch === 1) return slot === "2C" ? foot : slot === "5A" ? "haF" : ["5C", "6B", "6C", "T", "SP", "jB"].includes(slot) ? "both" : "haN";
  return ["6B", "T", "2C"].includes(slot) ? "both" : "haN";
};
export const pointOf = (l: Limb, j: Joints): V => (l === "tip" ? j.tip : l === "butt" ? j.butt : l === "both" ? mixV(j.haN, j.haF, 0.5) : l === "anN" || l === "anF" ? add(j[l], 12, 0) : j[l]);
type Put = (p: V) => V;
const coat = (m: Mesh, j: Joints, W: Put, c: Rgb, g: number, mat: number) => { const k = at(j.pelvis, 0, 6, j.lean * 0.4), P = (x: number, y: number) => W(at(k, x, y, j.lean * 0.35)); m.poly([P(-13 - g, 0), P(12 + g, 0), P(22 + g, -70 - g), P(4, -76 - g), P(-22, -72 - g), P(-40 - g, -64 - g)], c, mat); };
export const silhouette = (m: Mesh, ch: number, j: Joints, W: Put, c: Rgb, mat: number, g = 0) => {
  const b = BULK[ch], T = (p: V[], w: number[]) => ribbon(m, smooth(p.map(W), w.map((v) => v + g), 4), c, mat, null);
  T([j.hipF, j.knF, j.anF], [b.leg, b.leg * 0.85, b.leg * 0.65]); T([j.hipN, j.knN, j.anN], [b.leg, b.leg * 0.85, b.leg * 0.65]);
  for (const a of [j.anN, j.anF]) T([add(a, -6, -3), add(a, 18, -4)], [6, 4]);
  T([j.shF, j.elF, j.haF], [b.arm, b.arm * 0.9, b.arm * 0.7]);
  if (ch === 0) coat(m, j, W, c, g, mat);
  T([j.pelvis, j.mid, j.chest, mixV(j.chest, j.neck, 0.6)], b.trunk); T([j.neck, j.head], [b.arm * 0.7, b.arm * 0.7]);
  const H = (x: number, y: number) => W(at(j.head, x, y, j.hang)), r = b.head + g; m.poly(Array.from({ length: 14 }, (_, i) => H(Math.cos(i * 0.4488) * r, 2 + Math.sin(i * 0.4488) * r)), c, mat);
  if (ch === 0) m.poly([H(28 + g, 8), H(4, 34 + g), H(-14, 28 + g), H(-38 - g, -8), H(-14, 0)], c, mat);
  if (ch === 1) m.poly([H(28 + g, 11), H(14, 26 + g), H(-18, 22 + g), H(-20 - g, 6)], c, mat);
  if (ch === 2) for (const [x, y] of [[-30, 26], [-36, 4], [-28, -16], [6, 34], [22, 28]] as const) m.poly([H(-10, 14), H(x * 1.1 + Math.sign(x) * g, y), H(6, 0)], c, mat);
  if (ch === 3) { m.poly([H(-17 - g, 12), H(16 + g, 12), H(12 + g, 50 + g), H(-14 - g, 50 + g)], c, mat); m.poly([H(-30 - g, 14), H(28 + g, 14), H(18, 9 - g), H(-18, 9 - g)], c, mat); m.poly([W(j.pelvis), W(at(j.pelvis, -34, -66, j.lean * 0.4)), W(at(j.pelvis, 8, -10, j.lean * 0.4))], c, mat); }
  T([j.shN, j.elN, j.haN], [b.arm, b.arm * 0.9, b.arm * 0.75]);
  if (ch === 0) { T([j.butt, j.haN, j.tip], [3.4, 3.4, 3.4]); T([j.tip, at(j.tip, 20, 0, j.w)], [6, 1.5]); }
  if (ch === 1) for (const h of [j.haN, j.haF]) T([add(h, -6, 0), add(h, 6, 0)], [14, 14]);
  if (ch === 3) for (const h of [j.haN, j.haF]) m.poly([W(add(h, -14, 6)), W(add(h, 8, 5)), W(add(h, 4, -30 - g)), W(add(h, -16, -28 - g))], c, mat);
};
export const striking = (m: Mesh, l: Limb, ch: number, j: Joints, W: Put, c: Rgb, mat: number, g: number) => {
  const b = BULK[ch], T = (p: V[], w: number[]) => ribbon(m, smooth(p.map(W), w.map((v) => v + g), 4), c, mat, null);
  if (l === "tip") { T([j.shN, j.elN, j.haN], [b.arm, b.arm, b.arm * 0.8]); T([mixV(j.haN, j.butt, 0.4), j.haN, j.tip, at(j.tip, 20, 0, j.w)], [4, 4.6, 5.4, 2]); T([j.tip, at(j.tip, 7, -9, j.w), at(j.tip, -4, -16, j.w)], [4, 4, 2]); return; }
  if (l === "butt") { T([j.shN, j.elN, j.haN], [b.arm, b.arm, b.arm * 0.8]); T([j.haN, j.butt], [5, 7]); return; }
  const arm = (s: V, e: V, h: V) => { T([s, e, h], [b.arm, b.arm, b.arm * 0.85]); T([add(h, -4, 0), add(h, 6, 0)], [b.arm * 1.5, b.arm * 1.35]); }, leg = (s: V, e: V, h: V) => { T([s, e, h], [b.leg, b.leg, b.leg * 0.75]); T([add(h, -10, -2), add(h, 24, 2)], [13, 9]); };
  if (l === "haN" || l === "both") arm(j.shN, j.elN, j.haN); if (l === "haF" || l === "both") arm(j.shF, j.elF, j.haF); if (l === "anN") leg(j.hipN, j.knN, j.anN); if (l === "anF") leg(j.hipF, j.knF, j.anF);
};
export const lay = (m: Mesh, from: number, L: number, H: number, clamp: number, bend: (y: number) => number, foot = 0, tall = 200) => {
  const d = m.data, reach = Math.abs(((foot - L) * H) / (H - Math.min(clamp, tall)) + L - foot) / tall, s = Math.max(0, Math.min(1, (reach - 0.5) / 0.9)), side = foot >= L ? 1 : -1, slope = LANE.slope - 0.17 * s;
  for (let i = from; i < m.n; i++) { const o = i * STRIDE, y = Math.max(0, Math.min(clamp, d[o + 1])), dx = d[o] - foot; d[o] = L + (dx + foot - L) * (H / (H - y)) + bend(y); d[o + 1] = LANE.top - y * slope - s * 17 * (1 - side * Math.tanh(dx / 34)); }
};
export const crescent = (m: Mesh, pts: V[], tail: number, w: number, layers: [number, Rgb][], mat: number) => { const n = pts.length, k0 = Math.min(n - 3, Math.floor(tail * (n - 1))), p = pts.slice(k0); if (p.length < 3) return; for (const [g, c] of layers) stroke(m, p, p.map((_, i) => { const u = i / (p.length - 1); return Math.max(0.3, w * g * Math.sin(Math.PI * Math.min(1, u * 0.86)) * lerp(0.5, 1, u)); }), c, mat, 4); };
export const hidden = (p: Pose) => p[X.fhx] === ON;
