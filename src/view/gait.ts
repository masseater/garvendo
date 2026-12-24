import { clamp, soft, type Step } from "./track.ts";
export type Tread = { stride: number; cross: boolean; swing: number; lift: number; bob: number; hips: number; sway: number; run: readonly [number, boolean, number] };
export const TREADS: Tread[] = [
  { stride: 0.4, cross: false, swing: 0.7, lift: 9, bob: 1.1, hips: 9, sway: 3, run: [0.8, false, 14] },
  { stride: 0.56, cross: true, swing: 0.6, lift: 11, bob: 1.4, hips: 13, sway: 7, run: [0.72, true, 20] },
  { stride: 0.44, cross: false, swing: 0.8, lift: 11, bob: 1.3, hips: 9, sway: 3, run: [1, true, 26] },
  { stride: 0.62, cross: true, swing: 0.66, lift: 5, bob: 0.6, hips: 7, sway: 2, run: [0.9, true, 8] },
];
const AWAY: Partial<Tread>[] = [{}, { stride: 0.68, cross: false, swing: 0.5, lift: 13 }, {}, {}];
export const treadOf = (ch: number, away: boolean): Tread => (away ? { ...TREADS[ch], ...AWAY[ch] } : TREADS[ch]);
const STRETCH = 0.5;
export type Sole = { x: number; y: number; pitch: number; mode: 0 | 1 | 2; from: number; to: number; high: number; t: number; T: number; ox: number; oy: number; h: number; down: number };
const sole = (): Sole => ({ x: 0, y: 0, pitch: 0, mode: 0, from: 0, to: 0, high: 0, t: 0, T: 1, ox: 0, oy: 0, h: 0, down: 9 });
export type Pace = { v: number; walk: boolean; run: boolean; skid: number; tol: number; quick: number; lift: number; cut: boolean; half: number };
export class Feet {
  s: [Sole, Sole] = [sole(), sole()]; on = false; root = 0; face = 1; landed = 0; ch: number; L: number;
  constructor(ch: number, L: number) { this.ch = ch; this.L = L; }
  place(root: number, face: number, n: Step, f: Step) { [n, f].forEach((p, i) => { const s = (this.s[i] = sole()); s.x = root + (face * p.x * this.L) / 100; s.y = p.free ? (p.y * this.L) / 100 : 0; s.mode = p.free ? 2 : 0; }); this.root = root; this.face = face; this.on = true; }
  step(root: number, face: number, n: Step, f: Step, g: Pace) {
    if (!this.on || Math.abs(root - this.root) > 80) { this.place(root, face, n, f); return; }
    const { s, L } = this, k = L / 100, away = g.walk && g.v * face < 0, T = treadOf(this.ch, away), move = root - this.root, dir = Math.sign(g.v) || 1, reach = (g.run ? T.run[0] : T.stride) * L, plan = [n, f], pace = Math.max(0.6, Math.abs(g.v)), cross = g.run ? T.run[1] : T.cross, mid = (n.x + f.x) / 2; this.landed = 0; this.root = root; if (face !== this.face) this.face = face;
    const want = plan.map((p) => root + face * (g.walk || g.run ? (cross ? mid * 0.4 : p.x) * k : p.x * k) + (g.walk || g.run ? (dir * reach) / 2 : 0));
    plan.forEach((p, i) => {
      const q = s[i], tx = root + face * p.x * k, ty = p.y * k; q.down++;
      if (p.free) { if (q.mode !== 2 || g.cut) { q.ox = (q.x + (q.mode === 2 ? move : 0) - tx) * face; q.oy = q.y - ty; q.mode = 2; if (p.now) { q.ox *= 0.25; q.oy *= 0.25; } } const keep = Math.min(0.66, 0.5 ** (1 / g.half)); q.ox *= keep; q.oy *= keep; q.x = tx + q.ox * face; q.y = Math.max(0, ty + q.oy); q.pitch *= 0.7; return; }
      if (q.mode === 2) { q.mode = 1; q.from = q.x; q.high = q.y; q.t = 0; q.T = Math.max(2, p.due > 0 ? Math.min(p.due, 6) : 5); q.h = 0; }
      if (q.mode === 0) q.x += move * (p.skid ?? g.skid);
      if (q.mode === 1) {
        if (q.t > 0 && Math.abs(want[i] + (p.fix ? 0 : g.v * (q.T - q.t - 1)) - q.to) > L * 0.24) { q.from = q.x; q.high = q.y; q.h *= 0.3; q.T = clamp(q.T - q.t, 4, 7); q.t = 0; }
        q.t++; const u = clamp(q.t / q.T), e = soft(u ** 0.9); q.to = want[i] + (p.fix ? 0 : g.v * (q.T - q.t)); q.x = q.from + (q.to - q.from) * e; q.y = q.high * (1 - soft(u)) + q.h * Math.sin(Math.PI * u ** 0.8); q.pitch = u < 0.35 ? q.pitch + (42 - q.pitch) * 0.4 : q.pitch + ((g.walk || g.run ? -16 : 4) - q.pitch) * 0.34; if (u >= 1) { q.mode = 0; q.y = 0; q.down = 0; this.landed = Math.max(this.landed, 1 + Math.min(1, Math.abs(q.to - q.from) / (L * 0.8))); }
      }
    });
    const busy = s.filter((q) => q.mode === 1), late = (i: number) => { const q = s[i], e = (want[i] - q.x) * (g.walk || g.run ? dir : 1); return g.walk || g.run ? e - reach : Math.abs(e) - g.tol; }, order = [0, 1].filter((i) => s[i].mode === 0 && !plan[i].free && (!plan[i].stay || Math.abs(want[i] - s[i].x) > L * STRETCH) && late(i) > 0).sort((a, b) => late(b) - late(a));
    const go = order[0]; if (go !== undefined && (busy.length === 0 || (busy[0].t / busy[0].T > (g.run ? 0.55 : plan[go].due ? 0.3 : away ? 0.68 : 0.8)))) { const q = s[go], d = Math.abs(want[go] - q.x), natural = g.walk || g.run ? clamp((reach / pace) * T.swing * (g.run ? 1.25 : 1), 5, 15) : clamp(4 + d / (L * 0.09), 5, 9) * g.quick; q.mode = 1; q.from = q.x; q.high = 0; q.t = 0; q.T = Math.max(3, Math.round(plan[go].due > 0 ? plan[go].due : natural)); q.h = Math.max(g.lift, (g.run ? T.run[2] : T.lift) * clamp(d / (L * 0.35), 0.45, 1.25)); }
    for (const q of s) if (q.mode === 0) q.pitch += ((q.down < 2 ? q.pitch * 0.4 : 0) - q.pitch) * 0.5;
  }
  at(i: 0 | 1): [number, number] { return [(this.s[i].x - this.root) * this.face, this.s[i].y]; }
}
