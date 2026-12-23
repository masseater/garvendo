import type { V } from "../view/geo.ts";
import type { Limb } from "../view/limb.ts";
import type { Joints } from "../view/rig.ts";
import type { Skel } from "./skel.ts";
import { v3, type V3 } from "./vec.ts";
type At = Skel["at"];
const BULK = [1, 1.35, 0.9, 0.95], BODY: [keyof At, keyof At, number][] = [["head", "head", 15], ["neck", "chest", 16], ["chest", "mid", 18], ["mid", "pelvis", 17], ["hipN", "knN", 10], ["hipF", "knF", 10], ["knN", "anN", 7], ["knF", "anF", 7], ["shN", "elN", 7], ["shF", "elF", 7], ["elN", "haN", 6], ["elF", "haF", 6]];
const striking = (A: At, l: Limb): V3[] => {
  const run = (a: V3, b: V3, n: number) => Array.from({ length: n }, (_, i) => v3.mix(a, b, i / n));
  if (l === "tip") return run(A.tip, A.haN, 10); if (l === "butt") return run(A.butt, A.haN, 8); if (l === "both") return [A.haN, A.haF, v3.mix(A.haN, A.haF, 0.5), ...run(A.haN, A.elN, 2), ...run(A.haF, A.elF, 2)]; if (l === "knN") return [A.knN, v3.mix(A.knN, A.anN, 0.25), v3.mix(A.knN, A.hipN, 0.25)]; if (l === "anN") return [A.toeN, ...run(A.anN, A.knN, 4)]; if (l === "anF") return [A.toeF, ...run(A.anF, A.knF, 4)]; return l === "elF" ? run(A.elF, A.shF, 3) : l === "haF" ? run(A.haF, A.elF, 3) : run(A.haN, A.elN, 3);
};
export const touch = (A: At, l: Limb, B: At, ch: number): { from: V3; to: V3 } => {
  let best = Infinity, from: V3 = A.haN, to: V3 = B.chest;
  for (const q of striking(A, l)) for (const [a, b, r] of BODY) {
    const P = B[a], Q = B[b], dx = Q[0] - P[0], dy = Q[1] - P[1], t = Math.max(0, Math.min(1, ((q[0] - P[0]) * dx + (q[1] - P[1]) * dy) / Math.max(1, dx * dx + dy * dy))), c = v3.mix(P, Q, t), ox = q[0] - c[0], oy = q[1] - c[1], d = Math.hypot(ox, oy), g = d - r * BULK[ch];
    if (g < best) { best = g; from = q; to = g <= 0 ? q : [c[0] + (ox / d) * r * BULK[ch], c[1] + (oy / d) * r * BULK[ch], c[2]]; }
  }
  return { from, to };
};
export const strain = (j: Joints, l: Limb, v: V, k: number): Joints => {
  const r: Joints = { ...j }, push = (n: "haN" | "haF" | "elN" | "elF" | "anN" | "anF" | "knN" | "knF" | "tip" | "butt" | "chest" | "neck" | "head", q: number) => { r[n] = [r[n][0] + v[0] * k * q, r[n][1] + v[1] * k * q]; };
  if (l === "knN") { push("knN", 1); push("anN", 0.85); return r; } if (l === "anN" || l === "anF") { push(l, 1); push(l === "anN" ? "knN" : "knF", 0.55); return r; }
  if (l === "elF") { push("elF", 1); push("haF", 1); } else if (l !== "haF") { push("haN", 1); push("elN", 0.55); push("tip", 1); push("butt", 1); } if (l !== "haN" && l !== "elF") { push("haF", 1); push("elF", 0.55); } push("chest", 0.12); push("neck", 0.16); push("head", 0.18); return r;
};
