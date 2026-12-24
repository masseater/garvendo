import type { V } from "./geo.ts";
import { FRAMES, pivot, solve } from "./rig.ts";
import { k, mix, X, type Pose } from "./pose.ts";
export type Midair = { a: number; v: number; b: number; nth: number; t: number; goal: number; belly: boolean };
const FOLDS = [
  k(-6, 4, 6, 60, 16, -22, 66, -36, 78, -18, 66, 40, 80, 22, 24, 3), k(-8, 2, 2, 54, -24, -30, -44, -46, 76, -26, 44, 70, 84, 34, 150, 3),
] as const, BOWS = [
  k(8, 2, -6, -46, -18, 50, -46, 60, -20, 82, -34, 14, -58, 42, 116, 3), k(6, 2, -10, -38, 26, 44, 60, 44, -70, 4, 26, 2, -50, 34, 40, 3),
] as const;
type Own = readonly (readonly [number, number])[];
const SUPPLE = [1, 0.8, 1.16, 0.94], OWN: readonly { fold: Own; bow: Own }[] = [
  { fold: [], bow: [] }, { fold: [[X.nhx, 6], [X.fhx, -8], [X.nfx, -34], [X.nfy, -34], [X.ffx, -34], [X.ffy, -20]], bow: [[X.nhx, 10], [X.fhx, -12], [X.nfx, 8], [X.ffx, -8]] },
  { fold: [[X.nfy, 10], [X.ffy, 8], [X.hd, 5]], bow: [[X.nfy, 16], [X.ffy, 12], [X.hd, 8]] }, { fold: [[X.nhy, -18], [X.fhy, -20], [X.nfy, -5], [X.ffy, -5]], bow: [[X.nhy, -30], [X.fhy, -34], [X.nfy, -8], [X.ffy, -8]] },
];
const RAD = Math.PI / 180, KICK = [15, 17, 16, 18], RATE = [5.4, 9.4, 6.4, 7.2], CURL = [30, 36, 36, 40], DEEP = 62, ARCHED = -50, DRIVEN = 6, FADE = 0.88, REST = { back: -88, belly: 87 } as const, HASTE = 14;
const LYING = [REST.back, REST.belly].flatMap((r) => [-2, -1, 0, 1, 2].map((n) => ({ goal: r + n * 360, belly: r > 0 })));
const cap = (x: number, m: number) => Math.max(-m, Math.min(m, x)), leaning = (ch: number, p: Pose) => { const { pelvis, neck } = solve(FRAMES[ch], p); return Math.atan2(neck[0] - pelvis[0], neck[1] - pelvis[1]) / RAD; };
const closest = (a: number) => LYING.reduce((p, q) => (Math.abs(q.goal - a) < Math.abs(p.goal - a) ? q : p));
const rests = (a: number, v: number, rem: number): { goal: number; belly: boolean } => {
  const s = Math.sign(v) || 1, near = a + v * Math.min(rem, DRIVEN), end = near + (v * FADE * (1 - FADE ** Math.max(0, rem - DRIVEN))) / (1 - FADE), cost = (g: number) => Math.abs(g - end) + ((g - a) * s < -12 ? 70 : 0) + Math.max(0, Math.abs(g - near) / Math.max(5, rem - DRIVEN) - HASTE) * 30;
  return LYING.reduce((p, q) => (cost(q.goal) < cost(p.goal) ? q : p));
};
export type Blow3 = { w: number; lie: number; bend: number; at: V; push: V; rem: number };
export const struck = (ch: number, last: Midair | null, { w, lie, bend, at, push: [fx, fy], rem }: Blow3): Midair => {
  const c = Math.cos(lie * RAD), s = Math.sin(lie * RAD), size = (FRAMES[ch].thigh + FRAMES[ch].shin) * 0.62, twist = cap((at[1] * fx - at[0] * fy) / size, 1), along = Math.min(1, Math.abs(at[0] * s + at[1] * c) / size), into = fx * c - fy * s, soft = SUPPLE[ch], old = last?.v ?? 0;
  const way = Math.abs(twist) > 0.22 ? Math.sign(twist) : Math.abs(old) > 1.2 ? Math.sign(old) : Math.sign(closest(lie).goal - lie) || -1, force = Math.max(0.5, Math.abs(twist)), a = lie + way * KICK[w] * soft * (0.75 + 0.25 * force), v = cap(way * force * RATE[w] * soft + old * 0.35, RATE[w] * soft * 1.15);
  const from = last ? last.b : Math.max(ARCHED, Math.min(DEEP, bend)), fold = -into * (at[0] * s + at[1] * c < 0 ? 1 : 1 - 2 * Math.min(1, along * 1.4)), side = Math.abs(fold) > 0.12 ? Math.sign(fold) : from < 0 ? -1 : 1, curl = side * CURL[w] * soft, room = from + curl;
  return { a, v, b: room > DEEP || room < ARCHED ? from - curl : room, nth: last ? last.nth + 1 : 0, t: 0, ...rests(a, v, rem) };
};
export const drift = (m: Midair): Midair => ({ ...m, t: m.t + 1, a: m.a + m.v, v: m.t + 1 >= DRIVEN ? m.v * FADE : m.v, b: m.b + ((m.b > 0 ? 24 : -18) - m.b) * (m.t < DRIVEN ? 0 : 0.07) });
export const tumbled = (ch: number, m: Midair): Pose => {
  const j = Math.min(1, m.nth / 3), u = Math.max(0, Math.min(1, (m.b - ARCHED) / (DEEP - ARCHED))), fold = mix(FOLDS[0], FOLDS[1], j), bow = mix(BOWS[0], BOWS[1], j); for (const [c, v] of OWN[ch].fold) fold[c] += v; for (const [c, v] of OWN[ch].bow) bow[c] += v;
  const p = mix(bow, fold, u); p[X.bend] = m.b; pivot(FRAMES[ch], p, m.a - leaning(ch, p)); return p;
};
export const settling = (ch: number, m: Midair, drop: Pose, u: number): Pose => {
  const q = tumbled(ch, m), end = m.goal + (drop[X.lean] - (m.belly ? REST.belly : REST.back)) * u, lean = q[X.lean] + (end - q[X.lean]) * u, p = drop.slice(); pivot(FRAMES[ch], q, lean - q[X.lean]); pivot(FRAMES[ch], p, lean - p[X.lean]); return mix(q, p, u);
};
