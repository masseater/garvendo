import { add, at, lerp, Mesh, mixV, ribbon, smooth, STRIDE, stroke, type V } from "./geo.ts";
import { ON, X, type Pose } from "./pose.ts";
import type { Rgb } from "./palette.ts";
import type { Joints } from "./rig.ts";
export const LANE = { top: -9, slope: 0.4 };
const BULK = [{ arm: 9.5, leg: 11.5, trunk: [15, 14, 18, 9], head: 19 }, { arm: 18, leg: 19, trunk: [29, 35, 41, 22], head: 21 }, { arm: 7, leg: 9, trunk: [11, 10, 13, 8], head: 22 }, { arm: 8, leg: 8.5, trunk: [11, 10.5, 14.5, 8], head: 16 }];
export type Limb = "haN" | "haF" | "anN" | "anF" | "tip" | "butt" | "both";
export const limbOf = (ch: number, slot: string, j: Joints): Limb => {
  if (ch === 0) return slot === "5A" ? "butt" : "tip"; const foot: Limb = j.anF[0] > j.anN[0] ? "anF" : "anN";
  if (ch === 2) return ["5A", "jA", "T"].includes(slot) || (slot === "SP" && Math.max(j.haN[0], j.haF[0]) > j[foot][0]) ? "haN" : foot;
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
  if (l === "tip") { T([j.shN, j.elN, j.haN], [b.arm, b.arm, b.arm * 0.8]); T([mixV(j.haN, j.butt, 0.4), j.haN, j.tip], [4, 4.6, 5]); return; }
  if (l === "butt") { T([j.shN, j.elN, j.haN], [b.arm, b.arm, b.arm * 0.8]); T([j.haN, j.butt], [5, 7]); return; }
  const arm = (s: V, e: V, h: V) => { T([s, e, h], [b.arm, b.arm, b.arm * 0.85]); }, leg = (s: V, e: V, h: V) => { T([s, e, h], [b.leg, b.leg, b.leg * 0.75]); };
  if (l === "haN" || l === "both") arm(j.shN, j.elN, j.haN); if (l === "haF" || l === "both") arm(j.shF, j.elF, j.haF); if (l === "anN") leg(j.hipN, j.knN, j.anN); if (l === "anF") leg(j.hipF, j.knF, j.anF);
};
export type Cast = { L: number; H: number; clamp: number; foot: number; tall: number; bend: (y: number) => number };
export const place = (k: Cast, x: number, y0: number): V => { const reach = Math.abs(((k.foot - k.L) * k.H) / (k.H - Math.min(k.clamp, k.tall)) + k.L - k.foot) / k.tall, s = Math.max(0, Math.min(1, (reach - 0.5) / 0.9)), side = k.foot >= k.L ? 1 : -1, y = Math.max(0, Math.min(k.clamp, y0)), dx = x - k.foot; return [k.L + (x - k.L) * (k.H / (k.H - y)) + k.bend(y), LANE.top - y * (LANE.slope - 0.17 * s) - s * 17 * (1 - side * Math.tanh(dx / 34))]; };
export const lay = (m: Mesh, from: number, k: Cast) => { const d = m.data; for (let i = from; i < m.n; i++) { const o = i * STRIDE, p = place(k, d[o], d[o + 1]); d[o] = p[0]; d[o + 1] = p[1]; } };
export const settle = (m: Mesh, from: number, to: number, lo: number, hi: number) => { const d = m.data; let a = 1e9, b = -1e9; for (let i = from; i < to; i++) { const x = d[i * STRIDE]; if (x < a) a = x; if (x > b) b = x; } if (b <= a) return; const k = Math.max(0.74, Math.min(1.35, (hi - lo) / (b - a))), c = (a + b) / 2, g = (lo + hi) / 2; for (let i = from; i < m.n; i++) { const o = i * STRIDE; d[o] = g + (d[o] - c) * k; } };
const SHAPES: Record<string, { rim: V[][]; cut: V[][] }> = {
  fist: { rim: [[[-14, -8], [0, -11], [11, -10], [15, -3], [14, 6], [8, 11], [0, 9], [-3, 15], [-9, 13], [-14, 7]]], cut: [[[5, -4], [15, -5]], [[5, 2], [15, 1]], [[0, 9], [7, 6]]] },
  palm: { rim: [[[-14, -7], [0, -10], [8, -9], [8, 8], [0, 10], [-14, 7]], [[6, -9], [22, -13], [23, -9], [7, -4]], [[7, -4], [27, -5], [27, -1], [7, 1]], [[7, 1], [25, 3], [24, 7], [6, 6]], [[-4, 8], [9, 19], [13, 16], [5, 6]]], cut: [] },
  hand: { rim: [[[-12, -5], [2, -8], [8, -6], [8, 6], [0, 8], [-12, 6]], [[5, -7], [26, -15], [27, -12], [8, -3]], [[7, -3], [32, -5], [32, -2], [7, 1]], [[7, 1], [30, 6], [29, 9], [6, 5]], [[-4, 6], [10, 19], [13, 17], [4, 4]]], cut: [] },
  boot: { rim: [[[-13, 14], [-14, -8], [22, -8], [28, -4], [26, 2], [12, 5], [3, 14]]], cut: [[[-12, -4], [25, -4]]] },
  hook: { rim: [[[-26, -3], [4, -4], [30, 0], [4, 4], [-26, 3]], [[0, -2], [8, -3], [15, -13], [10, -24], [-3, -25], [-5, -20], [5, -18], [8, -12], [3, -5]]], cut: [[[-14, -4], [-14, 4]]] },
  butt: { rim: [[[-30, -3], [2, -4], [6, -8], [16, -6], [18, 0], [16, 6], [6, 8], [2, 4], [-30, 3]]], cut: [[[2, -5], [2, 5]]] },
};
const END: Record<string, [string, number]> = { "0tip": ["hook", 1.25], "0butt": ["butt", 1.1], "1haF": ["palm", 1.35], "1haN": ["fist", 1.45], "1both": ["fist", 1.35], "1anN": ["boot", 1.35], "1anF": ["boot", 1.35], "2haN": ["fist", 0.95], "2anN": ["boot", 1], "2anF": ["boot", 1], "3haN": ["hand", 1.1], "3both": ["hand", 1.05] };
export const stamp = (m: Mesh, ch: number, l: Limb, root: V, end: V, rim: Rgb, c: Rgb, ink: Rgb, mat: number, dy = 0) => {
  const e = END[ch + l]; if (!e) return; const s = SHAPES[e[0]], z = e[1], dir = end[0] >= root[0] ? 1 : -1, tilt = Math.max(-0.5, Math.min(0.5, Math.atan2(end[1] - root[1], Math.abs(end[0] - root[0])))), cs = Math.cos(tilt), sn = Math.sin(tilt), P = ([x, y]: V, g = 1): V => [end[0] + dir * (x * cs - y * sn) * z * g, end[1] + dy + (x * sn + y * cs) * z * g];
  for (const r of s.rim) { const cx = r.reduce((q, p) => q + p[0], 0) / r.length, cy = r.reduce((q, p) => q + p[1], 0) / r.length; m.poly(r.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1; return P([x + ((x - cx) / d) * 3.4, y + ((y - cy) / d) * 3.4]); }), rim, mat); }
  for (const r of s.rim) m.poly(r.map((p) => P(p)), c, mat); for (const q of s.cut) stroke(m, q.map((p) => P(p)), [1.7, 1.1], ink, mat, 1);
};
export const crescent = (m: Mesh, pts: V[], tail: number, w: number, layers: [number, Rgb][], mat: number) => { const n = pts.length, k0 = Math.min(n - 3, Math.floor(tail * (n - 1))), p = pts.slice(k0); if (p.length < 3) return; for (const [g, c] of layers) stroke(m, p, p.map((_, i) => { const u = i / (p.length - 1); return Math.max(0.3, w * g * Math.sin(Math.PI * Math.min(1, u * 0.86)) * lerp(0.5, 1, u)); }), c, mat, 4); };
export const hidden = (p: Pose) => p[X.fhx] === ON;
