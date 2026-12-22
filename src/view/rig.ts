import { add, at, dist, lerp, type V } from "./geo.ts";
import { ON, X, type Pose } from "./pose.ts";
export type Frame = { thigh: number; shin: number; torso: number; upper: number; fore: number; neck: number; head: number; hip: number; sh: number; pole?: number };
export const FRAMES: Frame[] = [
  { thigh: 52, shin: 52, torso: 60, upper: 40, fore: 42, neck: 14, head: 17, hip: 6, sh: 9, pole: 118 },
  { thigh: 46, shin: 46, torso: 70, upper: 46, fore: 50, neck: 23, head: 18, hip: 14, sh: 20 },
  { thigh: 38, shin: 40, torso: 42, upper: 30, fore: 32, neck: 10, head: 18, hip: 5, sh: 8 },
  { thigh: 52, shin: 54, torso: 52, upper: 52, fore: 54, neck: 16, head: 15, hip: 5, sh: 8 },
];
export type Joints = { pelvis: V; mid: V; chest: V; neck: V; head: V; hang: number; lean: number; shN: V; shF: V; elN: V; elF: V; haN: V; haF: V; hipN: V; hipF: V; knN: V; knF: V; anN: V; anF: V; w: number; tip: V; butt: V; e: number };
const RAD = Math.PI / 180;
const ik = (a: V, b: V, l1: number, l2: number, side: number): [V, V] => {
  let d = dist(a, b); const max = (l1 + l2) * 1.14, full = l1 + l2;
  if (d > max) { b = [a[0] + ((b[0] - a[0]) * max) / d, a[1] + ((b[1] - a[1]) * max) / d]; d = max; }
  const s = d > full ? d / full : 1, p = l1 * s, q = l2 * s, dd = Math.max(1, d), x = (p * p - q * q + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, p * p - x * x)), ux = (b[0] - a[0]) / dd, uy = (b[1] - a[1]) / dd;
  return [[a[0] + ux * x - uy * h * side, a[1] + uy * x + ux * h * side], b];
};
export const solve = (f: Frame, p: Pose): Joints => {
  const leg = f.thigh + f.shin, arm = f.upper + f.fore, L = leg / 100, A = arm / 100;
  const pelvis: V = [p[X.px] * L, leg * 0.96 + 7 + p[X.py] * L], lean = -p[X.lean] * RAD, bend = p[X.bend] * RAD;
  const mid = at(pelvis, 0, f.torso * 0.5, lean + bend * 0.5), chest = at(mid, 0, f.torso * 0.5, lean - bend * 0.7);
  const cl = lean - bend * 0.5, neck = at(chest, f.neck > 20 ? 12 : 1, f.neck, cl * 0.7), hang = p[X.hd] * RAD + cl * 0.55, head = at(neck, f.head * 0.16, f.head * 0.82, hang);
  const tw = p[X.tw] / 14, shN = at(chest, -f.sh * 0.55 + tw * 7, -2, cl), shF = at(chest, f.sh * 0.8 - tw * 7, -1, cl), hipN: V = add(pelvis, -f.hip * 0.6 + tw * 2, -2), hipF: V = add(pelvis, f.hip * 0.7 - tw * 2, -1);
  const w = p[X.w] * RAD, nt: V = [chest[0] + p[X.nhx] * A, chest[1] + p[X.nhy] * A], [elN, haN] = ik(shN, nt, f.upper, f.fore, -1);
  const ft: V = p[X.fhx] === ON ? [haN[0] + Math.cos(w) * 34, haN[1] + Math.sin(w) * 34] : [chest[0] + p[X.fhx] * A, chest[1] + p[X.fhy] * A], [elF, haF] = ik(shF, ft, f.upper, f.fore, -1);
  const [knN, anN] = ik(hipN, [p[X.nfx] * L, p[X.nfy] * L + 9], f.thigh, f.shin, 1), [knF, anF] = ik(hipF, [p[X.ffx] * L, p[X.ffy] * L + 9], f.thigh, f.shin, 1);
  const len = p[X.L], tip: V = [haN[0] + Math.cos(w) * len, haN[1] + Math.sin(w) * len], bl = lerp(150, 60, Math.min(1, Math.max(0, (len - 50) / 110))), butt: V = [haN[0] - Math.cos(w) * bl, haN[1] - Math.sin(w) * bl];
  return { pelvis, mid, chest, neck, head, hang, lean: cl, shN, shF, elN, elF, haN, haF, hipN, hipF, knN, knF, anN, anF, w, tip, butt, e: p[X.e] };
};
export class Chain {
  p: [number, number][]; q: [number, number][]; n: number; seg: number; drag: number; weight: number; stiff: number;
  constructor(n: number, seg: number, drag = 0.9, weight = 0.5, stiff = 0.1) { this.n = n; this.seg = seg; this.drag = drag; this.weight = weight; this.stiff = stiff; this.p = Array.from({ length: n }, () => [0, 0]); this.q = Array.from({ length: n }, () => [0, 0]); }
  reset(a: V, dir: V) { for (let i = 0; i < this.n; i++) { this.p[i] = [a[0] + dir[0] * this.seg * i, a[1] + dir[1] * this.seg * i]; this.q[i] = [this.p[i][0], this.p[i][1]]; } }
  step(a: V, dir: V, wind: number, floor = 3) {
    if (Math.hypot(this.p[0][0] - a[0], this.p[0][1] - a[1]) > 150) this.reset(a, dir);
    this.p[0] = [a[0], a[1]];
    for (let i = 1; i < this.n; i++) { const p = this.p[i], q = this.q[i], vx = (p[0] - q[0]) * this.drag, vy = (p[1] - q[1]) * this.drag; this.q[i] = [p[0], p[1]]; const tx = this.p[i - 1][0] + dir[0] * this.seg, ty = this.p[i - 1][1] + dir[1] * this.seg, st = this.stiff / i; this.p[i] = [p[0] + vx + wind * (0.4 + i * 0.12) + (tx - p[0]) * st, p[1] + vy - this.weight + (ty - p[1]) * st]; }
    for (let r = 0; r < 4; r++) for (let i = 1; i < this.n; i++) { const a0 = this.p[i - 1], b = this.p[i], dx = b[0] - a0[0], dy = b[1] - a0[1], d = Math.hypot(dx, dy) || 1, k = (d - this.seg) / d; if (i === 1) { b[0] -= dx * k; b[1] -= dy * k; } else { a0[0] += dx * k * 0.35; a0[1] += dy * k * 0.35; b[0] -= dx * k * 0.65; b[1] -= dy * k * 0.65; } if (b[1] < floor) b[1] = floor; }
  }
}
