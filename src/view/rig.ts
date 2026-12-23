import { add, at, dist, lerp, type V } from "./geo.ts";
import { ON, X, type Pose } from "./pose.ts";
export type Frame = { thigh: number; shin: number; torso: number; upper: number; fore: number; neck: number; head: number; hip: number; sh: number; pole?: number };
export const FRAMES: Frame[] = [
  { thigh: 52, shin: 52, torso: 60, upper: 40, fore: 42, neck: 14, head: 17, hip: 6, sh: 9, pole: 118 },
  { thigh: 46, shin: 46, torso: 70, upper: 46, fore: 50, neck: 23, head: 18, hip: 14, sh: 20 },
  { thigh: 38, shin: 40, torso: 42, upper: 30, fore: 32, neck: 10, head: 18, hip: 5, sh: 8 },
  { thigh: 52, shin: 54, torso: 52, upper: 52, fore: 54, neck: 16, head: 15, hip: 5, sh: 8 },
];
export type Joints = { pelvis: V; mid: V; chest: V; neck: V; head: V; hang: number; lean: number; shN: V; shF: V; elN: V; elF: V; haN: V; haF: V; hipN: V; hipF: V; knN: V; knF: V; anN: V; anF: V; w: number; tip: V; butt: V; e: number; ward?: boolean };
const RAD = Math.PI / 180;
const ik = (a: V, b: V, l1: number, l2: number, side: number): [V, V] => {
  let d = dist(a, b); const max = (l1 + l2) * 1.14, full = l1 + l2;
  if (d > max) { b = [a[0] + ((b[0] - a[0]) * max) / d, a[1] + ((b[1] - a[1]) * max) / d]; d = max; }
  const s = d > full ? d / full : 1, p = l1 * s, q = l2 * s, dd = Math.max(1, d), x = (p * p - q * q + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, p * p - x * x)), ux = (b[0] - a[0]) / dd, uy = (b[1] - a[1]) / dd;
  return [[a[0] + ux * x - uy * h * side, a[1] + uy * x + ux * h * side], b];
};
export const veiled = (j: Joints, r: number) => { if (j.ward) return false; const c = j.head; return [[j.shN, j.elN], [j.elN, j.haN]].some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / Math.max(1, dx * dx + dy * dy))); return Math.hypot(a[0] + dx * t - c[0], a[1] + dy * t - c[1]) < r; }); };
export const solve = (f: Frame, p: Pose, ground = false): Joints => {
  const leg = f.thigh + f.shin, arm = f.upper + f.fore, L = leg / 100, A = arm / 100;
  const pelvis: V = [p[X.px] * L, leg * 0.96 + 7 + p[X.py] * L], lean = -p[X.lean] * RAD, bend = p[X.bend] * RAD;
  const mid = at(pelvis, 0, f.torso * 0.5, lean + bend * 0.5), chest = at(mid, 0, f.torso * 0.5, lean - bend * 0.7);
  const cl = lean - bend * 0.5, neck = at(chest, f.neck > 20 ? 12 : 1, f.neck, cl * 0.7), hang = p[X.hd] * RAD + cl * 0.55, head = at(neck, f.head * 0.16, f.head * 0.82, hang);
  const tw = p[X.tw] / 14, shN = at(chest, -f.sh * 0.55 + tw * 7, -2, cl), shF = at(chest, f.sh * 0.8 - tw * 7, -1, cl), hipN: V = add(pelvis, -f.hip * 0.6 + tw * 2, -2), hipF: V = add(pelvis, f.hip * 0.7 - tw * 2, -1);
  const w0 = p[X.w] * RAD, nt: V = [chest[0] + p[X.nhx] * A, chest[1] + p[X.nhy] * A], [elN, haN] = ik(shN, nt, f.upper, f.fore, -1);
  const ft: V = p[X.fhx] === ON ? [haN[0] + Math.cos(w0) * 34, haN[1] + Math.sin(w0) * 34] : [chest[0] + p[X.fhx] * A, chest[1] + p[X.fhy] * A], [elF, haF] = ik(shF, ft, f.upper, f.fore, -1);
  const [knN, anN] = ik(hipN, [p[X.nfx] * L, p[X.nfy] * L + 9], f.thigh, f.shin, 1), [knF, anF] = ik(hipF, [p[X.ffx] * L, p[X.ffy] * L + 9], f.thigh, f.shin, 1);
  const len = p[X.L]; let w = p[X.w] * RAD; if (ground && f.pole && haN[1] + Math.sin(w) * (len + 16) < 5) w = Math.cos(w) < 0 ? Math.PI - Math.asin(Math.max(-1, (5 - haN[1]) / (len + 16))) : Math.asin(Math.max(-1, (5 - haN[1]) / (len + 16)));
  const tip: V = [haN[0] + Math.cos(w) * len, haN[1] + Math.sin(w) * len], bl = lerp(150, 60, Math.min(1, Math.max(0, (len - 50) / 110))), butt: V = [haN[0] - Math.cos(w) * bl, haN[1] - Math.sin(w) * bl];
  return { pelvis, mid, chest, neck, head, hang, lean: cl, shN, shF, elN, elF, haN, haF, hipN, hipF, knN, knF, anN, anF, w, tip, butt, e: p[X.e] };
};
export const pivot = (f: Frame, p: Pose, deg: number) => {
  const L = (f.thigh + f.shin) / 100, c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), hy = 96 - 2 / L + p[X.py];
  const turn = (ix: number, iy: number, ox: number, oy: number) => { if (p[ix] === ON) return; const x = p[ix] - ox, y = p[iy] - oy; p[ix] = ox + x * c + y * s; p[iy] = oy - x * s + y * c; };
  turn(X.nhx, X.nhy, 0, 0); turn(X.fhx, X.fhy, 0, 0); turn(X.nfx, X.nfy, p[X.px], hy); turn(X.ffx, X.ffy, p[X.px], hy); p[X.lean] += deg;
};
export class Chain {
  p: [number, number][]; q: [number, number][]; n: number; seg: number; drag: number; weight: number; stiff: number;
  constructor(n: number, seg: number, drag = 0.9, weight = 0.5, stiff = 0.1) { this.n = n; this.seg = seg; this.drag = drag; this.weight = weight; this.stiff = stiff; this.p = Array.from({ length: n }, () => [0, 0]); this.q = Array.from({ length: n }, () => [0, 0]); }
  reset(a: V, dir: V) { for (let i = 0; i < this.n; i++) { this.p[i] = [a[0] + dir[0] * this.seg * i, a[1] + dir[1] * this.seg * i]; this.q[i] = [this.p[i][0], this.p[i][1]]; } }
  carry(a: V) { const dx = a[0] - this.p[0][0], dy = a[1] - this.p[0][1]; for (let i = 0; i < this.n; i++) { this.p[i][0] += dx; this.p[i][1] += dy; this.q[i][0] += dx; this.q[i][1] += dy; } }
  step(a: V, dir: V, wind: number, floor = 3, limit = 0.75) {
    const jx = a[0] - this.p[0][0], jy = a[1] - this.p[0][1]; if (Math.hypot(jx, jy) > 150) this.reset(a, dir);
    else for (let i = 1; i < this.n; i++) { const g = 0.72 - i * 0.05; this.p[i][0] += jx * g; this.p[i][1] += jy * g; this.q[i][0] += jx * g; this.q[i][1] += jy * g; }
    this.p[0] = [a[0], a[1]];
    for (let i = 1; i < this.n; i++) { const p = this.p[i], q = this.q[i], vx = Math.max(-9, Math.min(9, (p[0] - q[0]) * this.drag)), vy = Math.max(-9, Math.min(9, (p[1] - q[1]) * this.drag)); this.q[i] = [p[0], p[1]]; const tx = this.p[i - 1][0] + dir[0] * this.seg, ty = this.p[i - 1][1] + dir[1] * this.seg, st = this.stiff / Math.sqrt(i); this.p[i] = [p[0] + vx + wind * (0.4 + i * 0.12) + (tx - p[0]) * st, p[1] + vy - this.weight + (ty - p[1]) * st]; }
    let base = Math.atan2(dir[1], dir[0]);
    for (let i = 1; i < this.n; i++) { const o = this.p[i - 1], b = this.p[i], wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)), d = wrap(Math.atan2(b[1] - o[1], b[0] - o[0]) - base), g = base + Math.max(-limit, Math.min(limit, d)); b[0] = o[0] + Math.cos(g) * this.seg; b[1] = Math.max(floor, o[1] + Math.sin(g) * this.seg); base = Math.atan2(dir[1], dir[0]) + wrap(g - Math.atan2(dir[1], dir[0])) * 0.8; }
  }
}
