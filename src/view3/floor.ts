import { HEAD, STRIDE } from "../sculpt/crate.ts";
import { B, digit } from "../sculpt/rest.ts";
import type { V } from "../view/geo.ts";
import type { Joints } from "../view/rig.ts";
type Touch = readonly [number, number, number, number];
export type Feel = readonly (readonly Touch[])[];
const toes = (far: 0 | 1) => (far ? [B.SF, B.OF, B.LF] : [B.SN, B.ON, B.LN]), fist = (far: 0 | 1) => [...(far ? [B.FF, B.WF, B.GF] : [B.FN, B.WN, B.GN]), ...Array.from({ length: 15 }, (_, i) => digit(far, Math.floor(i / 3), i % 3))];
const PARTS: readonly (readonly number[])[] = [[B.PEL, B.HN, B.HF], [B.RIB, B.COL], [B.HEAD], [B.AN, B.UN, B.EN], [B.AF, B.UF, B.EF], fist(0), fist(1), [B.TN, B.KN], [B.TF, B.KF], toes(0), toes(1)];
const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as const))).filter((d) => d.some((v) => v)), GIVE = 2.5, NAPE = 6, FLAT = 14, SINK = 16, SKIP = 4, POLE = 4, SHAFT = 213, CORE = new Set<number>([B.PEL, B.RIB, B.COL]);
export const feelers = (b: ArrayBuffer): Feel => {
  const v = new DataView(b), n = v.getUint32(0, true), best = new Map<number, { far: number[]; at: Touch[] }>();
  for (let i = 0; i < n; i += SKIP) {
    const o = HEAD + i * STRIDE, p = [v.getInt16(o, true) / 100, v.getInt16(o + 2, true) / 100, v.getInt16(o + 4, true) / 100];
    for (let c = 0; c < 3; c++) {
      const bone = v.getUint8(o + 16 + c); if (bone === B.TOOL || v.getUint8(o + 20 + c) < (CORE.has(bone) ? 64 : 115)) continue; let e = best.get(bone); if (!e) best.set(bone, (e = { far: WAYS.map(() => -Infinity), at: [] }));
      for (let k = 0; k < WAYS.length; k++) { const d = WAYS[k], q = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / Math.hypot(...d); if (q > e.far[k]) { e.far[k] = q; e.at[k] = [bone, p[0], p[1], p[2]]; } }
    }
  }
  return PARTS.map((bones) => bones.flatMap((q) => best.get(q)?.at ?? []));
};
export const lows = (feel: Feel, P: Float32Array): number[] => feel.map((g) => { let low = Infinity; for (const [b, x, y, z] of g) { const o = b * 12 + 4, h = P[o] * x + P[o + 1] * y + P[o + 2] * z + P[o + 3]; if (h < low) low = h; } return low + GIVE; });
export const dips = (feel: Feel, P: Float32Array): number[] => lows(feel, P).map((v) => Math.max(0, -v));
const up = (p: V, by: number): V => [p[0], p[1] + by];
export const hoist = ([hips, ribs, head]: readonly number[]): number => Math.max(hips, ribs, head - NAPE);
export const settled = ([hips, ribs]: readonly number[], ease: number, arm: number): V => [hips, ribs - arm].map((v) => (v < 0 ? -v : -Math.min(v, SINK) * ease)) as unknown as V;
export const raised = (j: Joints, [hips, ribs]: V): Joints => ({ ...j, pelvis: up(j.pelvis, hips), hipN: up(j.hipN, hips), hipF: up(j.hipF, hips), mid: up(j.mid, (hips + ribs) / 2), chest: up(j.chest, ribs), neck: up(j.neck, ribs), head: up(j.head, ribs), shN: up(j.shN, ribs), shF: up(j.shF, ribs), elN: up(j.elN, ribs / 2), elF: up(j.elF, ribs / 2), knN: up(j.knN, hips / 2), knF: up(j.knF, hips / 2) });
export const propped = (j: Joints, d: readonly number[], feet: boolean): Joints => {
  const [, , head, eN, eF, hN, hF, kN, kF, aN, aF] = d, hand = (v: number) => Math.min(v, FLAT);
  return { ...j, head: up(j.head, Math.min(head, NAPE * 2)), haN: up(j.haN, hand(hN)), haF: up(j.haF, hand(hF)), elN: up(j.elN, Math.max(eN * 1.6, hand(hN) * 0.6)), elF: up(j.elF, Math.max(eF * 1.6, hand(hF) * 0.6)), knN: up(j.knN, kN * 1.6), knF: up(j.knF, kF * 1.6), ...(feet ? { anN: up(j.anN, aN), anF: up(j.anF, aF) } : {}) };
};
export const levelled = (j: Joints): Joints => {
  const [x, y] = j.haN, l = Math.hypot(j.tip[0] - x, j.tip[1] - y), b = SHAFT - l, was = Math.sin(j.w), rest = Math.max(0, y - POLE), sin = Math.max(-rest / l, Math.min(rest / b, was)); if (Math.abs(sin - was) < 0.01) return j;
  const cos = Math.sqrt(1 - sin * sin) * (Math.cos(j.w) < 0 ? -1 : 1); return { ...j, w: Math.atan2(sin, cos), tip: [x + cos * l, y + sin * l], butt: [x - cos * b, y - sin * b] };
};
export const stood = (j: Joints): Joints => {
  const [x, y] = j.haN, l = Math.hypot(j.tip[0] - x, j.tip[1] - y), sin = Math.sin(j.w); if (sin < 0.25 || y - sin * (SHAFT - l) >= POLE) return j; const by = Math.min(SHAFT - 20, SHAFT - Math.max(0, y - POLE) / sin); return { ...j, tip: [x + Math.cos(j.w) * by, y + sin * by] };
};
