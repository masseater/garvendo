import { HOISTS } from "../tuning.ts";
import { k, mix, ON, plus, X, type Pose } from "./pose.ts";
import { arc, clamp, flow, soft, type Key, type Step } from "./track.ts";
export type Throw = { grip: "tip" | "hands" | "noose"; hang: "mid" | "neck" | "pelvis"; span?: number; knee?: boolean; me: readonly Key[]; foe: readonly Key[]; end: Pose; land: Pose; after?: readonly Key[]; yaw?: number };
export const PEAK = 15, SLAM = 20;
const HEFT = [1.22, 1.2, 1.05, 1.22], DIP = [9, 14, 3, 9], TREMOR = [1.6, 3.4, 0.6, 1.6];
const flung = k(0, 0, -87, 4, 0, 40, -50, 22, 30, 34, 78, 30, 88, 20, 176, 3), over = plus(flung, { lean: 273 }), jack = k(0, 0, -86, -44, 0, 10, -60, -30, -30, -52, 58, 34, 72, 20, 0, 3);
const limpUp: Key[] = [[4, k(6, -8, 18, -14, 0, -10, 44, -26, 54, -14, -34, 0, 26, 0, 0, 3)], [8, k(4, -3, -14, -12, 0, 6, 34, -40, 48, -44, -20, 10, 26, 14, 0, 3)], [12, k(0, 0, -78, -18, 0, 34, -20, -70, 4, -76, 50, 20, 64, 8, 0, 3)], [15, k(0, 0, -96, -30, 0, 44, -46, -72, -20, -80, 60, -4, 74, -22, 0, 3)]];
export const THROWS: Record<string, Throw> = {
  "0T": {
    grip: "tip", hang: "mid", end: k(28, -36, 60, -22, 16, -36, 68, -46, ON, 0, -56, 0, 72, 0, 317, 2, 90), land: over,
    me: [[3, k(-6, -28, 26, -12, 16, 0, 4, -46, 82, 4, -46, 0, 46, 0, 248, 1, 54)], [6, k(-19, -30, 26, -10, 10, 4, 40, -46, ON, 0, -40, 0, 44, 0, 368, 1, 92)], [9, k(-26, -36, 16, -6, 4, 6, 40, -34, ON, 0, -44, 0, 48, 0, 376, 1, 92)], [11.6, k(-22, -40, 6, 2, -2, 14, 38, -16, ON, 0, -48, 0, 48, 0, 386, 2, 90)], [13.4, k(-10, -18, -14, 12, -7, 22, 22, 28, ON, 0, -46, 0, 46, 0, 416, 2, 84)], [15, k(-14, -9, -28, 16, -12, 28, 4, 56, ON, 0, -44, 0, 44, 0, 450, 2, 82)]],
    after: [[3, k(27, -35, 58, -20, 16, -34, 66, -44, ON, 0, -56, 0, 72, 0, 319, 2, 90)], [9, k(6, -26, 20, -8, -8, -8, 34, -20, ON, 0, -58, 0, 58, 0, 356, 1, 90)], [16, k(-4, -5, -8, 6, -8, 6, 40, -16, ON, 0, -36, 0, 30, 0, 450, 1, 52)], [26, k(-4, -4, -5, 4, -6, 0, 40, -17, ON, 0, -36, 0, 30, 0, 450, 1, 52)]],
    foe: [[4, k(6, -10, 28, -14, 0, -14, 44, -36, 54, -28, -36, 0, 26, 0, 0, 3)], [8, k(4, -3, 58, -26, 0, -6, 30, -62, 44, -52, -34, 12, 14, 12, 0, 3)], [12, k(0, 0, 104, -34, 0, 24, 14, -76, 30, -68, -60, 34, -40, 22, 0, 3)], [15, k(0, 0, 138, -40, 0, 34, 0, -86, 18, -80, -44, 44, -24, 26, 0, 3)]],
  },
  "1T": {
    grip: "hands", hang: "mid", span: 10, end: k(26, -38, 78, -24, 12, -48, 60, -76, 70, -64, -56, 0, 70, 0, 0, 2), land: flung,
    foe: [[4, k(4, -5, 4, -8, 0, 12, 40, 40, 56, 34, -30, 0, 26, 0, 0, 3)], [7, k(12, -6, 44, -34, 0, 6, 80, -6, 86, 2, -26, 0, 6, 4, 0, 3)], [9.4, k(5, -3, 6, -24, 0, -8, 62, -28, 68, -22, -26, 8, 16, 8, 0, 3)], [13, k(0, 0, -64, -18, 0, 32, -20, -70, 4, -76, 46, 20, 60, 8, 0, 3)], [15, limpUp[3][1]]],
    me: [[4, k(-6, -24, 50, -16, -12, -22, 52, -44, 60, -26, -34, 0, 44, 0, 0, 2)], [7, k(18, -36, 60, -20, 14, -28, 44, -56, 58, -46, -60, 0, 50, 0, 0, 1)], [9.6, k(-8, -40, 38, -6, -6, -8, 48, -48, 56, -36, -42, 0, 50, 0, 0, 2)], [12.8, k(-2, -14, -4, 6, -2, 6, 32, 34, 46, 40, -44, 0, 42, 0, 0, 2)], [14.2, k(0, -8, -16, 15, -2, 11, 4, 78, 26, 82, -42, 0, 40, 0, 0, 2)], [15, k(-4, -7, -26, 20, -5, 14, -10, 84, 16, 89, -42, 0, 38, 0, 0, 2)]],
    after: [[4, k(24, -34, 70, -22, 10, -42, 56, -72, 66, -62, -56, 0, 68, 0, 0, 2)], [9, k(10, -16, 26, -12, -4, -18, -10, -60, 50, -56, -58, 0, 60, 30, 0, 2)], [13, k(22, -28, 38, -20, -10, -30, -42, -36, 38, -44, -64, 0, 68, 0, 0, 2)], [21, k(6, -14, 4, -4, -4, 6, 40, -8, 36, -26, -56, 0, 60, 0, 0, 1)], [25, k(5, -13, 5, -6, 2, -4, 32, -26, 46, -6, -54, 0, 58, 0, 0, 1)], [30, k(4, -13, 4, -4, -4, 0, 42, -8, 34, -24, -54, 0, 58, 0, 0, 1)]],
  },
  "16C": {
    grip: "hands", hang: "mid", span: 17, knee: true, end: k(6, -38, 34, -22, 0, -36, 40, -34, 52, -36, -44, 0, 52, 0, 0, 2), land: jack, foe: limpUp,
    me: [[4, k(-4, -26, 46, -12, 0, -20, 50, -44, 58, -38, -36, 0, 46, 0, 0, 2)], [8, k(-12, -31, 38, -4, 0, -8, 48, -40, 56, -34, -34, 0, 42, 0, 0, 2)], [11.5, k(0, -8, -4, 8, 0, 4, 32, 44, 48, 48, -34, 0, 36, 0, 0, 2)], [13, k(2, 0, -14, 14, 0, 10, 20, 74, 40, 78, -32, 0, 32, 0, 0, 2)], [15, k(-2, 3, -22, 18, 0, 12, 14, 80, 34, 84, -30, 5, 30, 0, 0, 2)]],
  },
  "1SP": {
    grip: "hands", hang: "mid", span: 12, end: k(28, -44, 86, -28, 0, -58, 68, -70, 76, -62, -60, 0, 74, 0, 0, 2), land: flung, foe: limpUp,
    after: [[4, k(26, -40, 78, -26, 0, -50, 64, -68, 72, -60, -60, 0, 74, 0, 0, 2)], [11, k(-4, -20, 14, -8, 0, -10, -34, -50, 54, -44, -56, 0, 50, 0, 0, 2)], [18, k(-14, -8, -20, 16, 0, 26, -70, 6, 74, 2, -54, 0, 44, 0, 0, 2)], [28, k(-14, -10, -16, 13, 0, 20, -68, -2, 72, -6, -54, 0, 44, 0, 0, 2)]],
    me: [[4, k(-16, -30, 46, -16, 0, -10, 58, -54, 66, -44, -40, 0, 48, 0, 0, 2)], [8, k(-26, -36, 38, -6, 0, -4, 56, -48, 58, -40, -36, 0, 42, 0, 0, 2)], [11.5, k(0, -8, -6, 10, 0, 6, 26, 50, 46, 54, -34, 0, 34, 0, 0, 2)], [13, k(3, 3, -18, 18, 0, 14, -4, 84, 24, 88, -30, 5, 30, 0, 0, 2)], [15, k(-2, 6, -30, 25, 0, 18, -16, 86, 12, 92, -28, 9, 28, 4, 0, 2)]],
  },
  "2T": {
    grip: "hands", hang: "pelvis", end: k(26, -40, 72, -24, 12, -42, 64, -70, 70, -76, -54, 0, 70, 0, 0, 2), land: over,
    after: [[3, k(24, -40, 68, -22, 12, -40, 60, -70, 66, -76, -54, 0, 68, 0, 0, 2)], [9, k(-14, -46, 30, -18, 22, -20, -46, -20, 50, -86, -62, 0, 52, 0, 0, 4)], [18, k(-14, -48, 26, -16, 24, -10, -50, -14, 48, -84, -62, 0, 52, 0, 0, 4)], [24, k(-12, -44, 24, -14, 18, -10, -40, -20, 46, -70, -58, 0, 50, 0, 0, 4)]],
    me: [[4, k(12, -30, 54, -20, 0, -28, 72, -20, 78, -36, -42, 0, 52, 0, 0, 1)], [8, k(0, -34, 40, -10, -4, -10, 66, 2, 74, -8, -36, 0, 46, 0, 0, 2)], [11.5, k(4, -10, 0, 4, -10, 12, 30, 66, 46, 66, -34, 0, 38, 0, 0, 2)], [13, k(2, -2, -16, 12, -18, 24, -14, 84, 6, 90, -32, 0, 32, 0, 0, 2)], [15, k(-3, 1, -28, 18, -22, 32, -38, 80, -18, 90, -30, 5, 28, 0, 0, 2)]],
    foe: [[4, k(4, -9, 22, -14, 0, 4, 58, 26, 70, 20, -32, 0, 30, 0, 0, 3)], [8, k(2, -4, 68, -20, 0, 4, 78, -16, 84, -8, -46, 14, -10, 10, 0, 3)], [12, k(0, 0, 124, -20, 0, 16, 10, -78, 30, -72, -40, 66, -20, 56, 0, 3)], [15, k(0, 0, 164, -14, 0, 24, -10, -86, 10, -82, 10, 92, -14, 84, 0, 3)]],
  },
  "3T": {
    grip: "noose", hang: "neck", end: k(24, -38, 66, -30, 0, -34, 72, -70, 82, -62, -54, 0, 68, 0, 0, 2), land: flung, yaw: 138,
    after: [[4, k(18, -34, 54, -26, 0, -26, 66, -60, 76, -52, -52, 0, 64, 0, 0, 2)], [12, k(-6, -10, -8, 0, 0, 10, 44, 24, 30, 6, -34, 0, 30, 0, 0, 4)], [19, k(-14, -8, -16, -4, 0, 18, 26, 34, 14, 16, -36, 0, 28, 0, 0, 4)], [28, k(-13, -8, -14, -4, 0, 16, 28, 32, 16, 14, -36, 0, 28, 0, 0, 4)]],
    me: [[4, k(-2, -14, 4, -10, 0, 0, 68, 40, 84, 34, -38, 0, 38, 0, 0, 4)], [8, k(-5, -18, -8, -6, 0, 10, 72, 48, 88, 44, -42, 0, 42, 0, 0, 2)], [12, k(-14, -20, -22, 2, 0, 22, 58, 82, 74, 78, -46, 0, 46, 0, 0, 2)], [15, k(-18, -22, -32, 6, 0, 28, 54, 88, 70, 84, -48, 0, 48, 0, 0, 2)]],
    foe: [[4, k(0, -6, 8, -12, 0, -28, 16, 34, 20, 30, -22, 0, 22, 0, 0, 3)], [8, k(0, 0, 2, -8, 0, -36, 14, 34, 20, 32, -16, 18, 12, 16, 0, 3)], [10.5, k(0, 0, 4, -10, 0, -42, 14, 34, 20, 32, -34, 34, 26, 14, 0, 3)], [12.8, k(0, 0, -4, -8, 0, -46, 14, 32, 20, 30, 30, 32, -28, 16, 0, 5)], [15, k(0, 0, 4, -10, 0, -44, 12, 32, 18, 30, -20, 8, 14, 0, 0, 5)]],
  },
};
const HANDS = [[X.nhx, X.nhy, X.nhz], [X.fhx, X.fhy, X.fhz]] as const, TURN: number[] = [X.lean, X.bend, X.hd];
export const beat = (t: number, foe: number, show = 0): number => { const { peak, slam } = HOISTS[foe], top = peak + show, end = slam + show; return t < peak ? (t * PEAK) / peak : t < top ? PEAK : t < end ? PEAK + ((t - top) * (SLAM - PEAK)) / (slam - peak) : SLAM + t - end; };
export const falling = (t: number) => clamp((t - PEAK) / (SLAM - PEAK));
const loaded = (t: number, p: number) => (t <= 4 || t >= 13 ? t : 4 + 9 * ((t - 4) / 9) ** p);
const plunge = (a: Pose, b: Pose, t: number, arms: boolean): Pose => {
  const u = falling(t), v = u * u, p = mix(a, b, v); p[X.e] = b[X.e]; p[X.py] = a[X.py] + (b[X.py] - a[X.py]) * u ** 2.6;
  if (arms) for (const c of HANDS) { const from = [a[c[0]], a[c[1]], a[c[2]]] as const, to = [b[c[0]], b[c[1]], b[c[2]]] as const; (from[1] < 0 || to[0] > 99 || from[0] > 99 ? arc([...from], [...to], v) : arc([...from], [...to], v, [80, 42, (from[2] + to[2]) / 2])).forEach((q, i) => { p[c[i]] = q; }); } else for (const c of TURN) p[c] = a[c] + (b[c] - a[c]) * clamp(u * 1.12) ** 1.25; return p;
};
export const heaving = (th: Throw, from: Pose, t: number, foe: number): Pose => { if (t >= PEAK) return plunge(th.me.at(-1)![1], th.end, t, true); const p = flow([[0, from], ...th.me], loaded(t, HEFT[foe]), 0.5); p[X.py] -= DIP[foe] * soft(1 - Math.abs(t - 9.5) / 4.8); const q = TREMOR[foe] * soft((t - 8) / 2.5) * Math.sin((t * HOISTS[foe].peak * Math.PI) / (PEAK * 2)); p[X.py] += q; p[X.nhy] -= q * 0.8; p[X.fhy] -= q * 0.8; p[X.lean] += q * 0.5; return p; };
export const hoisted = (th: Throw, from: Pose, t: number, foe: number): Pose => (t >= PEAK ? plunge(th.foe.at(-1)![1], th.land, t, false) : flow([[0, from], ...th.foe], loaded(t, HEFT[foe]), 0));
const WRITHE: readonly (readonly [number, number])[] = [[0.8, 0.9], [0.52, 1], [1.2, 1.15], [0.34, 0.4]], CHOKED = [1.5, 1.7, 1.5, 0.9], THRASH: readonly (readonly [number, number, number, number])[] = [[X.nfx, 24, 1, 0], [X.nfy, 15, 1, 1.3], [X.ffx, -22, 1, 0.5], [X.ffy, 15, 1, 4], [X.tw, 10, 0.5, 1], [X.side, 6, 0.5, 0], [X.hd, 11, 1, 2], [X.fhx, 12, 1.5, 0], [X.fhy, 16, 1.5, 1.2], [X.nhx, 9, 1.5, 2.6], [X.nhy, 12, 1.5, 4]];
const CLAW = [[X.nhx, 12, 4], [X.nhy, 27, -84], [X.fhx, -12, 14], [X.fhy, -27, -80]] as const;
export const writhing = (th: Throw, p: Pose, ch: number, t: number, n: number): Pose => { const noose = th.grip === "noose", [rate, mild] = WRITHE[ch], k = (noose ? CHOKED[ch] : mild) * soft((t - (noose ? 5 : 1.5)) / 3) * (1 - 0.5 * soft((t - (noose ? 11.5 : 10)) / (noose ? 3 : 5))) * (1 - soft((t - PEAK) / 1.6)), q = p.slice(); if (k > 0) for (const [c, a, m, o] of noose ? THRASH.slice(0, 6) : THRASH) q[c] += Math.sin(n * rate * m + o) * a * k;
  if (noose && t < SLAM) { const last = HOISTS[ch].peak - 7, claw = soft((t - 3) / 2) * (1 - soft((n - last) / 4)), dead = soft((n - last) / 5) * (1 - soft((t - PEAK - 2) / 2)), turn = Math.sin((n * Math.PI) / 5), swap = Math.sign(turn) * Math.abs(turn) ** 0.6; for (const [c, a, to] of CLAW) q[c] += a * swap * claw + (to - q[c]) * dead; } return q; };
