import type { P3 } from "./sdf.ts";
import type { Seg } from "./mesh.ts";
export const B = { PEL: 0, RIB: 1, COL: 2, HEAD: 3, UN: 4, FN: 5, GN: 6, UF: 7, FF: 8, GF: 9, TN: 10, SN: 11, ON: 12, TF: 13, SF: 14, OF: 15, TOOL: 16 } as const;
export const BONES = 17;
export type Build = { thigh: number; shin: number; torso: number; upper: number; fore: number; neck: number; head: number; sw: number; hw: number };
export const BUILD: Build[] = [
  { thigh: 52, shin: 52, torso: 60, upper: 36, fore: 34, neck: 14, head: 17, sw: 21, hw: 9 },
  { thigh: 46, shin: 46, torso: 70, upper: 42, fore: 40, neck: 23, head: 18, sw: 33, hw: 13 },
  { thigh: 38, shin: 40, torso: 42, upper: 28, fore: 27, neck: 10, head: 16, sw: 15.5, hw: 7 },
  { thigh: 52, shin: 54, torso: 52, upper: 42, fore: 42, neck: 16, head: 15, sw: 19, hw: 8 },
];
export type Rest = { pelvis: P3; mid: P3; chest: P3; neck: P3; head: P3; sh: P3; el: P3; ha: P3; hip: P3; kn: P3; an: P3 };
export const rest = (b: Build): Rest => {
  const hy = b.thigh + b.shin + 9, py = hy + 2, cy = py + b.torso, ny = cy + b.neck, nx = b.neck > 20 ? 8 : 1, sh: P3 = [-1, cy - 4, b.sw], el: P3 = [-1, sh[1] - b.upper * 0.93, sh[2] + b.upper * 0.367];
  return { pelvis: [0, py, 0], mid: [0, py + b.torso / 2, 0], chest: [0, cy, 0], neck: [nx, ny, 0], head: [nx + b.head * 0.16, ny + b.head * 0.82, 0], sh, el, ha: [el[0] + b.fore * 0.1, el[1] - b.fore * 0.95, el[2] + b.fore * 0.29], hip: [0, hy, b.hw], kn: [0.5, hy - b.thigh, b.hw + 1], an: [0, 9, b.hw + 2] };
};
const flip = (p: P3): P3 => [p[0], p[1], -p[2]];
const past = (a: P3, b: P3, n: number): P3 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [b[0] + ((b[0] - a[0]) / l) * n, b[1] + ((b[1] - a[1]) / l) * n, b[2] + ((b[2] - a[2]) / l) * n]; };
export const segments = (b: Build): Seg[] => {
  const r = rest(b), arm = [[r.sh, r.el], [r.el, r.ha], [r.ha, past(r.el, r.ha, 12)]] as Seg[], leg = [[r.hip, r.kn], [r.kn, r.an], [r.an, [18, 6, r.an[2]]]] as unknown as Seg[], far = (s: Seg): Seg => [flip(s[0]), flip(s[1])];
  return [[r.pelvis, r.mid], [r.mid, r.chest], [r.chest, r.neck], [r.neck, [r.head[0], r.head[1] + b.head, 0]], ...arm, ...arm.map(far), ...leg, ...leg.map(far), [[0, 0, 0], [0, -200, 0]]];
};
