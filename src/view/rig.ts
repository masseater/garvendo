import { add, at, dist, lerp, type V } from "./geo.ts";
import { X, type Pose } from "./pose.ts";
export type Frame = { thigh: number; shin: number; torso: number; upper: number; fore: number; neck: number; head: number; hip: number; sh: number; pole?: number };
export const FRAMES: Frame[] = [
  { thigh: 52, shin: 52, torso: 60, upper: 40, fore: 42, neck: 14, head: 17, hip: 6, sh: 9, pole: 118 },
  { thigh: 46, shin: 46, torso: 70, upper: 46, fore: 50, neck: 23, head: 18, hip: 14, sh: 20 },
  { thigh: 38, shin: 40, torso: 42, upper: 30, fore: 32, neck: 10, head: 18, hip: 5, sh: 8 },
  { thigh: 52, shin: 54, torso: 52, upper: 52, fore: 54, neck: 16, head: 15, hip: 5, sh: 8 },
];
export type Joints = { pelvis: V; mid: V; chest: V; neck: V; head: V; hang: number; lean: number; shN: V; shF: V; elN: V; elF: V; haN: V; haF: V; hipN: V; hipF: V; knN: V; knF: V; anN: V; anF: V; w: number; tip: V; butt: V; e: number; ward?: boolean; hip: number; sho: number; side: number; roll: number; sway: number; look: number; zN: number; zF: number; wz: number; on: number; pitch: [number, number]; free: [boolean, boolean]; toe: [number, number] };
const RAD = Math.PI / 180;
export const twist = (tw: number) => 68 * Math.tanh((tw * 3.1) / 68);
const lerpV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export type Ground = { n: V; f: V; pitch: [number, number]; free: [boolean, boolean] };
export const ik = (a: V, b: V, l1: number, l2: number, side: number): [V, V] => {
  let d = dist(a, b); const max = (l1 + l2) * 1.14, full = l1 + l2;
  if (d > max) { b = [a[0] + ((b[0] - a[0]) * max) / d, a[1] + ((b[1] - a[1]) * max) / d]; d = max; }
  const s = d > full ? d / full : 1, p = l1 * s, q = l2 * s, dd = Math.max(1, d), x = (p * p - q * q + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, p * p - x * x)), ux = (b[0] - a[0]) / dd, uy = (b[1] - a[1]) / dd;
  return [[a[0] + ux * x - uy * h * side, a[1] + uy * x + ux * h * side], b];
};
export const veiled = (j: Joints, r: number) => { if (j.ward) return false; const c = j.head; return [[j.shN, j.elN], [j.elN, j.haN]].some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / Math.max(1, dx * dx + dy * dy))); return Math.hypot(a[0] + dx * t - c[0], a[1] + dy * t - c[1]) < r; }); };
export const solve = (f: Frame, p: Pose, ground = false, feet?: Ground): Joints => {
  const leg = f.thigh + f.shin, arm = f.upper + f.fore, L = leg / 100, A = arm / 100;
  const pelvis: V = [p[X.px] * L, leg * 0.96 + 7 + p[X.py] * L], lean = -p[X.lean] * RAD, bend = p[X.bend] * RAD;
  const mid = at(pelvis, 0, f.torso * 0.5, lean + bend * 0.5), chest = at(mid, 0, f.torso * 0.5, lean - bend * 0.7);
  const cl = lean - bend * 0.5, loll = Math.max(0, Math.min(1, (cl - 0.95) / 0.45)), neck = at(chest, f.neck > 20 ? 12 - 7 * loll : 1, f.neck, cl * (0.7 + 0.48 * loll)), hang = p[X.hd] * RAD + cl * 0.55, head = at(neck, f.head * 0.16, f.head * 0.82, hang);
  const tw = p[X.tw] / 14, shN = at(chest, -f.sh * 0.55 + tw * 7, -2, cl), shF = at(chest, f.sh * 0.8 - tw * 7, -1, cl), hipN: V = add(pelvis, -f.hip * 0.6 + tw * 2, -2), hipF: V = add(pelvis, f.hip * 0.7 - tw * 2, -1);
  const w0 = p[X.w] * RAD, nt: V = [chest[0] + p[X.nhx] * A, chest[1] + p[X.nhy] * A], [elN, haN] = ik(shN, nt, f.upper, f.fore, -1);
  const near = Math.cos(p[X.wz] * RAD), on = p[X.on], ft: V = lerpV([chest[0] + p[X.fhx] * A, chest[1] + p[X.fhy] * A], [haN[0] + Math.cos(w0) * 34 * near, haN[1] + Math.sin(w0) * 34], on), [elF, haF] = ik(shF, ft, f.upper, f.fore, -1);
  const [knN, anN] = ik(hipN, feet ? [feet.n[0], feet.n[1] + 9] : [p[X.nfx] * L, p[X.nfy] * L + 9], f.thigh, f.shin, 1), [knF, anF] = ik(hipF, feet ? [feet.f[0], feet.f[1] + 9] : [p[X.ffx] * L, p[X.ffy] * L + 9], f.thigh, f.shin, 1);
  const len = p[X.L]; let w = p[X.w] * RAD; if (ground && f.pole && haN[1] + Math.sin(w) * (len + 16) < 5) w = Math.cos(w) < 0 ? Math.PI - Math.asin(Math.max(-1, (5 - haN[1]) / (len + 16))) : Math.asin(Math.max(-1, (5 - haN[1]) / (len + 16)));
  const tip: V = [haN[0] + Math.cos(w) * near * len, haN[1] + Math.sin(w) * len], bl = lerp(150, 60, Math.min(1, Math.max(0, (len - 50) / 110))), butt: V = [haN[0] - Math.cos(w) * near * bl, haN[1] - Math.sin(w) * bl];
  return { pelvis, mid, chest, neck, head, hang, lean: cl, shN, shF, elN, elF, haN, haF, hipN, hipF, knN, knF, anN, anF, w, tip, butt, e: p[X.e], hip: twist(p[X.hip]) * 0.6, sho: twist(p[X.tw]), side: p[X.side], roll: 0, sway: 0, look: p[X.hy], zN: p[X.nhz] * A, zF: p[X.fhz] * A, wz: p[X.wz] * RAD, on: p[X.on], pitch: feet?.pitch ?? [0, 0], free: feet?.free ?? [p[X.nfy] > 4, p[X.ffy] > 4], toe: [p[X.nfz] * L, p[X.ffz] * L] };
};
export const unsolve = (f: Frame, j: Joints, was: Pose): Pose => {
  const L = (f.thigh + f.shin) / 100, A = (f.upper + f.fore) / 100, p = was.slice(), tilt = (a: V, b: V) => Math.atan2(a[0] - b[0], b[1] - a[1]), wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)), t1 = tilt(j.pelvis, j.mid), t2 = t1 + wrap(tilt(j.mid, j.chest) - t1), bend = (t1 - t2) / 1.2, lean = t1 - bend * 0.5, cl = lean - bend * 0.5;
  p[X.px] = j.pelvis[0] / L; p[X.py] = (j.pelvis[1] - 7) / L - 96; p[X.lean] = -lean / RAD; p[X.bend] = bend / RAD; p[X.hd] = wrap(tilt(j.neck, j.head) - cl * 0.55) / RAD; p[X.nhx] = (j.haN[0] - j.chest[0]) / A; p[X.nhy] = (j.haN[1] - j.chest[1]) / A; p[X.fhx] = (j.haF[0] - j.chest[0]) / A; p[X.fhy] = (j.haF[1] - j.chest[1]) / A; p[X.w] = j.w / RAD; p[X.nfx] = j.anN[0] / L; p[X.nfy] = Math.max(0, (j.anN[1] - 9) / L); p[X.ffx] = j.anF[0] / L; p[X.ffy] = Math.max(0, (j.anF[1] - 9) / L); return p;
};
export const pivot = (f: Frame, p: Pose, deg: number) => {
  const L = (f.thigh + f.shin) / 100, c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), hy = 96 - 2 / L + p[X.py];
  const turn = (ix: number, iy: number, ox: number, oy: number) => { const x = p[ix] - ox, y = p[iy] - oy; p[ix] = ox + x * c + y * s; p[iy] = oy - x * s + y * c; };
  turn(X.nhx, X.nhy, 0, 0); turn(X.fhx, X.fhy, 0, 0); turn(X.nfx, X.nfy, p[X.px], hy); turn(X.ffx, X.ffy, p[X.px], hy); p[X.lean] += deg;
};