export const letGo = ({ end, after }: Throw, idle: Pose, t: number): Pose => { if (!after) return flow([[0, end], [3, plus(end, { py: end[X.py] + 2 })], [10, mix(end, idle, 0.5)], [19, idle]], t, -1.1); const [at, last] = after.at(-1)!; return flow([[0, end], ...after, [at + 9, plus(idle, { w: idle[X.w] + Math.round((last[X.w] - idle[X.w]) / 360) * 360 })]], t, 0.6); };
export const AFTER = 36;
export const strut = ({ end, after }: Throw, idle: Pose, t: number): { n: Step; f: Step } => { const p = !after ? idle : t < 2 ? end : (after.find(([at]) => at > t + 1)?.[1] ?? idle), to = (x: number, y: number): Step => ({ x: p[x], y: p[y], free: p[y] > 4, due: 0 }); return { n: to(X.nfx, X.nfy), f: to(X.ffx, X.ffy) }; };
const tread = (p: Pose, due: number): { n: Step; f: Step } => ({ n: { x: p[X.nfx], y: 0, free: false, due }, f: { x: p[X.ffx], y: 0, free: false, due } });
export const footing = (th: Throw, idle: Pose, t: number): { n: Step; f: Step } => { if (t >= SLAM + 9) return tread(idle, 0); if (t >= PEAK) return tread(th.end, Math.max(0, SLAM - t)); const next = th.me.find(([at]) => at > t + 1) ?? th.me.at(-1)!; return tread(next[1], 0); };
