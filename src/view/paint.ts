import { add, angle, at, Group, lerp, loop, MAT, Mesh, mixV, ribbon, rot, smooth, stroke, type V } from "./geo.ts";
import { BONE, INK, IRON, PAPER, SOOT, WOOD, type Dress, type Rgb } from "./palette.ts";
import { FACE } from "./pose.ts";
import { Chain, veiled, type Joints } from "./rig.ts";

export class Pen {
  constructor(public m: Mesh, public x: number, public y: number, public f: number, public sx = 1, public sy = 1) {}
  w = (p: V): V => [this.x + p[0] * this.f * this.sx, this.y + p[1] * this.sy];
  l = (p: V): V => [(p[0] - this.x) / this.f, p[1] - this.y];
  group = () => new Brush(this);
  line(p: V[], w: number[], c: Rgb = INK, mat: number = MAT.LINE, seg = 4) { stroke(this.m, p.map(this.w), w, c, mat, seg); }
  fill(p: V[], c: Rgb, mat: number = MAT.LINE, seg = 1) { const q = (seg > 1 ? loop(p, seg) : p).map(this.w); this.m.poly(q, c, mat); }
}
class Brush extends Group {
  constructor(public pen: Pen) { super(); }
  limb(p: V[], w: number[], c: Rgb, a = true, b = true, seg = 5) { return super.limb(p.map(this.pen.w), w, c, a, b, seg); }
  form(p: V[], c: Rgb, flat = 0, seg = 4) { return super.form(p.map(this.pen.w), c, flat, seg); }
  raw(p: V[], w: number[], c: Rgb, a = true, b = true, seg = 4) { return super.limb(p, w, c, a, b, seg); }
  done(line?: number) { this.put(this.pen.m, line); return this; }
}
export type Wear = Record<string, Chain>;
const seg3 = (a: V, b: V, c: V, bow = 0): V[] => { const m1 = mixV(a, b, 0.55), m2 = mixV(b, c, 0.45), n = angle(a, c) + Math.PI / 2; return [a, add(m1, Math.cos(n) * bow, Math.sin(n) * bow), b, add(m2, -Math.cos(n) * bow * 0.4, -Math.sin(n) * bow * 0.4), c]; };
const boot = (g: Brush, an: V, kn: V, c: Rgb, len: number, h: number, sole = true) => {
  const lift = an[1] - 9, sa = angle(kn, an) + Math.PI / 2, a = lift < 3 ? 0 : lerp(0, sa, Math.min(1, lift / 22)), o = an, P = (x: number, y: number) => at(o, x, y, a);
  g.form([P(-h * 0.75, h * 0.5), P(-h * 0.85, -h * 0.55), P(-h * 0.5, -9), P(len * 0.6, -9), P(len, -8), P(len * 1.02, -2), P(len * 0.62, h * 0.18), P(h * 0.7, h * 0.55)], c, 0.2, 3);
  return () => { if (sole) g.pen.line([P(-h * 0.7, -7), P(len * 0.3, -6.5), P(len * 0.95, -6)], [1.2, 1.6, 1.2]); };
};
const fist = (g: Brush, h: V, from: V, r: number, c: Rgb) => { const a = angle(from, h), P = (x: number, y: number) => at(h, x * r, y * r, a); g.form([P(-0.8, 0.75), P(0.3, 1), P(1.15, 0.7), P(1.3, -0.1), P(1.05, -0.85), P(0.1, -1.05), P(-0.8, -0.7)], c, 0.1, 3); return () => { for (const y of [0.35, -0.05, -0.45]) g.pen.line([P(0.55, y), P(1.18, y * 0.95)], [0.6, 1.1]); g.pen.line([P(-0.1, -0.5), P(0.5, -0.75), P(0.9, -0.45)], [0.5, 1.1, 0.6]); }; };
const palm = (g: Brush, h: V, from: V, r: number, c: Rgb, spread = 1, curl = 0) => {
  const a = angle(from, h), P = (x: number, y: number) => at(h, x * r, y * r, a);
  g.form([P(-0.9, 0.6), P(0.1, 0.85), P(0.9, 0.7), P(1, -0.1), P(0.8, -0.75), P(-0.2, -0.8), P(-0.9, -0.55)], c, 0.1, 3);
  [[0.7, 0.55], [0.32, 0.2], [-0.05, -0.15], [-0.45, -0.5]].forEach(([y, s], i) => { const L = [1.5, 1.8, 1.7, 1.3][i], t = s * spread; g.limb([P(0.7, y), P(0.7 + L * 0.5, y + t * 0.5), P(0.7 + L * (1 - curl * 0.5), y + t - curl * 0.9)], [r * 0.27, r * 0.24, r * 0.15], c, true, true, 3); });
  g.limb([P(-0.1, 0.6), P(0.5, 1.2), P(1, 1.5 * spread + 0.2)], [r * 0.3, r * 0.26, r * 0.17], c, true, true, 3);
};
export const face = (pen: Pen, o: V, a: number, r: number, e: number, skin: Rgb, opt: { beard?: Rgb; mask?: boolean; young?: boolean; lash?: boolean } = {}) => {
  const P = (x: number, y: number) => at(o, x * r, y * r, a), g = pen.group();
  const open = e === FACE.shout ? 0.22 : e === FACE.pain ? 0.12 : 0, jaw = opt.mask ? 0.2 : opt.young ? -0.08 : 0;
  g.form([P(-0.15, 1.05), P(0.5, 0.92), P(0.84, 0.42), P(0.8, 0.12), P(opt.mask ? 1.34 : 1.1, -0.16), P(0.92, -0.32), P(0.86, -0.62 - open), P(0.56, -1.0 - jaw - open), P(0.02, -0.78 - open * 0.5), P(-0.55, -0.4), P(-0.95, 0.1), P(-0.8, 0.72)], skin, 0.62, 4);
  g.done();
  const L = (p: [number, number][], w: number[], c: Rgb = INK) => pen.line(p.map(([x, y]) => P(x, y)), w.map((v) => v * r / 17), c);
  if (e === FACE.shut || (e === FACE.pain && opt.mask)) { L([[0.22, 0.06], [0.44, -0.04], [0.62, 0.06]], [0.6, 1.9, 0.6]); L([[0.74, 0.04], [0.86, -0.02]], [1.4, 0.6]); }
  else if (e === FACE.pain) { L([[0.18, 0.24], [0.52, 0.08], [0.2, -0.06]], [0.6, 2.1, 0.6]); L([[0.94, 0.2], [0.74, 0.08], [0.92, -0.04]], [0.6, 1.6, 0.6]); }
  else {
    const q = e === FACE.grit || e === FACE.shout ? 0.055 : e === FACE.smirk ? 0.01 : 0;
    pen.fill([P(0.16, 0.12), P(0.34, 0.24 - q), P(0.6, 0.18 - q * 2), P(0.66, 0.06), P(0.44, -0.06), P(0.22, 0)], BONE, MAT.LINE, 3);
    pen.fill([P(0.4, 0.2 - q), P(0.58, 0.18 - q), P(0.6, 0.02), P(0.44, -0.03), P(0.38, 0.06)], INK, MAT.LINE, 2);
    L([[0.1, 0.14], [0.34, 0.27 - q], [0.68, 0.17 - q * 2]], [0.5, 2, 1]); L([[0.76, 0.18 - q], [0.93, 0.18]], [1.7, 0.7]); L([[0.8, 0.14], [0.86, 0]], [1.8, 1.2]);
    if (opt.lash) L([[0.12, 0.15], [-0.02, 0.24]], [1.5, 0.3]);
  }
  const b = e === FACE.grit || e === FACE.shout ? [0.52, 0.3] : e === FACE.pain ? [0.34, 0.52] : e === FACE.smirk ? [0.5, 0.42] : [0.46, 0.4];
  L([[0.08, b[0]], [0.4, b[0] - 0.02], [0.7, b[1]]], [0.7, opt.beard ? 3 : 2.3, 1.7]); L([[0.8, b[1]], [0.96, b[1] + 0.09]], [1.7, 0.7]);
  L([[0.92, 0.06], [opt.mask ? 1.24 : 1.03, -0.14], [0.88, -0.2]], [0.4, 0.9, 1.2]);
  if (opt.beard) { const bg = pen.group(); bg.form([P(-0.62, 0.02), P(-0.1, -0.22), P(0.4, -0.3), P(0.9, -0.26), P(1.02, -0.62 - open), P(0.72, -1.42 - open), P(0.1, -1.3 - open), P(-0.5, -0.7)], opt.beard, 0, 3); bg.done(1.8); }
  if (e === FACE.shout) { pen.fill([P(0.42, -0.42), P(0.86, -0.4), P(0.82, -0.74), P(0.6, -0.86), P(0.44, -0.7)], INK, MAT.LINE, 3); L([[0.5, -0.45], [0.8, -0.44]], [1.2, 1.2], BONE); }
  else if (e === FACE.grit) { pen.fill([P(0.4, -0.42), P(0.88, -0.38), P(0.86, -0.6), P(0.42, -0.62)], INK, MAT.LINE, 2); L([[0.48, -0.51], [0.82, -0.49]], [1.8, 1.6], BONE); }
  else if (e === FACE.pain) { pen.fill([P(0.5, -0.45), P(0.84, -0.42), P(0.78, -0.76), P(0.54, -0.72)], INK, MAT.LINE, 3); }
  else if (e === FACE.smirk) L([[0.42, -0.44], [0.66, -0.5], [0.92, -0.38]], [0.6, 1.5, 0.7]);
  else L([[0.5, -0.5], [0.72, -0.49], [0.88, -0.47]], [0.6, 1.3, 0.7]);
  if (!opt.beard && !opt.young) L([[0.26, -0.22], [0.36, -0.36]], [0.3, 0.8]);
  return P;
};
const folds = (pen: Pen, a: V, b: V, w: number, n = 3) => { const t = angle(a, b), nx = -Math.sin(t), ny = Math.cos(t); for (let i = 0; i < n; i++) { const o = mixV(a, b, 0.25 + i * 0.24), s = i % 2 ? 1 : -1; pen.line([add(o, nx * w * s, ny * w * s), add(o, nx * w * s * 0.25 + Math.cos(t) * 5, ny * w * s * 0.25 + Math.sin(t) * 5)], [1.5, 0.3]); } };

