import type { V } from "../view/geo.ts";
import type { Joints } from "../view/rig.ts";
import type { Skel } from "./skel.ts";
import { v3, type V3 } from "./vec.ts";
type At = Skel["at"];
type Spot = readonly [number, number, number, number];
export type Body = { at: At; ch: number };
export const GIRTH = [1, 1.42, 0.86, 0.9];
const CORE: readonly (readonly [keyof At, keyof At, number, number, number])[] = [["pelvis", "mid", 13.6, 13.4, 2], ["mid", "chest", 13.4, 14.4, 2], ["chest", "neck", 13, 8.6, 2], ["neck", "head", 8.6, 10.6, 3]];
const LIMBS = [["shN", "elN", "haN", 5.6, 4.6, 1], ["shF", "elF", "haF", 5.6, 4.6, -1], ["hipN", "knN", "anN", 8.6, 6.2, 1], ["hipF", "knF", "anF", 8.6, 6.2, -1]] as const;
const spots = ({ at, ch }: Body): Spot[] => CORE.flatMap(([a, b, p, q, n]) => Array.from({ length: n }, (_, i): Spot => { const t = i / (n - (b === "head" ? 1 : 0)), c = v3.mix(at[a], at[b], t); return [c[0], c[1], c[2], (p + (q - p) * t) * GIRTH[ch]]; }));
export const apart = (a: Body, b: Body, side: number, dz: number): number => {
  let far = 0; const B = spots(b); for (const [px, py, pz, pr] of spots(a)) for (const [qx, qy, qz, qr] of B) { const d = (px - qx) ** 2 + (py - qy) ** 2, r = (pr + qr) ** 2; if (d < r) far = Math.max(far, Math.sqrt(r - d) - side * (qz - pz - dz)); }
  return far;
};
export const sunk = (a: Body, b: Body, by: V): number => {
  let deep = 0; const B = spots(b); spots(a).forEach(([px, py, pz, pr], i) => { for (const [qx, qy, qz, qr] of B) deep = Math.max(deep, pr + (i > 6 ? 5 : 0) + qr - Math.hypot(qx + by[0] - px, qy + by[1] - py, qz - pz)); }); return deep;
};
export const lowest = (b: Body): number => Math.min(...spots(b).map(([, y, , r]) => y - r * 0.92));
export const girthAt = (ch: number, joint: string): number => (joint === "neck" ? 8.6 : 13.6) * GIRTH[ch];
const nearest = (p: V3, b: Body): { c: V3; r: number; d: number } => {
  let best = { c: b.at.mid, r: 1, d: 0 }, gap = Infinity; for (const [k, l, p0, q0] of CORE) { const A = b.at[k], d = v3.sub(b.at[l], A), t = Math.max(0, Math.min(1, v3.dot(v3.sub(p, A), d) / Math.max(1, v3.dot(d, d)))), c = v3.add(A, d, t), r = (p0 + (q0 - p0) * t) * GIRTH[b.ch], len = v3.len(v3.sub(p, c)); if (len - r < gap) { gap = len - r; best = { c, r, d: len }; } }
  return best;
};
export const clasp = (a: Body, b: Body, hang: "mid" | "neck" | "pelvis", span: number, u: number): [V3, V3] => {
  const H = b.at[hang], q = girthAt(b.ch, hang), up = v3.unit(v3.sub(b.at.neck, b.at.pelvis)), hold = (s: 1 | -1): V3 => {
    const pa = s > 0 ? a.at.paN : a.at.paF, { c, r } = nearest(pa, b), to = v3.sub(a.at.chest, c), front = v3.add(c, v3.unit([to[0], to[1] * 0.4, s * Math.abs(to[0]) * 0.55]), r), flank = v3.add([H[0], H[1], H[2] + s * q], up, -s * span), p = v3.mix(front, flank, u), n = nearest(p, b);
    return n.d < n.r ? v3.add(n.c, v3.unit(v3.sub(p, n.c)), n.r) : p;
  };
  return [hold(1), hold(-1)];
};
export const shove = (a: Body, b: Body, only: readonly number[] = [0, 1, 2, 3]): V3[] => LIMBS.map(([k, l, m, p, q, s], i): V3 => {
  if (!only.includes(i)) return [0, 0, 0]; const S = a.at[k], M = a.at[l], E = a.at[m]; let far = 0, out: V3 = [0, 0, 0];
  for (const [w, at, r] of [[0.32, v3.mix(S, M, 0.7), p], [0.5, M, p], [0.68, v3.mix(M, E, 0.35), q], [0.85, v3.mix(M, E, 0.7), q], [1, E, q]] as [number, V3, number][]) { const n = nearest(at, b), need = n.r + r * GIRTH[a.ch] * 0.6 - n.d; if (need > far) { far = need; const d = v3.sub(at, n.c); out = v3.add([0, 0, 0], v3.unit([d[0], d[1], d[2] + s * 7]), Math.min(30, need / w)); } }
  return out;
});
export const nudge = (j: Joints, face: number, d: readonly V3[]): Joints => {
  const by = (p: V, i: number, k: number): V => [p[0] + d[i][0] * face * k, p[1] + d[i][1] * k];
  return { ...j, haN: by(j.haN, 0, 1), elN: by(j.elN, 0, 0.6), haF: by(j.haF, 1, 1), elF: by(j.elF, 1, 0.6), anN: by(j.anN, 2, 1), knN: by(j.knN, 2, 0.6), anF: by(j.anF, 3, 1), knF: by(j.knF, 3, 0.6), zN: j.zN + d[0][2], zF: j.zF + d[1][2], toe: [j.toe[0] + d[2][2], j.toe[1] + d[3][2]] };
};
const MASS: readonly (readonly [keyof At, keyof At, number, number, 0 | 1])[] = [...CORE.map(([a, b, p, q]) => [a, b, p, q, 0] as const), ["hipN", "knN", 10.6, 8.4, 0], ["knN", "anN", 7.6, 5.8, 0], ["hipF", "knF", 10.6, 8.4, 0], ["knF", "anF", 7.6, 5.8, 0], ["shN", "elN", 6.6, 5.4, 1], ["elN", "haN", 5.4, 4.4, 1], ["shF", "elF", 6.6, 5.4, 1], ["elF", "haF", 5.4, 4.4, 1]], LINK = 3.2;
export const evade = (raw: readonly V3[], bodies: readonly Body[], way: number): V3[] => {
  const m = raw.length, pts: V3[] = []; for (let i = 0; i < m; i++) { pts.push([...raw[i]]); if (i + 1 < m) { const a = raw[Math.max(0, i - 1)], b = raw[i], c = raw[i + 1], d = raw[Math.min(m - 1, i + 2)]; pts.push([0, 1, 2].map((k) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16) as V3); } }
  const n = pts.length, clear = () => bodies.forEach(({ at, ch }, who) => { const own = (i: number) => (who === 0 ? i : n - 1 - i); for (const [a, b, p, q, arm] of MASS) { const A = at[a], d = v3.sub(at[b], A), l = Math.max(1, v3.dot(d, d)), wide = Math.max(p, q) * GIRTH[ch] + LINK, mx = A[0] + d[0] / 2, my = A[1] + d[1] / 2, hx = Math.abs(d[0]) / 2 + wide, hy = Math.abs(d[1]) / 2 + wide; for (let i = 1; i < n - 1; i++) { const e = pts[i]; if (Math.abs(e[0] - mx) > hx || Math.abs(e[1] - my) > hy) continue; const near = own(i); if (near < 3 || (arm && near < 10)) continue; const t = Math.max(0, Math.min(1, ((e[0] - A[0]) * d[0] + (e[1] - A[1]) * d[1] + (e[2] - A[2]) * d[2]) / l)), x = e[0] - A[0] - d[0] * t, y = e[1] - A[1] - d[1] * t, z = e[2] - A[2] - d[2] * t, r = (p + (q - p) * t) * GIRTH[ch] + LINK, g = Math.hypot(x, y, z); if (g >= r) continue; const u = v3.unit([x, y, z + way * (r - g) * 1.4]); pts[i] = [A[0] + d[0] * t + u[0] * r, Math.max(LINK, A[1] + d[1] * t + u[1] * r), A[2] + d[2] * t + u[2] * r]; } } });
  const ease = () => { let last = pts[0]; for (let i = 1; i < n - 1; i++) { const c = pts[i], e = pts[i + 1]; pts[i] = [c[0] * 0.5 + (last[0] + e[0]) * 0.25, c[1] * 0.5 + (last[1] + e[1]) * 0.25, c[2] * 0.5 + (last[2] + e[2]) * 0.25]; last = c; } };
  ease(); ease(); clear(); ease(); ease(); clear(); ease(); clear(); return pts;
};
