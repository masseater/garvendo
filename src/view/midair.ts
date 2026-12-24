import { FRAMES, pivot, solve } from "./rig.ts";
import { k, mix, X, type Pose, type Zone } from "./pose.ts";
export type Midair = { lie: number; into: number; nth: number; fold: boolean; way: number };
const FOLDS = [
  k(-6, 4, 6, 60, 16, -22, 66, -36, 78, -18, 66, 40, 80, 22, 24, 3), k(-8, 2, 2, 54, -24, -30, -44, -46, 76, -26, 44, 70, 84, 34, 150, 3),
] as const, BOWS = [
  k(8, 2, -6, -46, -18, 50, -46, 60, -20, 82, -34, 14, -58, 42, 116, 3), k(6, 2, -10, -38, 26, 44, 60, 44, -70, 4, 26, 2, -50, 34, 40, 3),
] as const;
type Own = readonly (readonly [number, number])[];
const SUPPLE = [1, 0.74, 1.16, 0.92], OWN: readonly { fold: Own; bow: Own }[] = [
  { fold: [], bow: [] }, { fold: [[X.nhx, 6], [X.fhx, -8], [X.nfx, -34], [X.nfy, -34], [X.ffx, -34], [X.ffy, -20]], bow: [[X.nhx, 10], [X.fhx, -12], [X.nfx, 8], [X.ffx, -8]] },
  { fold: [[X.nfy, 10], [X.ffy, 8], [X.hd, 5]], bow: [[X.nfy, 16], [X.ffy, 12], [X.hd, 8]] }, { fold: [[X.nhy, -18], [X.fhy, -20], [X.nfy, -5], [X.ffy, -5]], bow: [[X.nhy, -30], [X.fhy, -34], [X.nfy, -8], [X.ffy, -8]] },
];
const SPIN = { head: 26, gut: 12, leg: 24 } as const, ROLL = 23;
export const after = (last: Midair | null, z: Zone, lie: number, into: number): Midair => (last ? { ...last, lie, into, nth: last.nth + 1 } : { lie, into, nth: 0, fold: (into < 0) === (z === "gut"), way: into < 0 === (z === "leg") ? 1 : -1 });
const leaning = (ch: number, p: Pose) => { const { pelvis, neck } = solve(FRAMES[ch], p); return (Math.atan2(neck[0] - pelvis[0], neck[1] - pelvis[1]) * 180) / Math.PI; };
export const buckled = (ch: number, z: "head" | "gut" | "leg", { lie, nth, fold, way }: Midair, w: number, t: number): Pose => {
  const [one, two] = fold ? FOLDS : BOWS, p = mix(one, two, Math.min(1, nth / 3)), k = SUPPLE[ch] * [0.72, 0.9, 1.04, 1.12][w]; p[X.bend] *= k; p[X.hd] *= 0.7 + 0.3 * k; p[X.tw] *= k; for (const [c, v] of OWN[ch][fold ? "fold" : "bow"]) p[c] += v;
  pivot(FRAMES[ch], p, (nth ? lie - leaning(ch, p) : lie * 0.94) + way * (nth ? Math.max(ROLL, SPIN[z]) : SPIN[z]) * k * (0.45 + 0.07 * t)); return p;
};
