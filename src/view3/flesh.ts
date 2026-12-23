import { S, type World } from "../sim/types.ts";
import { flung } from "../sim/world.ts";
import { Feet, TREADS } from "../view/gait.ts";
import type { V } from "../view/geo.ts";
import type { Aim } from "../view/motion.ts";
import { SIZE, X, type Pose, type Zone } from "../view/pose.ts";
import { FRAMES, solve, unsolve, type Frame, type Ground, type Joints } from "../view/rig.ts";
import { clamp } from "../view/track.ts";
const GIRTH = [1, 1.35, 0.86, 0.92], TEMPO = [1, 0.82, 1.28, 0.78], HEFT = [1, 0.8, 1.25, 1.05];
const zero = (): Pose => Array.from({ length: SIZE }, () => 0);
type Spring = readonly [number, number, number, number];
const SPRINGS: Spring[] = [[X.px, 2.3, 0.62, 0.3], [X.py, 2.9, 0.5, 0.34], [X.lean, 2.3, 0.4, 0.3], [X.bend, 2.7, 0.42, 0.34], [X.side, 2.1, 0.42, 0.3], [X.tw, 2.5, 0.44, 0.3], [X.hip, 2.5, 0.5, 0.2], [X.hd, 3, 0.36, 0.4], [X.hy, 2.8, 0.42, 0.3], [X.nhx, 3.1, 0.4, 0.22], [X.nhy, 3.1, 0.38, 0.22], [X.fhx, 2.8, 0.4, 0.3], [X.fhy, 2.8, 0.38, 0.3], [X.w, 3.4, 0.24, 0.24]];
const HANDY = new Set<number>([X.nhx, X.nhy, X.fhx, X.fhy, X.w]);
const KICK: Record<Zone, readonly (readonly [number, number])[]> = {
  head: [[X.hd, 9], [X.lean, -4], [X.bend, -4.5], [X.px, -1.6], [X.nhy, 6], [X.fhy, 8], [X.nhx, 4], [X.fhx, 5]], gut: [[X.bend, 7], [X.px, -3.2], [X.lean, 2], [X.hd, -7], [X.nhx, 8], [X.fhx, 9], [X.py, 0.8]],
  leg: [[X.py, -2.6], [X.lean, 4], [X.hd, 4], [X.nhy, 7], [X.fhy, 9], [X.px, -1]], yank: [[X.px, 3], [X.lean, 5], [X.hd, 8], [X.nhx, 9], [X.fhx, -8]], slam: [[X.py, -3], [X.bend, 5], [X.hd, -8], [X.nhy, 8], [X.fhy, 9]],
};
const JOINTS = ["elN", "haN", "elF", "haF", "knN", "anN", "knF", "anF"] as const, BULK = [6, 6, 6, 6, 9, 9, 9, 9];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), decay = (x: number, v: number, h: number): [number, number] => { const y = 1.678 / Math.max(0.35, h), j = v + x * y, e = Math.exp(-y); return [e * (x + j), e * (v - j * y)]; };
export type Pull = { root: V; face: number; hold: boolean; hurt: boolean; shake: number; tow: V | null; grounded: boolean; speed: number };
export class Flesh {
  ch: number; f: Frame; L: number; feet: Feet; last: Pose | null = null; past: Pose | null = null; off: Pose = []; flow: Pose = []; key = ""; sway = new Float64Array(SIZE); rate = new Float64Array(SIZE); pace = new Float64Array(SIZE); bolt: [number, number][] = []; pts = new Float64Array(16); was = new Float64Array(16); limp = false; at: V = [0, 0]; go: V = [0, 0]; face = 1; turn = 0; hop = 0; rise = 0; out: Joints | null = null; stride = 0; shift = 0; grab = 0; drop = 0; gait = 0;
  constructor(ch: number) { this.ch = ch; this.f = FRAMES[ch]; this.L = this.f.thigh + this.f.shin; this.feet = new Feet(ch, this.L); this.off = zero(); this.flow = zero(); }
  reset() { this.last = null; this.feet.on = false; this.limp = false; this.sway.fill(0); this.rate.fill(0); this.pace.fill(0); this.bolt = []; this.turn = 0; this.hop = this.rise = 0; }
  kick(z: Zone, wt: number, spin: number) { const k = [0.55, 0.9, 1.35, 1.8][wt] * HEFT[this.ch], s = spin % 2 ? 1 : -1; for (const [c, v] of KICK[z]) this.bolt.push([c, v * k * (0.85 + 0.3 * Math.abs(Math.sin(spin * 2.3 + c)))]); this.bolt.push([X.hy, s * (z === "head" ? 9 : 3) * k], [X.tw, s * 3.4 * k], [X.side, -s * (z === "head" ? 3.2 : 1.6) * k]); }
  shove(x: number) { this.at = [this.at[0] + x, this.at[1]]; this.feet.root += x; for (const q of this.feet.s) { q.x += x; q.from += x; q.to += x; } }
  mirror(turn = 112) {
    const flip = (p: Pose | null) => { if (!p) return; for (const c of [X.px, X.lean, X.bend, X.hd, X.nhx, X.fhx, X.nfx, X.ffx]) p[c] = -p[c]; p[X.w] = 180 - p[X.w]; }; flip(this.last); flip(this.past); for (const c of [X.px, X.lean, X.bend, X.hd, X.nhx, X.fhx, X.w]) { this.sway[c] *= -1; this.rate[c] *= -1; this.pace[c] *= -1; } for (let i = 0; i < 16; i += 2) { this.pts[i] *= -1; this.was[i] *= -1; } this.go = [-this.go[0], this.go[1]]; this.turn = turn; this.key = ""; if (this.out) { const o = { ...this.out }; for (const n of [...JOINTS, "pelvis", "mid", "chest", "neck", "head", "tip", "butt"] as const) o[n] = [-o[n][0], o[n][1]]; o.w = Math.PI - o.w; this.out = o; }
  }
  step(aim: Aim, g: Pull): Joints {
    const { L, f } = this, k = L / 100; if (g.face !== this.face) { if (this.last) this.mirror(); this.face = g.face; }
    const fresh = !this.last, dx = (g.root[0] - this.at[0]) * g.face, dy = g.root[1] - this.at[1], far = fresh || Math.hypot(dx, dy) > 60, ax = far || g.hold ? 0 : clamp(dx - this.go[0], -14, 14), ay = far || g.hold ? 0 : clamp(dy - this.go[1], -16, 16); if (!g.hold || far) { this.go = far ? [0, 0] : [dx, dy]; this.at = [g.root[0], g.root[1]]; }
    const p = aim.pose.slice(); if (this.last && this.limp && !aim.limp) { const was = unsolve(f, this.out!, this.last); this.last = was; this.past = null; this.feet.s.forEach((q, i) => { const j = i ? this.out!.anF : this.out!.anN; q.x = g.root[0] + j[0] * g.face; q.y = Math.max(0, j[1] - 9); q.mode = 0; q.pitch = 0; const plan = i ? aim.f : aim.n; if (!plan.free && q.y > 3) q.mode = 2; }); this.feet.root = g.root[0]; this.feet.face = g.face; this.feet.on = true; }
    if (this.last && aim.key !== this.key) { const v = this.past ? this.last.map((q, c) => q - this.past![c]) : this.last.map(() => 0); for (let c = 0; c < SIZE; c++) { if (c === X.e || c === X.on) continue; let d = this.last[c] - p[c]; if (c === X.w) d = (wrap((d * Math.PI) / 180) * 180) / Math.PI; this.off[c] = d; const sp = clamp(v[c], -18, 18) * 0.7; this.flow[c] = sp * d < 0 || aim.limp ? sp : 0; } if (g.hurt) for (let c = 0; c < SIZE; c++) { const cap = c === X.py || c === X.px ? 14 : 26; this.off[c] -= clamp(this.off[c] * 0.5, -cap, cap); this.flow[c] = 0; } if (aim.key === "down") { this.rise = clamp(this.drop * 0.42, 1.2, 6.5); this.hop = 0; } }
    this.key = aim.key; if (dy < 0) this.drop = -dy; if (!g.hold || g.hurt) for (let c = 0; c < SIZE; c++) [this.off[c], this.flow[c]] = decay(this.off[c], this.flow[c], g.hold ? clamp(Math.abs(this.off[c]) / 22, 1.1, 3.2) : aim.half);
    for (let c = 0; c < SIZE; c++) if (c !== X.e && c !== X.on) p[c] += this.off[c]; if (fresh) this.grab = aim.pose[X.on]; if (!g.hold) this.grab += (aim.pose[X.on] - this.grab) * 0.42; if (Math.abs(aim.pose[X.on] - this.grab) < 0.04) this.grab = aim.pose[X.on]; p[X.on] = this.grab;
    const vl = this.last ? p[X.lean] - this.last[X.lean] - (this.past ? this.last[X.lean] - this.past[X.lean] : 0) : 0; if (!g.hold) { this.past = this.last; this.last = p.slice(); } else if (g.hurt) this.last = p.slice(); else this.last ??= p.slice();
    if (!g.hold) {
      const a = aim.loose, F = this.rate; for (const [c, v] of this.bolt) F[c] += v; this.bolt = []; F[X.lean] -= ax * 0.5 * a; F[X.bend] += ay * 0.3 * a; F[X.py] -= Math.max(0, ay) * 0.34 * a; F[X.hd] -= (ax * 0.5 + ay * 0.5) * a - clamp(vl, -8, 8) * 0.32 * a; F[X.nhx] -= ax * 0.8 * a; F[X.fhx] -= ax * 0.8 * a; F[X.nhy] -= ay * 0.7 * a; F[X.fhy] -= ay * 0.8 * a; F[X.w] -= (ax * 0.5 + ay * 0.5) * a;
      const n = this.feet.landed; if (n) { F[X.py] -= n * TREADS[this.ch].bob; F[X.bend] += n * TREADS[this.ch].bob * 0.8; F[X.hd] -= n * TREADS[this.ch].bob * 0.7; }
      for (const [c, hz, z, g] of SPRINGS) { const w = (Math.PI * 2 * hz * TEMPO[this.ch]) / 60, v = this.last![c] - (this.past ?? this.last!)[c]; F[c] -= w * w * this.sway[c] + 2 * z * w * F[c] + clamp(v - this.pace[c], -30, 30) * g; this.pace[c] = v; const keep = 1 - aim.bite * (HANDY.has(c) ? 1 : 0.65); F[c] *= keep; this.sway[c] = (this.sway[c] + F[c]) * keep; }
    }
    for (const [c] of SPRINGS) p[c] += this.sway[c];
    if (this.rise || this.hop) { if (!g.hold) { this.hop += this.rise; this.rise -= 0.95; if (this.hop <= 0) { this.hop = 0; this.rise = this.rise < -1.6 ? -this.rise * 0.34 : 0; } } p[X.py] += this.hop / k; }
    const limpNow = aim.limp > 0; let ground: Ground | undefined, sway = 0, roll = 0; if (!limpNow) {
      if (!this.feet.on) this.feet.place(g.root[0], g.face, aim.n, aim.f); if (!g.hold) this.feet.step(g.root[0], g.face, aim.n, aim.f, { v: g.speed, walk: aim.walk, run: aim.run, skid: aim.skid, tol: L * 0.07, quick: aim.key === "idle" ? 1.15 : 0.9 });
      const N = this.feet.at(0), M = this.feet.at(1), T = TREADS[this.ch], [sn, sf] = this.feet.s, rest = (aim.n.x - aim.f.x) * k, spread = N[0] - M[0]; this.stride += (clamp(spread / (L * T.stride), -1.4, 1.4) - this.stride) * 0.5;
      const loose = aim.limb ? 0.3 : 1, gap = ((N[0] + M[0]) / 2 - ((aim.n.x + aim.f.x) / 2) * k) * 0.3 * loose; this.shift += (clamp(gap, -L * 0.13, L * 0.13) - this.shift) * 0.35; if (!aim.n.free && !aim.f.free) p[X.px] += this.shift / k;
      const swing = (sn.mode === 1 ? Math.sin(Math.PI * clamp(sn.t / sn.T)) : 0) - (sf.mode === 1 ? Math.sin(Math.PI * clamp(sf.t / sf.T)) : 0), turn = clamp((spread - rest) / (L * 0.6), -1.4, 1.4) * loose; sway = -swing * T.sway * loose; roll = -swing * T.sway * 0.9 * loose; p[X.hip] += (turn * T.hips) / 3.1 / 0.6; p[X.tw] -= (turn * T.hips * 0.5) / 3.1;
      this.gait += ((aim.walk || aim.run ? 1 : 0) - this.gait) * 0.22; p[X.py] -= (clamp(Math.abs(spread) / (L * T.stride), 0, 1.5) - 0.75) * T.bob * 8 * this.gait; const reach = (f.thigh + f.shin) * 0.985, top = ([[N, sn, -f.hip * 0.6], [M, sf, f.hip * 0.7]] as const).reduce((m, [q, s, h]) => { if (s.mode === 2) return m; const d = Math.abs(p[X.px] * k + h - q[0]); return Math.min(m, q[1] + 9 + (s.mode === 1 ? 14 : 9) + Math.sqrt(Math.max((reach * 0.3) ** 2, reach * reach - d * d))); }, 1e9), high = (L * 0.96 + 7 + p[X.py] * k); if (high > top) p[X.py] -= (high - top) / k;
      ground = { n: N, f: M, pitch: [sn.pitch, sf.pitch], free: [sn.mode === 2, sf.mode === 2] };
    }
    let j = solve(f, p, g.grounded, ground); j.sway = sway; j.roll = roll; if (limpNow) j = this.hang(j, aim, g, ax, ay); this.limp = limpNow; if (g.hold && g.shake) j = shaken(j, g.shake); if (!g.hold) this.turn *= 0.74; this.out = j; return j;
  }
  private hang(j: Joints, aim: Aim, g: Pull, ax: number, ay: number): Joints {
    const { pts, was, f } = this, down = aim.key === "down", low = -g.root[1], size = GIRTH[this.ch]; if (!this.limp) JOINTS.forEach((n, i) => { const q = (this.out ?? j)[n]; pts[i * 2] = was[i * 2] = q[0]; pts[i * 2 + 1] = was[i * 2 + 1] = q[1]; });
    if (!g.hold || g.hurt) {
      const slow = g.hold ? 0 : 1, free = g.grounded ? ay : ay + 0.78, arm = [f.upper * 0.96, f.fore * 0.96], leg = [f.thigh * 0.985, f.shin * 0.985], K = g.hold ? 0.3 : aim.limp;
      for (let i = 0; i < 8; i++) { const a = i * 2, t = j[JOINTS[i]], x = pts[a], y = pts[a + 1]; let vx = (x - was[a]) * 0.93 * slow, vy = (y - was[a + 1]) * 0.93 * slow; vx -= (ax * 0.8 + (this.go[0] + vx) * 0.035) * slow; vy -= (free * 0.8 + (g.grounded ? 0.8 : (this.go[1] + vy) * 0.045)) * slow; const v = Math.hypot(vx, vy); if (v > 20) { vx *= 20 / v; vy *= 20 / v; } if (g.tow && i === 1) { vx += g.tow[0]; vy += g.tow[1]; } was[a] = x; was[a + 1] = y; pts[a] = x + vx + (t[0] - x - vx) * K; pts[a + 1] = y + vy + (t[1] - y - vy) * K; }
      const link = (o: V, i: number, l: number) => { const a = i * 2, dx = pts[a] - o[0], dy = pts[a + 1] - o[1], d = Math.hypot(dx, dy) || 1; pts[a] = o[0] + (dx * l) / d; pts[a + 1] = o[1] + (dy * l) / d; }, pair = (i: number, m: number, l: number) => { const a = i * 2, b = m * 2, dx = pts[b] - pts[a], dy = pts[b + 1] - pts[a + 1], d = Math.hypot(dx, dy) || 1, q = ((d - l) / d) * 0.5; pts[a] += dx * q; pts[a + 1] += dy * q; pts[b] -= dx * q; pts[b + 1] -= dy * q; };
      const hinge = (o: V, i: number, side: number) => { const a = i * 2, dx = pts[a + 2] - o[0], dy = pts[a + 3] - o[1], d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * side, ny = (dx / d) * side, h = (pts[a] - o[0]) * nx + (pts[a + 1] - o[1]) * ny; if (h < 2) { pts[a] += nx * (2 - h); pts[a + 1] += ny * (2 - h); } }, spine = Math.atan2(j.pelvis[1] - j.mid[1], j.pelvis[0] - j.mid[0]), hip = (o: V, i: number) => { const a = i * 2, tx = pts[a] - o[0], ty = pts[a + 1] - o[1], q = wrap(Math.atan2(ty, tx) - spine), c = clamp(q, -0.5, 2.2); if (c === q) return; const l = Math.hypot(tx, ty), b = spine + c; pts[a] += (o[0] + Math.cos(b) * l - pts[a]) * 0.6; pts[a + 1] += (o[1] + Math.sin(b) * l - pts[a + 1]) * 0.6; };
      for (let n = 0; n < 7; n++) { for (const [o, i, [a, b], s] of [[j.shN, 0, arm, -1], [j.shF, 2, arm, -1], [j.hipN, 4, leg, 1], [j.hipF, 6, leg, 1]] as const) { link(o, i, a); pair(i, i + 1, b); hinge(o, i, s); if (s > 0) hip(o, i); link(o, i, a); } for (let i = 0; i < 8; i++) { const h = low + BULK[i] * size; if (pts[i * 2 + 1] < h) { pts[i * 2 + 1] = h; if (down || g.grounded) was[i * 2] += (pts[i * 2] - was[i * 2]) * 0.3; } } }
    }
    const r: Joints = { ...j, free: [true, true], pitch: [0, 0] }; JOINTS.forEach((n, i) => { r[n] = [pts[i * 2], pts[i * 2 + 1]]; }); const [hx, hy] = r.haN, l = Math.hypot(j.tip[0] - j.haN[0], j.tip[1] - j.haN[1]), b = Math.hypot(j.butt[0] - j.haN[0], j.butt[1] - j.haN[1]), c = Math.cos(j.w), s = Math.sin(j.w); r.tip = [hx + c * l, hy + s * l]; r.butt = [hx - c * b, hy - s * b]; r.on = 0; return r;
  }
}
const shaken = (j: Joints, q: number): Joints => { const r = { ...j }; for (const n of ["pelvis", "mid", "chest", "neck", "elN", "elF", "haN", "haF"] as const) r[n] = [j[n][0] + q, j[n][1]]; r.head = [j.head[0] + q * 1.6, j.head[1]]; return r; };
export const dragged = (w: World, i: number) => { const f = w.p[i]; return (f.st === S.AIRHIT || f.st === S.HIT) && (f.drag > 0 || flung(f)); };
