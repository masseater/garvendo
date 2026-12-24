import type { V } from "../view/geo.ts";
import type { Limb } from "../view/limb.ts";
import type { Joints } from "../view/rig.ts";
import type { Skel } from "./skel.ts";
import { v3, type V3 } from "./vec.ts";
type At = Skel["at"];
const BULK = [1, 1.35, 0.9, 0.95], BODY: [keyof At, keyof At, number, number][] = [["head", "head", 15, 0], ["neck", "chest", 16, 0], ["chest", "mid", 18, 0], ["mid", "pelvis", 17, 0], ["hipN", "knN", 10, 0], ["hipF", "knF", 10, 0], ["knN", "anN", 7, 0], ["knF", "anF", 7, 0], ["shN", "elN", 7, 10], ["shF", "elF", 7, 10], ["elN", "haN", 6, 14], ["elF", "haF", 6, 14]];
const striking = (A: At, l: Limb): V3[] => {
  const run = (a: V3, b: V3, n: number) => Array.from({ length: n }, (_, i) => v3.mix(a, b, i / n));
  if (l === "tip") return run(A.tip, A.haN, 10); if (l === "butt") return run(A.butt, A.haN, 8); if (l === "both") return [A.haN, A.haF, v3.mix(A.haN, A.haF, 0.5), ...run(A.haN, A.elN, 2), ...run(A.haF, A.elF, 2)]; if (l === "knN") return [A.knN, v3.mix(A.knN, A.anN, 0.25), v3.mix(A.knN, A.hipN, 0.25)]; if (l === "anN") return [A.toeN, ...run(A.anN, A.knN, 4)]; if (l === "anF") return [A.toeF, ...run(A.anF, A.knF, 4)]; return l === "elF" ? run(A.elF, A.shF, 3) : l === "haF" ? run(A.haF, A.elF, 3) : run(A.haN, A.elN, 3);
};
export const touch = (A: At, l: Limb, B: At, ch: number): { from: V3; to: V3 } => {
  let best = Infinity, from: V3 = A.haN, to: V3 = B.chest;
  for (const q of striking(A, l)) for (const [a, b, r, shy] of BODY) {
    const P = B[a], Q = B[b], dx = Q[0] - P[0], dy = Q[1] - P[1], t = Math.max(0, Math.min(1, ((q[0] - P[0]) * dx + (q[1] - P[1]) * dy) / Math.max(1, dx * dx + dy * dy))), c = v3.mix(P, Q, t), ox = q[0] - c[0], oy = q[1] - c[1], d = Math.hypot(ox, oy), g = d - r * BULK[ch];
    if (Math.max(0, g) + shy < best) { best = Math.max(0, g) + shy; from = q; to = g <= 0 ? q : [c[0] + (ox / d) * r * BULK[ch], c[1] + (oy / d) * r * BULK[ch], c[2]]; }
  }
  return { from, to };
};
export const nearest = ([x, y]: V, B: At, ch: number): V => { let best = Infinity, at: V = [B.chest[0], B.chest[1]]; for (const [a, b, r, shy] of BODY) { if (shy) continue; const P = B[a], Q = B[b], dx = Q[0] - P[0], dy = Q[1] - P[1], t = Math.max(0, Math.min(1, ((x - P[0]) * dx + (y - P[1]) * dy) / Math.max(1, dx * dx + dy * dy))), c: V = [P[0] + dx * t, P[1] + dy * t], d = Math.max(0, Math.hypot(x - c[0], y - c[1]) - r * BULK[ch]); if (d < best) { best = d; at = c; } } return at; };
const CORE: readonly (readonly [keyof At, keyof At])[] = [["pelvis", "mid"], ["mid", "chest"], ["chest", "neck"], ["neck", "head"]];
export const buried = (A: At, ca: number, B: At, cb: number, face: number): number => {
  const r = 10 * BULK[ca] + 13 * BULK[cb], [x, y, z] = A.head; let deep = 0;
  for (const [p, q] of CORE) for (const t of [0, 0.5, 1]) { const c = v3.mix(B[p], B[q], t), room = r * r - (y - c[1]) ** 2 - (z - c[2]) ** 2; if (room > 0) deep = Math.max(deep, Math.sqrt(room) - (c[0] - x) * face); }
  return deep;
};
export const strain = (j: Joints, l: Limb, v: V, k: number): Joints => {
  const r: Joints = { ...j }, push = (n: "haN" | "haF" | "elN" | "elF" | "anN" | "anF" | "knN" | "knF" | "tip" | "butt" | "chest" | "neck" | "head", q: number) => { r[n] = [r[n][0] + v[0] * k * q, r[n][1] + v[1] * k * q]; };
  if (l === "knN") { push("knN", 1); push("anN", 0.85); return r; } if (l === "anN" || l === "anF") { push(l, 1); push(l === "anN" ? "knN" : "knF", 0.55); return r; }
  if (l === "elF") { push("elF", 1); push("haF", 1); } else if (l !== "haF") { push("haN", 1); push("elN", 0.55); push("tip", 1); push("butt", 1); } if (l !== "haN" && l !== "elF") { push("haF", 1); push("elF", 0.55); } push("chest", 0.12); push("neck", 0.16); push("head", 0.18); return r;
};
