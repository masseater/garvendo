import { BUILD } from "../sculpt/rest.ts";
import { SPINS } from "../tuning.ts";
import { BOOKS, k, X, type Pose } from "./pose.ts";
import { FRAMES } from "./rig.ts";
import { clamp, flow, soft, type Key, type Step } from "./track.ts";
type Turn = { beats: readonly number[]; r: number; high: number; lead: number; drag: number; hold: readonly Key[]; after: readonly Key[] };
const TURNS: Turn[] = [
  {
    beats: [0, 8, 15, 21, 26, 31, 36, 41], r: 27, high: 10, lead: 11, drag: 26,
    hold: [[-5, k(-6, -18, -2, 2, 6, 4, 54, 2, 60, -18, -34, 0, 44, 0, 100, 1, 92)], [0, k(-14, -26, -12, 5, 0, 10, 60, -4, 66, -14, -30, 0, 42, 0, 86, 2, 92)], [12, k(-22, -32, -19, 10, 0, 16, 76, 0, 80, -6, 0, 0, 0, 0, 72, 2, 92)], [28, k(-24, -28, -26, 12, 0, 20, 88, 8, 92, 4, 0, 0, 0, 0, 62, 2, 92)], [38, k(4, -18, 2, -6, 10, 6, 90, 46, 92, 40, -53, 0, 48, 0, 44, 2, 92)], [44, k(20, -30, 46, -20, 20, -16, 72, -32, 84, -26, -53, 0, 48, 0, -14, 2, 92)]],
    after: [[5, k(22, -38, 54, -18, 18, -22, 62, -44, 76, -38, -53, 0, 48, 0, -18, 2, 92)], [15, k(10, -20, 28, -10, 8, -6, 48, -36, 62, -34, -50, 0, 46, 0, 0, 1, 86)]],
  },
  {
    beats: [0, 9, 17, 24, 30, 36, 41.5, 46.5, 51], r: 36, high: 13, lead: 12, drag: 24,
    hold: [[-5, k(-4, -21, 14, -8, 0, -6, 62, -20, 70, -12, -36, 0, 46, 0, 0, 1)], [0, k(-12, -28, -6, 4, 0, 8, 72, -32, 78, -26, -32, 0, 44, 0, 0, 2)], [14, k(-26, -36, -18, 9, 0, 16, 84, -28, 88, -22, 0, 0, 0, 0, 0, 2)], [34, k(-28, -32, -27, 12, 0, 22, 92, -12, 94, -8, 0, 0, 0, 0, 0, 2)], [48, k(4, -17, 0, -6, 8, 8, 84, 58, 88, 54, -52, 0, 54, 0, 0, 2)], [54, k(21, -32, 52, -20, 16, -24, 66, -26, 80, -20, -52, 0, 54, 0, 0, 2)]],
    after: [[6, k(24, -42, 62, -18, 14, -30, 56, -42, 70, -36, -52, 0, 54, 0, 0, 2)], [17, k(12, -23, 34, -14, 6, -16, 48, -44, 60, -34, -50, 0, 50, 0, 0, 1)]],
  },
  {
    beats: [0, 6, 11, 16, 20.5, 25, 29], r: 21, high: 9, lead: 13, drag: 30,
    hold: [[-5, k(-14, -26, -8, 4, 0, 6, 62, 8, 70, 0, -34, 0, 46, 0, 0, 1)], [0, k(-24, -32, -22, 7, 0, 14, 78, 6, 84, 2, -30, 0, 42, 0, 0, 2)], [10, k(-36, -40, -40, 12, 0, 26, 90, 16, 94, 14, 0, 0, 0, 0, 0, 2)], [26, k(-4, -20, -6, -4, 10, 10, 88, 54, 92, 50, -56, 0, 46, 0, 0, 2)], [32, k(20, -36, 52, -20, 20, -22, 72, -34, 82, -28, -56, 0, 46, 0, 0, 2)]],
    after: [[4, k(24, -44, 62, -18, 18, -28, 62, -46, 72, -40, -56, 0, 46, 0, 0, 2)], [13, k(8, -23, 32, -12, 6, -12, 46, -36, 56, -24, -54, 0, 44, 0, 0, 1)]],
  },
  {
    beats: [0, 5, 10], r: 24, high: 8, lead: 10, drag: 0,
    hold: [[-4, k(-6, -18, 6, -10, 0, 0, 62, 10, 70, 0, -40, 0, 44, 0, 0, 4)], [2, k(-2, -30, 14, -14, -8, -6, 42, 28, 52, 18, -36, 0, 42, 0, 0, 4)], [9, k(-6, -38, 28, -10, 0, -12, 16, 30, 30, 22, -40, 0, 44, 0, 0, 4)], [16, k(2, -20, 30, -18, 0, -14, 30, 38, 42, 30, -40, 0, 44, 0, 0, 2)], [22, k(8, -10, 38, -24, 0, -20, 64, 22, 72, 14, -40, 0, 44, 0, 0, 2)], [28, k(12, -22, 66, -28, 0, -36, 74, -34, 82, -40, -44, 0, 54, 0, 0, 2)], [32, k(8, -27, 84, -28, 0, -50, 58, -72, 66, -76, -58, 0, 52, 0, 0, 2)]],
    after: [[6, k(8, -28, 80, -26, 0, -46, 50, -72, 56, -74, -58, 0, 52, 0, 0, 2)], [16, k(2, -16, 42, -18, 0, -18, 42, -46, 46, -40, -54, 0, 46, 0, 0, 4)]],
  },
];
const angle = (ch: number, t: number): number => { const { t: T, turn, over } = SPINS[ch]; return over ? Math.PI * soft(t / 9) : (turn / 16) * Math.PI * clamp(t / T) ** 2; };
type Spot = { from: number; to: number; r: number; w: number };
type Plan = readonly [Spot[], Spot[]];
const wide = (ch: number, far: number) => (far ? -1 : 1) * (BUILD[ch].hw + 6), PLANS: (Plan | undefined)[] = [];
const plan = (ch: number): Plan => {
  const old = PLANS[ch]; if (old) return old; const { beats, r, hold } = TURNS[ch], T = SPINS[ch].t, L = (FRAMES[ch].thigh + FRAMES[ch].shin) / 100, n = beats.length - 1, end = hold.at(-1)![1], start = hold.find(([t]) => t >= 0)![1], polar = (p: Pose, far: number, at: number): { r: number; w: number } => { const x = p[far ? X.ffx : X.nfx] * L, z = wide(ch, far); return { r: Math.hypot(x, z), w: Math.atan2(z, x) + at }; };
  const made = [0, 1].map((far) => {
    const mine = beats.slice(0, n).map((_, i) => i).filter((i) => ((n - 1 - i) % 2 === 0) === (far === 1)), list: Spot[] = [{ from: -99, to: beats[mine[0]], ...polar(start, far, 0) }];
    mine.forEach((i, q) => { const from = beats[i] + (beats[i + 1] - beats[i]) * 0.76, last = q === mine.length - 1, to = last ? 999 : beats[mine[q + 1]], spot = last ? polar(end, far, angle(ch, T)) : { r, w: (far ? -1.35 : 1.35) + (angle(ch, from) + angle(ch, to)) / 2 }, was = list.at(-1)!.w; while (spot.w < was - 0.5) spot.w += Math.PI * 2; list.push({ from, to, ...spot }); }); return list;
  }) as unknown as Plan; PLANS[ch] = made; return made;
};
const foot = (ch: number, far: 0 | 1, t: number): { x: number; y: number; z: number } => {
  const list = plan(ch)[far], i = Math.max(0, list.findLastIndex((s) => s.from <= t)), a = list[i], b = list[i + 1], turned = angle(ch, t), at = (r: number, w: number, y: number) => ({ x: Math.cos(w - turned) * r, y, z: Math.sin(w - turned) * r }); if (t <= a.to || !b) return at(a.r, a.w, 0); const u = (t - a.to) / (b.from - a.to); return at(a.r + (b.r - a.r) * soft(u), a.w + (b.w - a.w) * soft(u), TURNS[ch].high * Math.sin(Math.PI * u ** 0.85));
};
export const whirling = (ch: number, t: number): { pose: Pose; n: Step; f: Step; yaw: number } => {
  const { beats, hold, lead, drag } = TURNS[ch], { t: T, over } = SPINS[ch], L = (FRAMES[ch].thigh + FRAMES[ch].shin) / 100, p = flow([[-10, BOOKS[ch].acts["4T"].K], ...hold], t, 0.4), v = soft(t / (T * 0.7)), open = soft((t - T + 5) / 5);
  for (let i = 1; i < beats.length; i++) { const d = t - (beats[i - 1] + (beats[i] - beats[i - 1]) * 0.76); if (d >= 0) p[X.py] -= 6 * d * Math.exp(1 - d / 1.4) / 1.4; p[X.py] += 2.4 * Math.exp(-(((t - (beats[i - 1] + beats[i]) / 2) / 2) ** 2)); }
  if (over) { p[X.hip] = -lead * Math.sin(Math.PI * clamp(t / 12)); p[X.tw] += lead * 0.6 * Math.sin(Math.PI * clamp(t / 10)); } else { const s = v * (1 - open) - 0.7 * open * soft((T + 1 - t) / 1); p[X.hip] = -lead * v * (1 - open); p[X.tw] = p[X.tw] * open + 4 * v * (1 - open) - 6 * open; p[X.nhz] = -drag * s * 1.3; p[X.fhz] = -drag * s * 1.3; p[X.wz] = -24 * v * (1 - open); p[X.side] = 5 * Math.sin((angle(ch, t) + 0.6) * 2) * v * (1 - open); }
  const n = foot(ch, 0, t), f = foot(ch, 1, t); p[X.nfx] = n.x / L; p[X.nfy] = n.y / L; p[X.nfz] = (n.z - wide(ch, 0)) / L; p[X.ffx] = f.x / L; p[X.ffy] = f.y / L; p[X.ffz] = (f.z - wide(ch, 1)) / L;
  const free = t >= 0 && t < T - 1; return { pose: p, n: { x: p[X.nfx], y: p[X.nfy], free, due: 0 }, f: { x: p[X.ffx], y: p[X.ffy], free, due: 0 }, yaw: 34 * (1 - soft((t + 10) / 10)) };
};
export const unwound = (ch: number, idle: Pose, t: number): Pose => flow([[0, TURNS[ch].hold.at(-1)![1]], ...TURNS[ch].after, [TURNS[ch].after.at(-1)![0] + 9, idle]], t, -0.8);
export const slung = (t: number, over: boolean): Pose => flow([[-10, k(8, -8, 18, -10, 0, -12, 24, -44, 30, -40, -30, 0, 26, 0, 0, 3)], [-3, k(22, -16, 34, -16, 0, 4, 30, -34, 36, -30, -36, 0, 22, 0, 0, 3)], [7, k(18, -20, 52, -18, 0, 26, ...(over ? [14, 40, 20, 52] : [-20, -40, -10, -50]) as [number, number, number, number], -62, 14, -44, 26, 0, 3)], [18, k(0, -20, 82, -8, 0, 44, ...(over ? [-22, 88, -8, 92] : [-80, 20, -72, -10]) as [number, number, number, number], -96, 70, -86, 88, 0, 3)]], t, 0);
