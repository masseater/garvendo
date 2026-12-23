import { HEAD, STRIDE } from "../sculpt/crate.ts";
import { B, digit } from "../sculpt/rest.ts";
import type { V } from "../view/geo.ts";
import type { Joints } from "../view/rig.ts";
type Touch = readonly [number, number, number, number];
export type Feel = readonly (readonly Touch[])[];
const toes = (far: 0 | 1) => (far ? [B.SF, B.OF, B.LF] : [B.SN, B.ON, B.LN]), fist = (far: 0 | 1) => [...(far ? [B.FF, B.WF, B.GF] : [B.FN, B.WN, B.GN]), ...Array.from({ length: 15 }, (_, i) => digit(far, Math.floor(i / 3), i % 3))];
const PARTS: readonly (readonly number[])[] = [[B.PEL, B.RIB, B.COL, B.CN, B.CF, B.AN, B.AF, B.HN, B.HF], [B.HEAD], [B.UN, B.EN], [B.UF, B.EF], fist(0), fist(1), [B.TN, B.KN], [B.TF, B.KF], toes(0), toes(1)];
const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z] as const))).filter((d) => d.some((v) => v)), GIVE = 2.5, NAPE = 6, FLAT = 14;
export const feelers = (b: ArrayBuffer): Feel => {
  const v = new DataView(b), n = v.getUint32(0, true), best = new Map<number, { far: number[]; at: Touch[] }>();
  for (let i = 0; i < n; i++) {
    const o = HEAD + i * STRIDE, bone = v.getUint8(o + 16); if (v.getUint8(o + 20) < 90 || bone === B.TOOL) continue; const p = [v.getInt16(o, true) / 100, v.getInt16(o + 2, true) / 100, v.getInt16(o + 4, true) / 100]; let e = best.get(bone); if (!e) best.set(bone, (e = { far: WAYS.map(() => -Infinity), at: [] }));
    for (let k = 0; k < WAYS.length; k++) { const d = WAYS[k], q = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / Math.hypot(...d); if (q > e.far[k]) { e.far[k] = q; e.at[k] = [bone, p[0], p[1], p[2]]; } }
  }
  return PARTS.map((bones) => bones.flatMap((q) => best.get(q)?.at ?? []));
};
export const dips = (feel: Feel, P: Float32Array): number[] => feel.map((g) => { let low = 0; for (const [b, x, y, z] of g) { const o = b * 12 + 4, h = P[o] * x + P[o + 1] * y + P[o + 2] * z + P[o + 3]; if (h < low) low = h; } return Math.max(0, -low - GIVE); });
const up = (p: V, by: number): V => [p[0], p[1] + by];
export const hoist = ([body, head]: readonly number[]): number => Math.max(body, head - NAPE);
export const raised = (j: Joints, by: number): Joints => ({ ...j, pelvis: up(j.pelvis, by), mid: up(j.mid, by), chest: up(j.chest, by), neck: up(j.neck, by), head: up(j.head, by), shN: up(j.shN, by), shF: up(j.shF, by), hipN: up(j.hipN, by), hipF: up(j.hipF, by), elN: up(j.elN, by / 2), elF: up(j.elF, by / 2), knN: up(j.knN, by / 2), knF: up(j.knF, by / 2) });
export const propped = (j: Joints, d: readonly number[], feet: boolean): Joints => {
  const [, head, eN, eF, hN, hF, kN, kF, aN, aF] = d, hand = (v: number) => Math.min(v, FLAT);
  return { ...j, head: up(j.head, Math.min(head, NAPE * 2)), haN: up(j.haN, hand(hN)), haF: up(j.haF, hand(hF)), elN: up(j.elN, Math.max(eN * 1.6, hand(hN) * 0.6)), elF: up(j.elF, Math.max(eF * 1.6, hand(hF) * 0.6)), knN: up(j.knN, kN * 1.6), knF: up(j.knF, kF * 1.6), ...(feet ? { anN: up(j.anN, aN), anF: up(j.anF, aF) } : {}) };
};
