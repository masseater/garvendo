import { FALLS, lieOf } from "./fall.ts";
import { behind, k, ON, plus, X, type Pose } from "./pose.ts";
import { clamp, flow, soft, type Key } from "./track.ts";
export type Sling = { role: "pull" | "fly"; t: number; cross: number; way: number; heavy: boolean };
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
      [0.4, 0, k(-30, -80, -66, 30, 0, 30, 44, 24, 54, 18, -14, 0, 64, 86, 0, 2)],
      [0.86, 0, k(-34, -84, -88, 32, 0, 34, 30, 60, 42, 54, 4, 92, -4, 112, 0, 2)],
      [1, 2, k(-34, -80, -80, 34, 0, 20, 24, 56, 36, 48, 0, 86, -24, 104, 0, 2)],
      [1, 6, k(-10, -66, -4, 26, 0, -6, 50, -30, 62, -20, -30, 0, 36, 0, 0, 4)],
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
type Flight = { limp: number; snatch: Pose; lift: Pose; over: Pose; plunge: Pose; open: Pose };
const FLIGHTS: readonly Flight[] = [
  {
    limp: 0.24, snatch: k(10, -6, 36, -10, -14, 24, 98, 14, 14, -58, -34, 6, -60, 18, 20, 3), lift: k(4, 4, 74, -16, -12, 30, 98, 4, 26, -66, -64, 56, -86, 76, 10, 3),
    over: k(0, 4, 100, 18, 8, 6, 44, -84, 66, -52, -40, 92, -66, 112, -40, 3), plunge: k(0, -6, 180, 26, 10, 20, -52, -70, 14, -88, 10, 172, -18, 160, -120, 3), open: k(0, -46, 240, 4, 0, 34, -88, 6, -20, -66, 84, 96, 66, 122, -160, 3),
  },
  {
    limp: 0.3, snatch: k(8, -8, 32, 6, -10, 16, 98, 8, 40, -40, -36, 4, -54, 12, 0, 3), lift: k(4, 2, 66, 10, -14, 22, 98, 0, 52, -56, -58, 44, -76, 56, 0, 3),
    over: k(0, 0, 96, 34, 10, -4, 48, -80, 76, -40, -34, 74, -54, 90, 0, 3), plunge: k(0, -10, 168, 44, 14, 10, -34, -78, 40, -76, 26, 150, -8, 138, 0, 3), open: k(0, -50, 236, 18, 0, 30, -84, 14, 10, -70, 84, 84, 62, 104, 0, 3),
  },
  {
    limp: 0.16, snatch: k(12, -4, 46, -14, -16, 30, 99, 16, -20, -50, -44, 14, -72, 30, 0, 3), lift: k(4, 6, 86, -10, -16, 34, 99, 4, -70, -20, -76, 72, -92, 96, 0, 3),
    over: k(0, 6, 118, 60, 0, -24, 40, -64, 50, -56, 10, 74, -6, 84, 0, 3), plunge: k(0, 0, 214, 70, 0, -34, 30, -50, 44, -40, 34, 118, 18, 132, 0, 3), open: k(0, -40, 262, 30, 0, 10, -60, 30, 30, 40, 80, 70, 60, 92, 0, 3),
  },
  {
    limp: 0.34, snatch: k(8, -2, 26, -14, -10, 34, 99, 22, -30, -80, -26, 2, -44, 10, 0, 3), lift: k(2, 4, 68, -10, -6, 40, 99, 8, -20, -88, -62, 44, -76, 60, 0, 3),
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
export const pulling = (ch: number, { t, cross, heavy }: Sling, idle: Pose): Pose => { const p = flow([...[...(heavy ? [...STRAINED[ch], ...AHEAD[ch].slice(1)] : AHEAD[ch]), ...PULLS[ch].after].map((m): Key => [at(m, cross), m[2]]), [endsAt(ch, cross), idle]], t, 0.5); return t < turnsAt(ch, cross) ? pivoted(p) : p; };
const SEIZED: readonly Key[] = [[-HAUL, k(-6, -10, -6, 8, 14, -6, 46, -20, 60, -44, -34, 0, 38, 0, 0, 3)], [-HAUL + 3, k(-4, -10, -2, 6, 26, 6, 98, 10, 58, -46, -34, 0, 38, 0, 0, 3)], [-6, k(2, -12, 20, -8, 6, 24, 99, 10, 44, -52, -34, 0, 36, 0, 0, 3)], [-2.5, k(12, -10, 34, -8, -10, 26, 99, 8, 36, -52, -42, 3, 20, 0, 0, 3)]];
export const flying = (ch: number, { t, cross, heavy }: Sling, end: number): { pose: Pose; limp: number; yaw: number } => {
  const { limp, snatch, lift, over, plunge, open } = FLIGHTS[ch], lie = lieOf(ch, "yank", true), rest = end - cross, round = rest > 12, face = FALLS[ch].face, tail: Key[] = round ? [[cross + rest * 0.44, plunge], [cross + rest * 0.8, open], [end, plus(lie.pose, { lean: lie.pose[X.lean] + 360 })]] : [[end, face.pose]];
  return { pose: flow([...(heavy ? SEIZED : []), [0, snatch], [cross * 0.4, lift], [cross * 0.95, over], ...tail], t, 0.4), limp: limp * soft((t - 2) / 5), yaw: 34 + ((round ? lie.yaw : face.yaw) - 34) * soft((clamp(t / end) - 0.5) / 0.5) };
};
