import { FALLS, lieOf } from "./fall.ts";
import { behind, k, ON, plus, X, type Pose } from "./pose.ts";
import { clamp, flow, soft, type Key } from "./track.ts";
export type Sling = { role: "pull" | "fly"; t: number; cross: number; way: number; heavy: boolean; laid?: boolean };
type Mark = readonly [number, number, Pose];
type Pull = { turn: readonly [number, number]; before: readonly Mark[]; after: readonly Mark[]; end: number };
export const GATHER = 6, HAUL = 12;
const PULLS: readonly Pull[] = [
  {
    turn: [1, 4], end: 21,
    before: [
      [0, -6, k(-14, -30, -18, 6, 2, 8, 52, -6, ON, 0, -40, 0, 52, 0, 34, 2, 108)],
      [0, 0, k(-26, -46, -34, 12, -8, 16, 34, 10, ON, 0, -42, 0, 54, 0, 58, 2, 106)],
      [0.36, 0, k(-34, -56, -50, 12, -14, 30, 8, 66, ON, 0, -46, 0, 52, 0, 108, 2, 102)],
      [0.72, 0, k(-38, -60, -58, 8, -16, 38, -26, 84, ON, 0, -48, 0, 50, 0, 172, 2, 100)],
      [1, 2, k(-34, -58, -50, 4, -10, 28, -52, 62, ON, 0, -48, 0, 48, 0, 206, 2, 98)],
    ],
    after: [
      [1, 8, k(20, -44, 46, -16, 12, -14, 64, -18, ON, 0, -50, 0, 54, 0, -16, 2, 98)],
      [1, 12, k(12, -34, 28, -12, 6, -8, 52, -22, ON, 0, -46, 0, 46, 0, -6, 1, 90)],
    ],
  },
  {
    turn: [0, 2], end: 23,
    before: [
      [0, -6, k(-10, -28, -10, 4, 0, 4, 62, -6, 74, -14, -44, 0, 56, 0, 0, 1)],
      [0, 0, k(-26, -46, -34, 14, -20, 14, 6, -28, 34, -36, -44, 0, 58, 0, 0, 2)],
    ],
    after: [
      [0.38, 1, k(20, -54, 54, -8, 16, -22, 14, 34, 34, 38, -56, 0, 46, 0, 0, 2)],
      [0.8, 0, k(22, -54, 74, -22, 12, -36, 48, -6, 58, 2, -56, 0, 48, 0, 0, 2)],
      [1, 5, k(28, -50, 90, -30, 0, -52, 58, -66, 68, -60, -56, 0, 54, 0, 0, 2)],
      [1, 14, k(18, -40, 66, -22, -6, -28, 40, -66, 54, -56, -54, 0, 52, 0, 0, 2)],
    ],
  },
  {
    turn: [1, 7], end: 19,
    before: [
      [0, -6, k(-10, -34, -12, 6, 0, 8, 70, 4, 78, -6, -34, 0, 56, 0, 0, 1)],
      [0, 0, k(-26, -62, -40, 22, -10, 20, 40, -8, 50, -14, -24, 0, 58, 26, 0, 2)],
      [0, 4.5, k(-30, -80, -66, 30, 0, 30, 44, 24, 54, 18, -14, 0, 64, 86, 0, 2)],
      [0, 7.5, k(-34, -84, -80, 32, 0, 34, 30, 60, 42, 54, 4, 92, -4, 112, 0, 2)],
      [0, 11, k(-22, -76, -44, 30, 0, 14, 40, 10, 50, 10, -20, 14, 30, 30, 0, 2)],
      [0, 15, k(-10, -62, -14, 26, 0, -6, 50, -30, 62, -20, -34, 0, 40, 0, 0, 4)],
    ],
    after: [
      [1, 11, k(-2, -58, 30, 18, 6, -6, 46, -38, 62, -22, -42, 0, 36, 0, 0, 4)],
    ],
  },
  {
    turn: [1, 0], end: 20,
    before: [
      [0, -6, k(-8, -22, -6, -4, 4, 8, 84, 6, 30, -20, -36, 0, 48, 0, 0, 4)],
      [0, 0, k(-14, -40, -20, -2, -10, 14, 60, 22, -30, -44, -46, 0, 50, 0, 0, 2)],
      [0.4, 0, k(0, -58, -6, -4, -16, 20, 58, 72, -48, -46, -60, 0, 44, 0, 0, 2)],
      [0.86, 0, k(4, -62, -14, -2, 6, 34, 2, 92, -54, -48, -62, 0, 44, 0, 0, 2)],
    ],
    after: [
      [1, 5, k(6, -56, 18, -10, -14, -6, 92, 0, -50, -50, -46, 0, 62, 0, 0, 2)],
      [1, 11, k(4, -42, 10, -8, -10, 4, 84, -22, -44, -60, -42, 0, 54, 0, 0, 4)],
    ],
  },
];
const EASY: readonly Mark[] = [
  [0.38, 1, k(14, -36, 24, -8, 16, -10, 14, 34, 34, 38, -50, 0, 42, 0, 0, 2)],
  [0.8, 0, k(16, -34, 40, -18, 12, -18, 48, -6, 58, 2, -50, 0, 44, 0, 0, 2)],
  [1, 5, k(20, -32, 46, -14, 0, -24, 62, -50, 72, -42, -50, 0, 48, 0, 0, 2)],
  [1, 14, k(12, -24, 28, -6, -6, -8, 52, -44, 62, -36, -48, 0, 46, 0, 0, 2)],
];
type Flight = { limp: number; trail: number; flops?: boolean; snatch: Pose; lift: Pose; over: Pose; plunge: Pose; open: Pose };
const FLIGHTS: readonly Flight[] = [
  {
    limp: 0.24, trail: 1, snatch: k(10, -6, 36, -10, -14, 24, 98, 14, 14, -58, -34, 6, -60, 18, 20, 3), lift: k(4, 4, 74, -16, -12, 30, 98, 4, 26, -66, -64, 56, -86, 76, 10, 3),
    over: k(0, 4, 100, 18, 8, 6, 44, -84, 66, -52, -40, 92, -66, 112, -40, 3), plunge: k(0, -6, 180, 26, 10, 20, -52, -70, 14, -88, 10, 172, -18, 160, -120, 3), open: k(0, -46, 240, 4, 0, 34, -88, 6, -20, -66, 84, 96, 66, 122, -160, 3),
  },
  {
    limp: 0.3, trail: 0.7, flops: true, snatch: k(8, -10, 28, 10, -10, 18, 98, 8, 40, -40, -36, 4, -54, 12, 0, 3), lift: k(8, -4, 52, 20, -14, 24, 99, 8, 58, -46, -46, 10, -66, 26, 0, 3),
    over: k(4, -4, 74, 22, 8, 12, 88, -36, 72, -50, -44, 26, -66, 46, 0, 3), plunge: k(0, -26, 98, -8, 6, 26, 98, -12, 86, -36, -66, 40, -84, 62, 0, 3), open: k(0, -62, 92, -20, 0, 6, 78, 10, 62, -18, -80, 52, -88, 74, 0, 3),
  },
  {
    limp: 0.16, trail: 0.2, snatch: k(12, -4, 46, -14, -16, 30, 99, 16, -20, -50, -44, 14, -72, 30, 0, 3), lift: k(4, 6, 86, -10, -16, 34, 99, 4, -70, -20, -76, 72, -92, 96, 0, 3),
    over: k(0, 6, 118, 60, 0, -24, 40, -64, 50, -56, 10, 74, -6, 84, 0, 3), plunge: k(0, 0, 214, 70, 0, -34, 30, -50, 44, -40, 34, 118, 18, 132, 0, 3), open: k(0, -40, 262, 30, 0, 10, -60, 30, 30, 40, 80, 70, 60, 92, 0, 3),
  },
  {
    limp: 0.34, trail: 0, snatch: k(8, -2, 26, -14, -10, 34, 99, 22, -30, -80, -26, 2, -44, 10, 0, 3), lift: k(2, 4, 68, -10, -6, 40, 99, 8, -20, -88, -62, 44, -76, 60, 0, 3),
    over: k(0, 6, 96, -6, 0, 24, 36, -92, 10, -94, -84, 92, -92, 104, 0, 3), plunge: k(0, 0, 176, -8, 0, 30, -40, -86, -6, -96, -2, 192, -14, 188, 0, 3), open: k(0, -40, 246, -10, 0, 44, -92, 10, -50, -60, 92, 112, 84, 126, 0, 3),
  },
];
const at = ([share, more]: readonly [number, number, ...unknown[]], cross: number): number => share * cross + more;
const pivoted = (p: Pose): Pose => { const q = behind(p); for (const [n, f] of [[X.nfx, X.ffx], [X.nfy, X.ffy], [X.nfz, X.ffz]] as const) [q[n], q[f]] = [q[f], q[n]]; return q; };
const AHEAD = PULLS.map((p) => p.before.map((m): Mark => [m[0], m[1], pivoted(m[2])]));
export const turnsAt = (ch: number, cross: number) => at(PULLS[ch].turn, cross);
export const endsAt = (ch: number, cross: number) => cross + PULLS[ch].end;
const STRAINED = AHEAD.map(([ready]): readonly Mark[] => {
  const p = pivoted(ready[2]), towed = plus(p, { px: p[X.px] + 24, py: p[X.py] + 8, lean: p[X.lean] + 30, bend: p[X.bend] - 6, hd: p[X.hd] - 14, nhx: 98, nhy: 6 }), braced = plus(p, { px: p[X.px] - 12, py: p[X.py] - 14, lean: p[X.lean] - 16, bend: p[X.bend] + 10, hd: p[X.hd] + 8, nhx: 94, nhy: 2 }); return [[0, -HAUL, pivoted(towed)], [0, -5, pivoted(braced)]];
});
export const pulling = (ch: number, { t, cross, heavy }: Sling, idle: Pose): Pose => { const p = flow([...[...(heavy ? [...STRAINED[ch], ...AHEAD[ch].slice(1)] : AHEAD[ch]), ...(ch === 1 && !heavy ? EASY : PULLS[ch].after)].map((m): Key => [at(m, cross), m[2]]), [endsAt(ch, cross), idle]], t, 0.5); return t < turnsAt(ch, cross) ? pivoted(p) : p; };
const cruise = (t: number, T: number, e: number): number => { const v = 1 / (T - e); return t <= 0 ? 0 : t >= T ? 1 : t < e ? (v * t * t) / (2 * e) : t > T - e ? 1 - (v * (T - t) ** 2) / (2 * e) : v * (t - e / 2); };
export const vaulting = ({ t, cross, laid }: Sling, end: number): number => (end - cross > 12 && !laid ? Math.PI * 2 * cruise(t - cross * 0.4, Math.max(16, end - 2 - cross * 0.4), 4) : 0);
const SEIZED: readonly Key[] = [[-HAUL, k(-6, -10, -6, 8, 14, -6, 46, -20, 60, -44, -34, 0, 38, 0, 0, 3)], [-HAUL + 3, k(-4, -10, -2, 6, 26, 6, 98, 10, 58, -46, -34, 0, 38, 0, 0, 3)], [-6, k(2, -12, 20, -8, 6, 24, 99, 10, 44, -52, -34, 0, 36, 0, 0, 3)], [-2.5, k(12, -10, 34, -8, -10, 26, 99, 8, 36, -52, -42, 3, 20, 0, 0, 3)]];
const ROUSED = FLIGHTS.map(({ snatch, lift }): readonly [Pose, Pose, Pose] => [plus(snatch, { lean: -66, bend: 22, hd: 24, nhx: 88, nhy: 44, fhx: 30, fhy: 20, nfx: 72, nfy: 46, ffx: 86, ffy: 62 }), plus(snatch, { lean: -30, bend: 20, hd: 28, nhx: 99, nhy: 22, fhx: 24, fhy: -52, nfx: 48, nfy: 14, ffx: 22, ffy: 24 }), plus(lift, { lean: 62, nfx: -38, nfy: 26, ffx: -60, ffy: 46 })]);
export const flying = (ch: number, { t, cross, heavy, laid }: Sling, end: number): { pose: Pose; limp: number; yaw: number } => {
  const { limp, trail, flops, snatch, lift, over, plunge, open } = FLIGHTS[ch], lie = lieOf(ch, "yank", true), rest = end - cross, round = rest > 12 && !flops, face = FALLS[ch].face, tail: Key[] = flops ? [[cross + rest * 0.5, plunge], [cross + rest * 0.85, open], [end, face.pose]] : round ? [[cross + rest * 0.44, plunge], [cross + rest * 0.8, open], [end, plus(lie.pose, { lean: lie.pose[X.lean] + 360 })]] : [[end, face.pose]];
  const [drawn, sat, tipped] = ROUSED[ch], ks: Key[] = laid ? [[0, drawn], [Math.min(6, cross * 0.45), sat], [cross, tipped], ...tail] : [...(heavy ? SEIZED : []), [0, snatch], [cross * 0.4, lift], [cross * 0.95, over], ...tail], pose = flow(ks, t, 0.4 + trail), late = flow(ks, t - trail * 2.4, 0); for (const c of [X.nfx, X.nfy, X.ffx, X.ffy]) pose[c] += (late[c] - pose[c]) * soft((end - t) / 6);
  return { pose, limp: limp * soft((t - 2) / 5), yaw: 34 + ((round ? lie.yaw : face.yaw) - 34) * soft((clamp(t / end) - 0.5) / 0.5) };
};
