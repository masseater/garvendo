import { S, type World } from "../sim/types.ts";
import { castOf } from "../sim/world.ts";
import { RULE, U } from "../tuning.ts";
import { BOOKS, k, mix, ON, X, type Pose } from "./pose.ts";
import { flow, soft, type Key } from "./track.ts";
const GLOATS: readonly (readonly Key[])[] = [
  [[9, k(12, -16, 24, -12, 12, -18, 58, -34, ON, 0, -34, 0, 36, 0, 34, 1, 72)], [15, k(-14, -12, -12, 10, -14, 4, 0, -16, ON, 0, -44, 0, 26, 0, 78, 1, 68)], [25, k(-4, -3, 2, 2, -4, -18, 28, 4, ON, 0, -30, 0, 24, 0, 90, 1, 68)]],
  [[9, k(12, -24, 32, -20, 10, -28, 52, -26, 74, 2, -46, 0, 64, 0, 0, 1)], [20, k(14, -14, 38, -24, -4, -38, 30, -62, 52, -56, -44, 0, 64, 0, 0, 2)]],
  [[11, k(0, -38, 38, -24, 0, -24, 40, -50, 56, -36, -50, 0, 44, 0, 0, 4)]],
  [[7, k(8, -7, 8, -10, 0, -6, 36, -30, -24, -56, -24, 0, 36, 0, 0, 0)], [16, k(2, -10, 40, 4, 0, -34, 20, 8, -34, -62, -20, 0, 34, 0, 0, 5)], [26, k(6, -6, 12, -8, 0, -12, 24, -6, -32, -66, -20, 0, 34, 0, 0, 0)]],
];
const TICS: readonly ((p: Pose, clock: number) => void)[] = [
  () => {},
  (p, c) => { const v = Math.sin(c * 0.17); p[X.bend] += v * 5; p[X.nhy] += v * 6; p[X.fhy] += v * 6; p[X.py] += v * 1.6; },
  (p, c) => { const v = Math.sin(c * 0.165), u = Math.sin(c * 0.165 + 0.9); p[X.px] += v * 16; p[X.side] += u * 6; p[X.tw] += u * 12; p[X.hip] += v * 8; p[X.hd] += u * 4; p[X.nhx] -= u * 8; p[X.fhx] += v * 8; },
  (p, c) => { p[X.side] += 7 + Math.sin(c * 0.05) * 3; p[X.hy] += 10; },
];
export const gloats = (w: World, i: number): number => { const o = w.p[1 - i]; return o.st === S.DOWN ? soft((o.t - 3) / 4) : o.st === S.RISE ? 1 - soft((o.t - 2) / 12) : 0; };
export const gloat = (w: World, i: number, idle: Pose, clock: number): Pose => {
  const u = gloats(w, i); if (u <= 0) return idle; const { ch } = w.p[i], o = w.p[1 - i], rest = BOOKS[ch].idle[0], p = flow([[2, rest], ...GLOATS[ch]], o.st === S.DOWN ? o.t : 99, 1.2); TICS[ch](p, clock); for (const c of [X.py, X.px, X.lean, X.bend, X.hd, X.nhy, X.nhx]) p[c] += (idle[c] - rest[c]) * 0.6;
  return mix(idle, p, u);
};
const TIGHT: readonly Pose[] = [
  k(-14, -12, -2, 2, -8, 0, 20, -50, ON, 0, -42, 0, 18, 0, 70, 1, 68), k(-10, -20, 8, -4, -6, -10, 26, -22, 34, 2, -50, 0, 30, 0, 0, 1),
  k(-8, -28, 12, -6, -6, -8, 24, -10, 32, 10, -46, 0, 28, 0, 0, 4), k(-14, -7, -8, -4, 0, 12, 22, -22, 42, -8, -40, 0, 14, 0, 0, 4),
];
export const crowded = (w: World, i: number, idle: Pose): Pose => {
  const f = w.p[i], o = w.p[1 - i], need = castOf(f).width + castOf(o).width + RULE.room, k = o.st === S.DOWN || o.st === S.RISE ? 0 : soft((need + 52 - Math.abs(o.x - f.x) / U) / 46) * soft((150 - o.y / U) / 60); if (k <= 0) return idle;
  const rest = BOOKS[f.ch].idle[0], to = TIGHT[f.ch]; return idle.map((v, c) => (c === X.e ? v : c === X.on ? (k > 0.5 ? to[c] : v) : v + (to[c] - rest[c]) * k));
};
