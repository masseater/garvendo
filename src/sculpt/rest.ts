import type { P3 } from "./sdf.ts";
export const B = { PEL: 0, RIB: 1, COL: 2, HEAD: 3, UN: 4, FN: 5, GN: 6, UF: 7, FF: 8, GF: 9, TN: 10, SN: 11, ON: 12, TF: 13, SF: 14, OF: 15, TOOL: 16, CN: 17, CF: 18, AN: 19, AF: 20, EN: 21, EF: 22, WN: 23, WF: 24, HN: 25, HF: 26, KN: 27, KF: 28, JAW: 29, LID: 30, BAG: 31, BROW: 32, LN: 63, LF: 64 } as const;
export const BONES = 17;
export const RIG = 65;
export const digit = (far: 0 | 1, finger: number, joint: number) => 33 + far * 15 + finger * 3 + joint;
const TWIN: readonly (readonly [number, number])[] = [[B.UN, B.UF], [B.FN, B.FF], [B.GN, B.GF], [B.TN, B.TF], [B.SN, B.SF], [B.ON, B.OF], [B.CN, B.CF], [B.AN, B.AF], [B.EN, B.EF], [B.WN, B.WF], [B.HN, B.HF], [B.KN, B.KF], [B.LN, B.LF], ...Array.from({ length: 15 }, (_, i): [number, number] => [33 + i, 48 + i])];
export const OTHER: readonly number[] = Array.from({ length: RIG }, (_, i) => TWIN.find((t) => t.includes(i))?.find((v) => v !== i) ?? i);
export type Seg = readonly [P3, P3];
export type Build = { thigh: number; shin: number; torso: number; upper: number; fore: number; neck: number; head: number; sw: number; hw: number; hand: number; foot: number };
export const BUILD: Build[] = [
  { thigh: 52, shin: 52, torso: 60, upper: 38, fore: 34, neck: 13, head: 15, sw: 21.5, hw: 9.5, hand: 1.02, foot: 1.12 },
  { thigh: 46, shin: 46, torso: 70, upper: 42, fore: 40, neck: 20, head: 16.5, sw: 32, hw: 13, hand: 1.36, foot: 1.3 },
  { thigh: 38, shin: 40, torso: 43, upper: 29, fore: 27, neck: 10, head: 13, sw: 16, hw: 7.4, hand: 0.84, foot: 1 },
  { thigh: 52, shin: 54, torso: 54, upper: 41, fore: 40, neck: 15, head: 14, sw: 19.5, hw: 8.6, hand: 0.98, foot: 1.08 },
];
export type Rest = { pelvis: P3; mid: P3; chest: P3; neck: P3; head: P3; sh: P3; el: P3; ha: P3; tipG: P3; hip: P3; kn: P3; an: P3; toe: P3; ball: P3; cl: P3; jaw: P3 };
const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
export const along = (a: P3, d: P3, k: number): P3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
export const UPPER: P3 = unit([-0.04, -0.79, 0.61]), FORE: P3 = unit([0.62, -0.72, 0.31]), THIGH: P3 = unit([0.15, -0.985, 0.03]), SHIN: P3 = unit([-0.17, -0.985, 0.02]);
export const rest = (b: Build): Rest => {
  const an: P3 = [-1.5, 9, 0], hy = an[1] - b.shin * SHIN[1] - b.thigh * THIGH[1], hip: P3 = [0, hy, b.hw], kn = along(hip, THIGH, b.thigh), foot = along(kn, SHIN, b.shin), py = hy + 2, cy = py + b.torso, ny = cy + b.neck, nx = b.neck > 17 ? 4.5 : 1, sh: P3 = [-1, cy - 4, b.sw], el = along(sh, UPPER, b.upper), ha = along(el, FORE, b.fore), head: P3 = [nx + b.head * 0.16, ny + b.head * 0.82, 0];
  return { pelvis: [0, py, 0], mid: [0, py + b.torso / 2, 0], chest: [0, cy, 0], neck: [nx, ny, 0], head, sh, el, ha, tipG: along(ha, FORE, 12), hip, kn, an: foot, toe: [foot[0] + 18, foot[1] - 3, foot[2] + 2], ball: [foot[0] + 11.4 * b.foot, 3.2 * b.foot, foot[2] + 0.4], cl: [3, cy + 1, 2.5], jaw: [head[0] - 1.5, head[1] - 1.5, 0] };
};
const flip = (p: P3): P3 => [p[0], p[1], -p[2]];
export const segments = (b: Build): Seg[] => {
  const r = rest(b), arm: Seg[] = [[r.sh, r.el], [r.el, r.ha], [r.ha, r.tipG]], leg: Seg[] = [[r.hip, r.kn], [r.kn, r.an], [r.an, r.toe]], far = (s: Seg): Seg => [flip(s[0]), flip(s[1])];
  return [[r.pelvis, r.mid], [r.mid, r.chest], [r.chest, r.neck], [r.neck, [r.head[0], r.head[1] + b.head, 0]], ...arm, ...arm.map(far), ...leg, ...leg.map(far), [[0, 0, 0], [0, -200, 0]]];
};
export type Bind = readonly (readonly [number, number])[];
export type Weigh = (x: number, y: number, z: number) => Bind;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const split = (s: number, w: number): readonly [number, number, number] => { const t = clamp((s + w) / (2 * w)); return [(1 - t) * (1 - t), 2 * t * (1 - t), t * t]; };
export type Rig = { torso: Weigh; arm: Weigh; leg: Weigh; head: Weigh; hand: Weigh; foot: Weigh; core: Weigh; hide: Weigh; pit: (y: number, z: number) => number };
export const mixed = (a: Bind, b: Bind, t: number): Bind => { if (t <= 0) return a; if (t >= 1) return b; const m = new Map<number, number>(); for (const [k, w] of a) m.set(k, (m.get(k) ?? 0) + w * (1 - t)); for (const [k, w] of b) m.set(k, (m.get(k) ?? 0) + w * t); const q = [...m].sort((p, s) => s[1] - p[1]).slice(0, 4), n = q.reduce((s, v) => s + v[1], 0); return q.map(([k, w]) => [k, w / n] as const); };
export const rigOf = (b: Build, thick = 1): Rig => {
  const r = rest(b), dot = (x: number, y: number, z: number, o: P3, n: P3) => (x - o[0]) * n[0] + (y - o[1]) * n[1] + (z - o[2]) * n[2], bendE = unit(along(UPPER, FORE, 1)), bendK = unit(along(THIGH, SHIN, 1)), tidy = (w: [number, number][]): Bind => { const q = w.filter((v) => v[1] > 0.004).sort((p, s) => s[1] - p[1]).slice(0, 4), t = q.reduce((p, v) => p + v[1], 0) || 1; return q.map(([k, v]) => [k, v / t] as const); };
  const pitY = r.sh[1] - 9 * thick, pitZ = b.sw - 5.5 * thick, pit = (y: number, z: number) => (y >= pitY ? z - pitZ : (z - pitZ) * 0.94 - (pitY - y) * 0.34);
  const trunk = (x: number, y: number, z: number): [number, number][] => { const a = soft(r.pelvis[1] + 1, r.mid[1] + b.torso * 0.12, y), n = soft(r.chest[1] + 1, r.neck[1] - 1, y - Math.max(0, Math.abs(z) - 7) * 1.2 + (x > 0 ? -2 : 1)), h = soft(r.neck[1] - 1, r.neck[1] + b.head * 0.5, y), c = soft(4, b.sw * 0.82, Math.abs(z)) * soft(r.chest[1] - 24 * thick, r.chest[1] - 5, y) * (1 - n) * 0.85; return [[B.PEL, 1 - a], [B.RIB, a * (1 - n) * (1 - c)], [z > 0 ? B.CN : B.CF, a * (1 - n) * c], [B.COL, a * n * (1 - h)], [B.HEAD, a * n * h]]; };
  const armed = (x: number, y: number, z: number, s0: number): [number, number][] => { const far = z < 0, q = Math.abs(z), [a0, a1, a2] = split(s0, 7.5 * thick), [b0, b1, b2] = split(dot(x, y, q, r.el, bendE), 7 * thick), [c0, c1, c2] = split(dot(x, y, q, along(r.ha, FORE, -b.fore * 0.16), FORE), b.fore * 0.32), m = (k: number) => (far ? OTHER[k] : k); return [...trunk(x, y, z).map(([k, v]) => [k, v * a0] as [number, number]), [m(B.AN), a1], [m(B.UN), a2 * b0], [m(B.EN), a2 * b1], [m(B.FN), a2 * b2 * c0], [m(B.WN), a2 * b2 * c1], [m(B.GN), a2 * b2 * c2]]; };
  const hipN = unit([0.1, -0.86, 0.5]), hipO: P3 = [0, r.hip[1] - 4 * thick, r.hip[2] - 2], legged = (x: number, y: number, z: number): [number, number][] => { const f = 0.5 + 0.5 * soft(0, 6, Math.abs(z)), q = Math.abs(z), [a0, a1, a2] = split(dot(x, y, q, hipO, hipN), 10 * thick), [b0, b1, b2] = split(dot(x, y, q, r.kn, bendK), 8.5 * thick), [, , c2] = split(dot(x, y, q, along(r.an, SHIN, -1), unit([0.4, -0.9, 0])), 5), near = z >= 0, m = (k: number, own: boolean) => (near === own ? k : OTHER[k]), side = (own: boolean, w: number): [number, number][] => (w < 0.01 ? [] : [[m(B.HN, own), a1 * w], [m(B.TN, own), a2 * b0 * w], [m(B.KN, own), a2 * b1 * w], [m(B.SN, own), a2 * b2 * (1 - c2) * w], [m(B.ON, own), a2 * b2 * c2 * w]]); return [...trunk(x, y, z).map(([k, v]) => [k, v * a0] as [number, number]), ...side(true, f), ...side(false, 1 - f)]; };
  const torso: Weigh = (x, y, z) => tidy(armed(x, y, z, Math.min(pit(y, Math.abs(z)), 6 * thick))), arm: Weigh = (x, y, z) => { const w = Math.abs(z), p = pit(y, w); return tidy(armed(x, y, z, p + Math.max(0, dot(x, y, w, r.sh, UPPER) - 4 - p) * soft(0, 10 * thick, p))); }, leg: Weigh = (x, y, z) => tidy(legged(x, y, z)), core: Weigh = (x, y, z) => { const t = soft(r.mid[1] - 2, r.mid[1] + 12, y); return t <= 0 ? leg(x, y, z) : t >= 1 ? torso(x, y, z) : mixed(leg(x, y, z), torso(x, y, z), t); };
  return { pit, torso, arm, leg, core, hide: (x, y, z) => (pit(y, Math.abs(z)) > 0 ? arm(x, y, z) : core(x, y, z)), head: (x, y, z) => tidy(trunk(x, y, z)), hand: (_x, _y, z) => [[z < 0 ? B.GF : B.GN, 1]], foot: (x, y, z) => { const [, , c2] = split(dot(x, y, z, along(r.an, SHIN, -1), unit([0.4, -0.9, 0])), 5); const t = soft(r.ball[0] - 2.6 * b.foot, r.ball[0] + 2.6 * b.foot, x); return tidy([[B.SN, 1 - c2], [B.ON, c2 * (1 - t)], [B.LN, c2 * t]]); } };
};
