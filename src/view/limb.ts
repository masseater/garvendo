import { add, lerp, Mesh, mixV, stroke, type V } from "./geo.ts";
import type { Rgb } from "./palette.ts";
import type { Joints } from "./rig.ts";
export type Limb = "haN" | "haF" | "elF" | "anN" | "anF" | "knN" | "tip" | "butt" | "both";
export const limbOf = (ch: number, slot: string, j: Joints): Limb => {
  if (ch === 0) return slot === "5A" || slot === "jA" ? "butt" : "tip"; const foot: Limb = j.anF[0] > j.anN[0] ? "anF" : "anN";
  if (ch === 2) return slot === "jA" ? "knN" : ["5A", "T", "jB", "jA3"].includes(slot) ? "haN" : foot;
  if (ch === 1) return slot === "2C" ? foot : slot === "5A" ? "haF" : slot === "jA" ? "elF" : ["5C", "6B", "6C", "T", "SP", "jB", "jA3"].includes(slot) ? "both" : "haN";
  return ["6B", "T", "2C"].includes(slot) ? "both" : slot.startsWith("jA") ? foot : "haN";
};
export const pointOf = (l: Limb, j: Joints): V => (l === "tip" ? j.tip : l === "butt" ? j.butt : l === "both" ? mixV(j.haN, j.haF, 0.5) : l === "anN" || l === "anF" ? add(j[l], 12, 0) : l === "knN" ? add(j.knN, 8, 0) : j[l]);
export const crescent = (m: Mesh, pts: V[], tail: number, w: number, layers: [number, Rgb][], mat: number) => { const n = pts.length, k0 = Math.min(n - 3, Math.floor(tail * (n - 1))), p = pts.slice(k0); if (p.length < 3) return; for (const [g, c] of layers) stroke(m, p, p.map((_, i) => { const u = i / (p.length - 1); return Math.max(0.3, w * g * Math.sin(Math.PI * Math.min(1, u * 0.86)) * lerp(0.5, 1, u)); }), c, mat, 4); };