type Paint = (pen: Pen, j: Joints, d: Dress, w: Wear) => void;
const sleeve = (g: Brush, sh: V, el: V, ha: V, w: number[], c: Rgb) => g.limb(seg3(sh, el, ha), w, c);
const odel: Paint = (pen, j, d, w) => {
  const back = w.coatB.p, mid = w.coatM.p, front = w.coatF.p, braid = w.hair.p, dark = d.main.map((v) => v * 0.72) as unknown as Rgb;
  let g = pen.group(); g.raw(braid as unknown as V[], [6, 7, 6.5, 6, 4.5, 2], d.hair, true, true); g.done(); braid.forEach((p, i) => { if (i > 1 && i < 5) stroke(pen.m, [[p[0] - 5, p[1] + 3], [p[0] + 1, p[1] - 1], [p[0] + 5, p[1] + 3]], [0.5, 1.5, 0.5]); });
  g = pen.group(); sleeve(g, j.shF, j.elF, j.haF, [9.5, 9, 8.5, 8, 7.5], dark); g.done(); folds(pen, j.shF, j.elF, 8, 2);
  g = pen.group(); g.limb(seg3(j.hipF, j.knF, j.anF, 1), [11, 10, 8.5, 8.5, 7.5], SOOT); let s = boot(g, j.anF, j.knF, d.accent, 21, 13); g.done(); s();
  g = pen.group(); g.raw(back as unknown as V[], [10, 14, 17, 19, 20], dark, true, false); g.done();
  g = pen.group(); g.limb(seg3(j.hipN, j.knN, j.anN, 1), [12, 11, 9, 9.5, 8], SOOT); s = boot(g, j.anN, j.knN, d.accent, 22, 14); g.done(); s(); pen.line([add(j.anN, -10, 9), add(j.anN, 0, 7), add(j.anN, 10, 10)], [1, 1.8, 1]);
  g = pen.group(); g.raw(mid as unknown as V[], [11, 14, 15.5, 16, 16.5], d.main, true, false); g.raw(front as unknown as V[], [8, 11, 13, 14, 13.5], d.main, true, false);
  g.limb([j.pelvis, j.mid, j.chest, mixV(j.chest, j.neck, 0.55)], [15, 13.5, 18.5, 9], d.main); g.done();
  stroke(pen.m, mid.map((p) => [p[0] + pen.f * 9, p[1]] as V), [0.4, 1.4, 1.7, 1.4, 0.8]); stroke(pen.m, mid.slice(1).map((p) => [p[0] - pen.f * 7, p[1]] as V), [0.3, 1.1, 1.3, 0.8]);
  const B = (x: number, y: number) => at(j.mid, x, y, j.lean); g = pen.group(); g.limb([B(-14, -14), B(0, -17), B(14, -13)], [3.6, 3.8, 3.4], d.accent); g.done(1.4); pen.fill([B(5, -11), B(11, -10), B(11, -20), B(5, -20)], d.sub, MAT.LINE);
  for (const y of [-2, 9, 20]) { pen.line([B(8, y), B(9, y)], [2.6, 2.6]); pen.line([B(8, y), B(8.6, y + 0.4)], [1.3, 1.3], d.accent); } pen.line([B(3, -10), B(3.5, 10), B(2, 28)], [0.6, 1.5, 0.8]);
  g = pen.group(); const C = (x: number, y: number) => at(j.chest, x, y, j.lean); g.form([C(-15, 8), C(-4, 14), C(9, 12), C(16, 3), C(9, -6), C(-3, -3), C(-14, -4)], d.sub, 0, 3); g.done(); pen.line([C(9, -5), C(3, 3), C(-2, 9)], [1.6, 1.2, 0.4]);
  g = pen.group(); g.limb([j.chest, j.neck, j.head], [6, 6.5, 6], d.skin); g.done(1.4);
  const crown = () => {
  const P = face(pen, j.head, j.hang, 16.5, j.e, d.skin, { lash: true });
  g = pen.group(); g.form([P(0.7, 0.62), P(0.2, 0.74), P(-0.4, 0.42), P(-0.62, -0.32), P(-1, -0.42), P(-1.06, 0.4), P(-0.7, 0.9)], d.hair, 0, 3); g.done(1.5);
  g = pen.group(); g.form([P(1.62, 0.52), P(1.0, 0.7), P(0.2, 0.72), P(-0.9, 0.36), P(-2.15, -0.5), P(-2.0, 0.05), P(-1.12, 0.86), P(-0.86, 1.5), P(-0.1, 1.86), P(0.62, 1.58), P(0.86, 1.06)], d.accent, 0, 4); g.done(); pen.line([P(0.86, 1), P(0.1, 1.08), P(-0.96, 0.82)], [1, 1.7, 1]); pen.line([P(-0.2, 1.8), P(-0.36, 1.3)], [0.4, 1.3]); pen.line([P(0.34, 1.66), P(0.3, 1.24)], [0.4, 1.1]);
  };
  const arms = () => {
  pole(pen, j);
  let g = pen.group(); const r1 = fist(g, j.haF, j.elF, 6.6, d.skin); g.done(1.7); r1();
  g = pen.group(); sleeve(g, j.shN, j.elN, j.haN, [10.5, 10, 9, 9, 8.5], d.main); g.done(); folds(pen, j.shN, j.elN, 9, 3); folds(pen, j.elN, j.haN, 8, 2);
  g = pen.group(); const cu = mixV(j.elN, j.haN, 0.8); g.limb([cu, mixV(j.elN, j.haN, 0.95)], [9.5, 9.5], d.sub); g.done(1.5); g = pen.group(); const r2 = fist(g, j.haN, j.elN, 7, d.skin); g.done(1.7); r2();
  };
  if (veiled(j, 19)) { arms(); crown(); } else { crown(); arms(); }
};
const pole = (pen: Pen, j: Joints) => {
  let g = pen.group(); g.limb([j.butt, j.haN, j.tip], [2.7, 2.9, 2.5], WOOD, true, true, 3); g.done(2);
  const T = (x: number, y: number) => at(j.tip, x, y, j.w); g = pen.group(); g.form([T(-10, 3.4), T(2, 3.6), T(20, 0.6), T(20, -0.8), T(2, -3.6), T(-10, -3.4)], IRON, 0, 1); g.limb([T(1, -2), T(7, -9), T(3, -17), T(-6, -16)], [3, 2.9, 2.3, 1], IRON, true, true, 4); g.done(1.7);
  pen.line([T(-10, 4), T(-10, -4)], [1.6, 1.6]);
};
const brunn: Paint = (pen, j, d, w) => {
  const sk2 = d.skin.map((v) => v * 0.82) as unknown as Rgb, dk = d.main.map((v) => v * 0.74) as unknown as Rgb;
  const arm = (sh: V, el: V, ha: V, c: Rgb, near: boolean) => { let g = pen.group(); g.limb(seg3(sh, el, ha, near ? 2 : 0), near ? [21, 19, 14, 19, 11] : [18, 17, 13, 17, 10], c); g.done(); const t = angle(el, ha), q = mixV(el, ha, 0.3); pen.line([at(q, -4, 10, t), at(q, 10, 6, t), at(q, 24, 6, t)], [0.5, 1.7, 0.4]); pen.line([mixV(sh, el, 0.35), mixV(sh, el, 0.8)], [0.4, 1.6]);
    g = pen.group(); g.limb([mixV(el, ha, 0.76), mixV(el, ha, 0.98)], [14.5, 13.5], d.accent); const open = pen.m && (j.e === FACE.shout); let r = () => {}; if (open) palm(g, add(ha, 0, 0), el, 12.5, d.accent, 0.8, 0.25); else r = fist(g, ha, el, 14.5, d.accent); g.done(); r(); pen.line([at(mixV(el, ha, 0.8), 0, 13, t), at(mixV(el, ha, 0.8), 0, -13, t)], [1.4, 1.4], d.sub); };
  arm(j.shF, j.elF, j.haF, sk2, false);
  let g = pen.group(); g.limb(seg3(j.hipF, j.knF, j.anF, 2), [20, 19, 15, 16, 13], dk); let s = boot(g, j.anF, j.knF, SOOT, 28, 17); g.done(); s();
  g = pen.group(); g.limb(seg3(j.hipN, j.knN, j.anN, 2), [22, 21, 16.5, 17.5, 14], d.main); s = boot(g, j.anN, j.knN, SOOT, 30, 18); g.done(); s(); folds(pen, j.knN, j.anN, 15, 3); g = pen.group(); const kn = j.knN; g.form([add(kn, -5, 11), add(kn, 13, 10), add(kn, 15, -9), add(kn, -3, -11)], d.sub, 0, 1); g.done(1.4);
  g = pen.group(); const C = (x: number, y: number) => at(j.chest, x, y, j.lean), M = (x: number, y: number) => at(j.mid, x, y, j.lean);
  g.limb([j.pelvis, M(4, -4), M(2, 14), C(-2, -6), C(-1, 12)], [28, 35, 38, 42, 24], d.sub); g.done();
  for (const y of [18, 6, -6]) pen.line([M(-36, y - 2), M(-14, y - 7), M(-2, y - 6)], [1.6, 1.3, 0.3]);
  g = pen.group(); g.form([at(j.pelvis, -29, -12, j.lean), M(-37, 0), M(-20, 6), M(14, 12), M(34, 10), M(37, -8), at(j.pelvis, 30, -12, j.lean), at(j.pelvis, 0, -22, j.lean)], d.main, 0, 4); g.done(); pen.line([at(j.pelvis, 8, -20, j.lean), M(12, -10)], [1.6, 0.5]);
  g = pen.group(); g.limb([M(-22, 4), C(-26, -4), C(-20, 14)], [4.2, 4.2, 4.2], d.main); g.limb([M(22, 10), C(18, -4), C(6, 16)], [4.2, 4.2, 4.2], d.main); g.done(1.6); pen.line([M(22, 9), M(22.5, 9)], [3.4, 3.4]); pen.line([M(22, 9), M(22.4, 9)], [1.8, 1.8], d.sub);
  const tw = w.towel.p; g = pen.group(); g.raw(tw as unknown as V[], [7.5, 8, 8.5, 9], BONE, true, false); g.done(); 
  g = pen.group(); g.limb([C(-26, 14), C(-6, 20), C(16, 14)], [10, 12, 10], BONE); g.done(); pen.line([C(-18, 20), C(-10, 12)], [0.4, 1.3]); pen.line([C(4, 22), C(6, 12)], [0.4, 1.3]);
  g = pen.group(); g.limb([C(0, 10), j.neck, j.head], [14, 13, 11], d.skin); g.done(1.4);
  const crown = () => {
  const P = face(pen, j.head, j.hang, 17, j.e, d.skin, { beard: d.hair });
  g = pen.group(); g.form([P(-0.32, 0.2), P(-0.1, 0.3), P(-0.02, -0.05), P(-0.2, -0.28), P(-0.4, -0.1)], d.skin, 0.2, 3); g.done(1.4);
  g = pen.group(); g.form([P(1.5, 0.62), P(0.9, 0.66), P(-0.2, 0.62), P(-1.08, 0.38), P(-1.3, 0.85), P(-0.8, 1.36), P(0.3, 1.42), P(1.02, 1.12)], d.accent, 0, 4); g.done(); pen.line([P(1.36, 0.72), P(0.7, 0.86), P(-0.1, 0.8)], [0.8, 1.6, 0.4], d.sub);
  };
  const arms = () => {
  arm(j.shN, j.elN, j.haN, d.skin, true);
  g = pen.group(); g.form([at(j.shN, -17, -10, j.lean), at(j.shN, -19, 10, j.lean), at(j.shN, -2, 20, j.lean), at(j.shN, 17, 10, j.lean), at(j.shN, 15, -9, j.lean), at(j.shN, 0, -14, j.lean)], d.sub, 0, 4); g.done(); pen.line([at(j.shN, 12, -8, j.lean), at(j.shN, 2, -4, j.lean)], [1.3, 0.3]);
  };
  if (veiled(j, 23)) { arms(); crown(); } else { crown(); arms(); }
};
const tecka: Paint = (pen, j, d, w) => {
  const dk = d.main.map((v) => v * 0.74) as unknown as Rgb, lying = Math.abs(j.lean) > 1.05 && pen.w(j.chest)[1] < 60, lay = (q: readonly (readonly [number, number])[], k: number): V[] => q.map((v, i) => (lying ? [q[0][0] + (v[0] - q[0][0]) * k, v[1] + (i ? 5 + Math.sin(i * 1.7 + k * 9) * 8 : 0)] : [v[0], v[1]])), s1 = lay(w.scarfA.p, 0.6), s2 = lay(w.scarfB.p, 0.34), C = (x: number, y: number) => at(j.chest, x, y, j.lean);
  let g = pen.group(); g.raw(s2 as unknown as V[], [5, 6, 6.5, 6.5, 7, 7.5], d.accent, true, false); g.done(1.8);
  const br: V = C(-27, 6), ra = j.lean + 0.5; g = pen.group(); g.limb([C(12, -46), br], [2.1, 2.1], WOOD); g.done(1.6); g = pen.group(); const star: V[] = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = i % 2 ? 19 : 13; star.push(at(br, Math.cos(a) * r, Math.sin(a) * r * 0.86, ra)); } g.form(star, SOOT, 0, 1); g.done(1.4); pen.line([add(br, -1, 0), add(br, 1, 0)], [3.6, 3.6], d.sub);
  g = pen.group(); g.limb(seg3(j.shF, j.elF, j.haF), [6.8, 6.4, 5.6, 5.6, 4.6], dk); g.done(1.9); g = pen.group(); let r = fist(g, j.haF, j.elF, 5.8, d.skin); g.done(1.6); r();
  const leg = (h: V, k: V, a: V, c: Rgb) => { g = pen.group(); g.limb(seg3(h, k, a, 1), [9.5, 11.5, 7.6, 7, 5.4], c); const s = boot(g, a, k, d.sub, 17, 9.5); g.done(); s(); g = pen.group(); g.limb([mixV(k, a, 0.42), mixV(k, a, 0.86)], [6.8, 6], BONE); g.done(1.3); for (const t of [0.5, 0.62, 0.74]) { const q = mixV(k, a, t), n = angle(k, a); pen.line([at(q, -1, 6, n), at(q, 2, -6, n)], [1, 1]); } folds(pen, h, k, 10, 2); };
  leg(j.hipF, j.knF, j.anF, dk); leg(j.hipN, j.knN, j.anN, d.main);
  g = pen.group(); g.limb([j.pelvis, j.mid, j.chest, mixV(j.chest, j.neck, 0.4)], [10.5, 9.8, 12.5, 7], d.main); g.done(); g = pen.group(); g.limb([at(j.pelvis, -10, 5, j.lean), at(j.pelvis, 10, 5, j.lean)], [3.4, 3.4], d.sub); g.done(1.2); pen.line([C(7, -4), C(3, -16), at(j.pelvis, 4, 6, j.lean)], [0.6, 1.4, 0.8]); pen.line([C(-9, 4), C(4, -12), at(j.pelvis, 9, 8, j.lean)], [2.1, 2.1, 2.1], d.sub);
  g = pen.group(); g.limb([j.chest, j.neck, j.head], [5, 5, 5], d.skin); g.done(1.3);
  const hr = w.hair.p, P0 = (x: number, y: number) => at(j.head, x * 17.5, y * 17.5, j.hang), hd: V = pen.l(hr[2] as unknown as V), sw: V = [Math.max(-14, Math.min(14, hd[0] - P0(-1.4, 0.4)[0])), Math.max(-12, Math.min(12, hd[1] - P0(-1.4, 0.4)[1]))], H = (x: number, y: number, k = 1) => add(P0(x, y), sw[0] * k, sw[1] * k);
  g = pen.group(); g.form([H(-0.1, 1.5, 0.3), H(-0.9, 1.75, 0.8), H(-0.95, 1.2, 0.3), H(-1.85, 1.15), H(-1.35, 0.55, 0.4), H(-2.1, 0.1), H(-1.3, -0.1, 0.4), H(-1.6, -0.85), H(-0.7, -0.7, 0.2), P0(-0.2, 0.1), P0(0.5, 0.9)], d.hair, 0, 2); g.done();
  const crown = () => {
  const P = face(pen, j.head, j.hang, 17.5, j.e, d.skin, { young: true });
  g = pen.group(); g.form([P(1.08, 0.6), P(0.8, 0.86), P(0.64, 0.5), P(0.42, 0.84), P(0.12, 0.42), P(-0.1, 0.76), P(-0.44, 0.0), P(-0.72, 0.5), H(-1.0, 1.15, 0.2), H(-0.35, 1.78, 0.6), H(0.1, 1.38, 0.2), H(0.66, 1.86, 0.6), H(0.72, 1.28, 0.2), H(1.36, 1.4, 0.5), P(1.06, 0.92)], d.hair, 0, 1); g.done(1.7); pen.line([P(-0.4, 1.1), P(-0.1, 0.8)], [0.4, 1.4], PAPER); pen.line([P(0.4, 1.3), P(0.5, 0.95)], [0.4, 1.2], PAPER);
  pen.line([P(0.6, -0.12), P(0.78, -0.16)], [1.6, 0.6]);
  };
  const arms = () => {
  g = pen.group(); g.limb(seg3(j.shN, j.elN, j.haN), [7.6, 7.2, 6, 6, 5], d.main); g.done(1.9); folds(pen, j.shN, j.elN, 6, 2); g = pen.group(); r = fist(g, j.haN, j.elN, 6.4, d.skin); g.done(1.6); r(); g = pen.group(); g.limb([mixV(j.elN, j.haN, 0.68), mixV(j.elN, j.haN, 0.86)], [6.2, 5.8], d.sub); g.done(1.1);
  };
  if (veiled(j, 20)) { arms(); crown(); } else crown();
  g = pen.group(); g.raw(s1 as unknown as V[], [6, 7, 7, 7.5, 8, 8.5, 9], d.accent, true, false); g.done(1.9); stroke(pen.m, s1.slice(1).map((p) => [p[0], p[1] + 2] as V), [0.3, 1.2, 1.2, 1, 0.8, 0.3]);
  g = pen.group(); g.limb([C(-11, 7), C(-1, 12), C(11, 8)], [7, 8, 7], d.accent); g.done(1.9); pen.line([C(-6, 14), C(0, 6)], [0.4, 1.3]); pen.line([C(5, 15), C(6, 6)], [0.4, 1.3]);
  if (!veiled(j, 20)) arms();
};
const savo: Paint = (pen, j, d, w) => {
  const dk = d.main.map((v) => v * 0.72) as unknown as Rgb, C = (x: number, y: number) => at(j.chest, x, y, j.lean);
  const bell = (c: Chain, el: V, ha: V, col: Rgb) => { const wr = mixV(el, ha, 0.86), g = pen.group(), p = c.p.map((q) => pen.l(q as unknown as V)); const a = angle(el, ha); g.form([at(wr, -16, 8, a), at(wr, 7, 8, a), at(wr, 9, -5, a), add(p[2], 9, 0), add(p[3], 10, -2), add(p[3], -9, -4), add(p[2], -10, 0), at(wr, -20, -7, a)], col, 0, 3); g.done(); pen.line([at(wr, 0, -4, a), p[2], add(p[3], 1, 0)], [0.4, 1.4, 0.8]); pen.line([add(p[3], -8, 2), add(p[3], 0, 0), add(p[3], 9, 3)], [0.9, 1.4, 0.9], d.accent); };
  const arm = (sh: V, el: V, ha: V, c: Rgb, ch: Chain, near: boolean) => { let g = pen.group(); sleeve(g, sh, el, ha, near ? [8.6, 7.6, 6.2, 6.4, 6] : [7.8, 7, 5.8, 6, 5.6], c); g.done(); folds(pen, sh, el, 6, 2); bell(ch, el, ha, d.sub); g = pen.group(); palm(g, ha, el, 6.4, d.skin, j.e === FACE.calm ? 0.5 : 0.95, j.e === FACE.smirk ? 0.45 : 0); g.done(1.5); };
  arm(j.shF, j.elF, j.haF, dk, w.cuffF, false);
  let g = pen.group(); g.raw(w.tailB.p as unknown as V[], [8, 10, 10, 8, 3], dk, true, true); g.done();
  const pants: Rgb = SOOT; g = pen.group(); g.limb(seg3(j.hipF, j.knF, j.anF, 1), [8.5, 7.6, 6, 5.6, 5], pants); let s = boot(g, j.anF, j.knF, INK, 23, 8.5, false); g.done(); s();
  g = pen.group(); g.limb(seg3(j.hipN, j.knN, j.anN, 1), [9.5, 8.2, 6.6, 6, 5.2], pants); s = boot(g, j.anN, j.knN, INK, 24, 9, false); g.done(); pen.line([mixV(j.hipN, j.knN, 0.3), j.knN, mixV(j.knN, j.anN, 0.9)], [0.5, 1.3, 0.8], d.sub); g = pen.group(); g.limb([add(j.anN, -5, 1), add(j.anN, 6, 1)], [4.6, 4.2], d.sub); g.done(1.1);
  g = pen.group(); g.raw(w.tailA.p as unknown as V[], [9, 11, 11, 9, 3.5], d.main, true, true); g.limb([j.pelvis, j.mid, j.chest, mixV(j.chest, j.neck, 0.5)], [10.5, 10, 14, 7.5], d.main); g.done(); stroke(pen.m, w.tailA.p.slice(1).map((p) => [p[0] + pen.f * 3, p[1]] as V), [0.3, 1.4, 1.2, 0.4]);
  pen.fill([C(2, 8), C(14, 2), C(13, -14), at(j.mid, 10, -8, j.lean), at(j.mid, 5, -4, j.lean)], d.sub, MAT.BODY, 2); pen.line([C(2, 8), C(4, -14), at(j.mid, 6, -10, j.lean)], [1.4, 1.8, 0.8]); for (const y of [-6, -16, -26]) pen.line([C(9, y), C(9.6, y)], [1.7, 1.7]);
  g = pen.group(); g.limb([j.chest, j.neck, j.head], [4.6, 4.2, 4.6], d.skin); g.done(1.4); g = pen.group(); for (const [x, y, r] of [[-9, 8, 6], [-2, 12, 6.4], [6, 11, 6], [12, 6, 5]] as const) g.form([C(x - r, y), C(x, y + r * 0.8), C(x + r, y), C(x, y - r * 0.9)], d.sub, 0, 3); g.done(1.7);
  const crown = () => {
  const P = face(pen, j.head, j.hang, 15.5, j.e, d.skin, { mask: true });
  pen.fill([P(0.26, -0.12), P(0.46, -0.1), P(0.36, -0.62)], d.main, MAT.LINE); pen.fill([P(0.3, 0.34), P(0.5, 0.32), P(0.42, 0.62)], d.main, MAT.LINE);
  g = pen.group(); g.form([P(-0.1, 0.55), P(-0.45, 0.1), P(-0.42, -0.5), P(-0.8, -0.86), P(-1.3, -0.5), P(-1.24, 0.3), P(-0.7, 0.86)], d.hair, 0, 3); g.done(1.5);
  g = pen.group(); g.form([P(-1.02, 0.86), P(-0.98, 2.1), P(-0.72, 3.25), P(0.55, 3.3), P(0.72, 2.2), P(0.84, 0.96)], d.main, 0, 1); g.done(); g = pen.group(); g.limb([P(-0.98, 1.16), P(0.86, 1.2)], [3.2, 3.2], d.accent); g.done(1.1); g = pen.group(); g.form([P(-1.9, 0.98), P(-1.0, 0.72), P(0, 0.72), P(1.0, 0.72), P(1.7, 0.9), P(1.0, 1.0), P(0, 1.02), P(-1, 1.04)], d.main, 0, 3); g.done(); pen.line([P(-0.6, 2.9), P(-0.7, 1.5)], [0.4, 1.8], PAPER);
  };
  const arms = () => {
  arm(j.shN, j.elN, j.haN, d.main, w.cuffN, true);
  };
  if (veiled(j, 19)) { arms(); crown(); } else { crown(); arms(); }
};
export const PAINT: Paint[] = [odel, brunn, tecka, savo];
export const wear = (ch: number): Wear => [
  () => ({ coatB: new Chain(5, 18, 0.86, 0.62, 0.16), coatM: new Chain(5, 17, 0.84, 0.7, 0.2), coatF: new Chain(5, 16.5, 0.84, 0.66, 0.2), hair: new Chain(6, 9.5, 0.9, 0.55, 0.1) }),
  () => ({ towel: new Chain(4, 13, 0.88, 0.6, 0.12) }),
  () => ({ scarfA: new Chain(7, 14, 0.93, 0.26, 0.09), scarfB: new Chain(6, 12, 0.93, 0.24, 0.1), hair: new Chain(3, 10, 0.82, 0.1, 0.3) }),
  () => ({ tailA: new Chain(5, 19, 0.88, 0.6, 0.14), tailB: new Chain(5, 18, 0.88, 0.56, 0.14), cuffN: new Chain(4, 9, 0.85, 0.6, 0.12), cuffF: new Chain(4, 9, 0.85, 0.6, 0.12) }),
][ch]();
const hang = (ch: number, pen: Pen, j: Joints, w: Wear, air: number): [Chain, V, V, number, number][] => {
  const f = pen.f, W = pen.w, d = (x: number, y: number, open = 0): V => { const r = rot(x, y, j.lean * 0.35 - open * air); return [r[0] * f, r[1]]; };
  if (ch === 0) return [[w.coatB, W(at(j.pelvis, -7, 4, j.lean)), d(-0.42, -0.9, 0.7), 0, 0.55], [w.coatM, W(at(j.pelvis, 0, 3, j.lean)), d(-0.04, -1, 0.35), 0, 0.5], [w.coatF, W(at(j.pelvis, 8, 4, j.lean)), d(0.3, -0.95, -0.25), 0, 0.5], [w.hair, W(at(j.head, -14, -4, j.hang)), d(-0.4, -0.9, 0.9), 0, 0.8]];
  if (ch === 1) return [[w.towel, W(at(j.chest, -24, 10, j.lean)), d(-0.3, -0.95, 0.5), 0, 0.7]];
  const flat = Math.abs(j.lean) > 0.9 && pen.w(j.chest)[1] < 50;
  if (ch === 2) return [[w.scarfA, W(at(j.chest, -9, 9, j.lean)), flat ? [-f * 0.3, -0.5] : d(-0.95, -0.12, 0.3), flat ? 0 : -f * 0.16, flat ? 1.6 : 0.7], [w.scarfB, W(at(j.chest, -7, 11, j.lean)), flat ? [f * 0.2, -0.6] : d(-0.85, 0.12, 0.3), flat ? 0 : -f * 0.13, flat ? 1.6 : 0.7], [w.hair, W(at(j.head, -8, 7, j.hang)), d(-1, 0), 0, 0.5]];
  return [[w.tailA, W(at(j.pelvis, -7, 6, j.lean)), d(-0.3, -0.95, 0.8), 0, 0.55], [w.tailB, W(at(j.pelvis, -2, 6, j.lean)), d(-0.12, -1, 0.5), 0, 0.5], [w.cuffN, W(mixV(j.elN, j.haN, 0.86)), [0, -1], 0, 0.8], [w.cuffF, W(mixV(j.elF, j.haF, 0.86)), [0, -1], 0, 0.8]];
};
export const stepWear = (ch: number, pen: Pen, j: Joints, w: Wear, wind: number, air: number, held: boolean) => { for (const [c, a, d, own, lim] of hang(ch, pen, j, w, air)) if (held) c.carry(a); else c.step(a, d, wind * 0.1 + own, 3, lim); };
export { ribbon, smooth };
