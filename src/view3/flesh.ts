import { PHASE, S, type World } from "../sim/types.ts";
import { flung, moveOf } from "../sim/world.ts";
import type { V } from "../view/geo.ts";
import { limbOf, type Limb } from "../view/limb.ts";
import type { Zone } from "../view/pose.ts";
import type { Joints } from "../view/rig.ts";
const KEY = ["pelvis", "mid", "chest", "neck", "head", "elN", "haN", "elF", "haF", "knN", "anN", "knF", "anF"] as const;
const [PEL, MID, CHE, NEC, HEA, ELN, HAN, ELF, HAF, KNN, ANN, KNF, ANF] = KEY.map((_, i) => i);
const LINK = [[PEL, MID], [MID, CHE], [CHE, NEC], [NEC, HEA], [CHE, ELN], [ELN, HAN], [CHE, ELF], [ELF, HAF], [PEL, KNN], [KNN, ANN], [PEL, KNF], [KNF, ANF]] as const;
const LIGHT = [0.12, 0.2, 0.22, 0.4, 0.5, 0.8, 1, 0.8, 1, 0.6, 0.9, 0.6, 0.9], SIZE = [15, 14, 14, 11, 13, 6, 6, 6, 6, 8, 8, 8, 8], GIRTH = [1, 1.42, 0.86, 0.94];
export type Feel = { k: number[]; damp: number; fall: number; carry: number; rise: number; limp: boolean };
const feel = (body: number, head: number, arm: number, leg: number, foot: number, damp: number, o: Partial<Feel> = {}): Feel => ({ k: [Math.min(1, body * 1.25), body, body * 0.9, body * 0.8, head, arm * 1.15, arm, arm * 1.15, arm, leg, foot, leg, foot], damp, fall: 0, carry: 0.55, rise: 0.14, limp: false, ...o });
const STAND = feel(0.6, 0.34, 0.36, 1, 1, 0.62), STEP = feel(0.62, 0.36, 0.32, 0.9, 1, 0.62, { carry: 0.75 }), LEAP = feel(0.6, 0.36, 0.3, 0.42, 0.4, 0.66, { carry: 0.5 }), WIND = feel(0.78, 0.5, 0.62, 0.9, 1, 0.5, { rise: 0.4 }), REST = feel(0.42, 0.26, 0.34, 0.9, 1, 0.68), REEL = feel(0.34, 0.16, 0.11, 0.8, 1, 0.86, { fall: 0.45, carry: 0.8 }), BLOWN = feel(0.17, 0.07, 0.03, 0.05, 0.035, 0.955, { fall: 0.78, carry: 1, limp: true }), LYING = feel(0.12, 0.04, 0.012, 0.03, 0.02, 0.86, { fall: 0.7, carry: 0.8, limp: true }), WAKE = feel(0.5, 0.3, 0.3, 0.5, 0.6, 0.6, { rise: 0.09 }), HELD = feel(1, 0.3, 0.2, 0.3, 0.26, 0.86, { fall: 0.3, carry: 0 }), BRACE = feel(0.62, 0.42, 0.55, 1, 1, 0.6);
const ARMS: Record<Limb, number[]> = { haN: [HAN, ELN, CHE, MID, PEL], haF: [HAF, ELF, CHE, MID, PEL], both: [HAN, ELN, HAF, ELF, CHE, MID, PEL], tip: [HAN, ELN, HAF, ELF, CHE, MID, PEL], butt: [HAN, ELN, HAF, ELF, CHE, MID, PEL], anN: [ANN, KNN, PEL], anF: [ANF, KNF, PEL], knN: [KNN, ANN, PEL] };
export const feelOf = (w: World, i: number, j: Joints): Feel => {
  const f = w.p[i], m = moveOf(f), up = f.y > 0;
  if (f.st === S.AIRHIT) return BLOWN; if (f.st === S.DOWN || f.st === S.KO || (w.phase >= PHASE.KO && f.hp <= 0)) return f.st === S.HIT ? REEL : LYING;
  if (f.st === S.THROWN) return HELD; if (f.st === S.HIT) return REEL; if (f.st === S.RISE) return WAKE; if (f.st === S.BLOCK) return BRACE;
  if (m && (f.st === S.ATK || f.st === S.AIR)) {
    if (f.grab) return { ...WIND, rise: 1 }; const lead = ARMS[limbOf(f.ch, m.slot, j)], hot = f.t >= m.s - 1 && f.t < m.s + m.a, base = f.t < m.s + m.a ? WIND : up ? LEAP : REST, k = base.k.slice(); if (up) for (const n of [KNN, ANN, KNF, ANF]) k[n] = Math.min(k[n], 0.5);
    if (hot) { for (const n of lead) k[n] = 1; return { ...base, k, rise: 1 }; } if (f.t < m.s) for (const n of lead) k[n] = Math.max(k[n], 0.82); else if (!up) for (const n of [KNN, ANN, KNF, ANF]) k[n] = lead.includes(n) ? 0.42 : 1; return { ...base, k, rise: f.t < m.s ? 0.5 : 0.2 };
  }
  if (f.st === S.DASH || f.st === S.BACKDASH || f.st === S.REEL || f.st === S.PREJUMP || f.st === S.LAND) return STEP; if (up) return LEAP; return STAND;
};
const KICK: Record<Zone, [number, number, number][]> = {
  head: [[HEA, -17, 6], [NEC, -11, 3], [CHE, -6, 1], [HAN, 7, 5], [HAF, 9, 6], [PEL, 2, 0]], gut: [[MID, -13, 2], [PEL, -9, 1], [CHE, -5, 0], [HEA, 9, -5], [HAN, 13, -3], [HAF, 14, 2]],
  leg: [[KNN, -12, 4], [ANN, -14, 3], [KNF, -10, 5], [ANF, -12, 5], [HEA, 6, -2], [HAF, 5, 9]], yank: [[HAN, 20, 6], [ELN, 13, 4], [CHE, 8, 1], [HEA, -9, 5], [ANN, -10, 4], [ANF, -12, 3]], slam: [[HEA, -4, -12], [CHE, 0, -13], [PEL, 0, -13], [HAN, 3, 9], [HAF, 4, 11], [ANN, 5, 10], [ANF, 6, 12]],
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Flesh {
  x = new Float64Array(26); o = new Float64Array(26); k = new Float64Array(13).fill(1); at: V = [0, 0]; go: V = [0, 0]; face = 1; on = false; w = 0; wo = 0; size: number; pole: boolean;
  constructor(ch: number) { this.size = GIRTH[ch]; this.pole = ch === 0; }
  kick(z: Zone, wt: number, spin: number) { for (const [n, a, b] of KICK[z]) { const s = [0.45, 0.75, 1.1, 1.5][wt] * (0.8 + 0.4 * Math.abs(Math.sin(spin * 3.1 + n))); this.o[n * 2] = this.x[n * 2] - a * s; this.o[n * 2 + 1] = this.x[n * 2 + 1] - b * s; } }
  jump(j: Joints) { KEY.forEach((n, i) => { this.x[i * 2] = this.o[i * 2] = j[n][0]; this.x[i * 2 + 1] = this.o[i * 2 + 1] = j[n][1]; }); this.w = this.wo = j.w; this.go = [0, 0]; this.k.fill(1); this.on = true; }
  still(j: Joints, hurt: boolean, q: number): Joints { if (!this.on) this.jump(j); if (hurt) KEY.forEach((n, i) => { for (const c of [0, 1]) { const d = (j[n][c] - this.x[i * 2 + c]) * 0.42; this.x[i * 2 + c] += d; this.o[i * 2 + c] += d; } }); return this.out(j, q); }
  step(j: Joints, root: V, face: number, F: Feel, pull: V | null): Joints {
    const { x, o, k } = this; if (face !== this.face) { for (let i = 0; i < 26; i += 2) { x[i] = -x[i]; o[i] = -o[i]; } this.go = [-this.go[0], this.go[1]]; this.w = Math.PI - this.w; this.wo = Math.PI - this.wo; this.face = face; }
    const dx = (root[0] - this.at[0]) * face, dy = root[1] - this.at[1]; this.at = [root[0], root[1]]; if (!this.on) { this.jump(j); return this.out(j, 0); }
    const far = Math.hypot(dx, dy) > 60, ax = far ? 0 : clamp(dx - this.go[0], -12, 12), ay = far ? 0 : clamp(dy - this.go[1], -12, 12), top = F.limp ? 21 : 13; this.go = far ? [0, 0] : [dx, dy];
    KEY.forEach((n, i) => {
      const a = i * 2, t = j[n], s = (k[i] = F.k[i] < k[i] ? F.k[i] : Math.min(F.k[i], k[i] + F.rise)), px = x[a], py = x[a + 1]; let vx = (px - o[a]) * F.damp, vy = (py - o[a + 1]) * F.damp; const v = Math.hypot(vx, vy); if (v > top) { vx *= top / v; vy *= top / v; }
      if (pull && (i === HAN || i === ELN)) { const g = i === HAN ? 1 : 0.55; vx += pull[0] * g; vy += pull[1] * g; } const free = 1 - s; vx -= ax * F.carry * free; vy -= (ay * F.carry + F.fall) * free; o[a] = px; o[a + 1] = py; x[a] = px + vx + (t[0] - px - vx) * s; x[a + 1] = py + vy + (t[1] - py - vy) * s;
    });
    const rest = LINK.map(([a, b]) => Math.hypot(j[KEY[a]][0] - j[KEY[b]][0], j[KEY[a]][1] - j[KEY[b]][1])), wt = LIGHT.map((m, i) => m * (1 - k[i])), low = -root[1];
    for (let n = 0; n < 8; n++) { LINK.forEach(([a, b], q) => this.tie(a, b, rest[q], wt)); if (!F.limp) continue; this.apart(PEL, CHE, (rest[0] + rest[1]) * 0.86, wt); this.apart(CHE, HEA, (rest[2] + rest[3]) * 0.86, wt); this.hinge(PEL, KNN, ANN, 1); this.hinge(PEL, KNF, ANF, 1); this.hinge(CHE, ELN, HAN, -1); this.hinge(CHE, ELF, HAF, -1); this.hip(KNN); this.hip(KNF); for (let i = 0; i < 13; i++) { const h = low + SIZE[i] * this.size; if (x[i * 2 + 1] < h) { x[i * 2 + 1] = h; o[i * 2] += (x[i * 2] - o[i * 2]) * 0.35; } } }
    const hw = k[HAN], nw = this.w + wrap(this.w - this.wo) * F.damp; this.wo = this.w; this.w = hw >= 0.999 ? j.w : nw + wrap(j.w - nw) * (F.limp ? 0.08 : 0.4); return this.out(j, 0);
  }
  private tie(a: number, b: number, l: number, wt: number[]) { const { x } = this, w = wt[a] + wt[b]; if (w < 1e-5) return; const dx = x[b * 2] - x[a * 2], dy = x[b * 2 + 1] - x[a * 2 + 1], d = Math.hypot(dx, dy) || 1, m = (d - l) / d / w; x[a * 2] += dx * m * wt[a]; x[a * 2 + 1] += dy * m * wt[a]; x[b * 2] -= dx * m * wt[b]; x[b * 2 + 1] -= dy * m * wt[b]; }
  private apart(a: number, b: number, l: number, wt: number[]) { const { x } = this; if (Math.hypot(x[b * 2] - x[a * 2], x[b * 2 + 1] - x[a * 2 + 1]) < l) this.tie(a, b, l, wt); }
  private hinge(a: number, m: number, b: number, side: number) { const { x } = this, dx = x[b * 2] - x[a * 2], dy = x[b * 2 + 1] - x[a * 2 + 1], d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * side, ny = (dx / d) * side, h = (x[m * 2] - x[a * 2]) * nx + (x[m * 2 + 1] - x[a * 2 + 1]) * ny; if (h < 1.5) { x[m * 2] += nx * (1.5 - h); x[m * 2 + 1] += ny * (1.5 - h); } }
  private hip(n: number) { const { x } = this, ux = x[0] - x[2], uy = x[1] - x[3], tx = x[n * 2] - x[0], ty = x[n * 2 + 1] - x[1], l = Math.hypot(tx, ty), q = Math.atan2(ux * ty - uy * tx, ux * tx + uy * ty), c = clamp(q, -0.45, 2.15); if (c === q) return; const b = Math.atan2(uy, ux) + q + (c - q) * 0.6; x[n * 2] = x[0] + Math.cos(b) * l; x[n * 2 + 1] = x[1] + Math.sin(b) * l; }
  private out(j: Joints, q: number): Joints { const x = this.x, r: Joints = { ...j }; KEY.forEach((n, i) => { r[n] = [x[i * 2] + q * (i === HEA ? 2 : 1), x[i * 2 + 1]]; }); const [hx, hy] = r.haN, l = Math.hypot(j.tip[0] - j.haN[0], j.tip[1] - j.haN[1]), b = Math.hypot(j.butt[0] - j.haN[0], j.butt[1] - j.haN[1]), c = Math.cos(this.w), s = Math.sin(this.w), g = Math.hypot(j.haF[0] - j.haN[0], j.haF[1] - j.haN[1]); r.w = this.w; r.tip = [hx + c * l, hy + s * l]; r.butt = [hx - c * b, hy - s * b]; if (this.pole && g < 46) r.haF = [hx + c * g, hy + s * g]; return r; }
}
export const dragged = (w: World, i: number) => { const f = w.p[i]; return (f.st === S.AIRHIT || f.st === S.HIT) && (f.drag > 0 || flung(f)); };
