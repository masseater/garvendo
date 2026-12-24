import { FRAMES, pivot } from "./rig.ts";
import { k, X, type Pose, type Zone } from "./pose.ts";
export type Midair = { lie: number; into: number; nth: number; fold: boolean };
const FOLDS = [
  k(-6, 4, 6, 60, 16, -22, 66, -36, 78, -18, 66, 40, 80, 22, 24, 3), k(-8, 2, 2, 54, -24, -30, -44, -46, 76, -26, 44, 70, 84, 34, 150, 3),
] as const, BOWS = [
  k(8, 2, -6, -46, -18, 50, -46, 60, -20, 82, -34, 14, -58, 42, 116, 3), k(6, 2, -10, -38, 26, 44, 60, 44, -70, 4, 26, 2, -50, 34, 40, 3),
] as const;
const SUPPLE = [1, 0.74, 1.16, 0.92], OWN: readonly (readonly (readonly [number, number])[])[] = [[], [[X.nhx, 10], [X.fhx, -12], [X.nfx, 8], [X.ffx, -8]], [[X.nfy, 16], [X.ffy, 12], [X.hd, 8]], [[X.nhy, -30], [X.fhy, -34], [X.nfy, -8], [X.ffy, -8]]];
const SPIN = { head: -26, gut: -8, leg: 24 } as const;
export const after = (last: Midair | null, z: Zone, lie: number, into: number): Midair => ({ lie, into, nth: last ? last.nth + 1 : 0, fold: last ? !last.fold : (into < 0) === (z === "gut") });
export const buckled = (ch: number, z: "head" | "gut" | "leg", { lie, into, nth, fold }: Midair, w: number, t: number): Pose => {
  const p = (fold ? FOLDS : BOWS)[(nth >> 1) % 2].slice(), k = SUPPLE[ch] * [0.72, 0.9, 1.04, 1.12][w]; p[X.bend] *= k; p[X.hd] *= 0.7 + 0.3 * k; p[X.tw] *= k; for (const [c, v] of OWN[ch]) p[c] += v * (fold ? 0.6 : 1);
  pivot(FRAMES[ch], p, lie * 0.94 + (into < 0 ? 1 : -1) * SPIN[z] * k * (0.45 + 0.07 * t)); return p;
};
