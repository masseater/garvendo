import { INK, type Rgb } from "./palette.ts";
export type V = readonly [number, number];
export const MAT = { FLAT: 0, BODY: 1, LINE: 2, SET: 3, SHADOW: 4, GLOW: 5, SKY: 6, FLOOR: 7, MARK: 8 } as const;
export const STRIDE = 12;
export type Shape = { pts: Float32Array; n: number };
export class Mesh {
  data: Float32Array; n = 0; light: V = [0, 500]; line = 2.4; depth = 1;
  constructor(cap = 60000) { this.data = new Float32Array(cap * STRIDE); }
  reset() { this.n = 0; }
  v(x: number, y: number, nx: number, ny: number, u: number, w: number, c: Rgb, mat: number, k = 0) {
    if ((this.n + 1) * STRIDE > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    const i = this.n++ * STRIDE, d = this.data;
    d[i] = x; d[i + 1] = y; d[i + 2] = nx; d[i + 3] = ny; d[i + 4] = u; d[i + 5] = w; d[i + 6] = c[0]; d[i + 7] = c[1]; d[i + 8] = c[2]; d[i + 9] = mat; d[i + 10] = k; d[i + 11] = this.depth;
  }
  append(o: Mesh) { const need = (this.n + o.n) * STRIDE; if (need > this.data.length) { const d = new Float32Array(Math.max(need, this.data.length * 2)); d.set(this.data); this.data = d; } this.data.set(o.data.subarray(0, o.n * STRIDE), this.n * STRIDE); this.n += o.n; }
  tri(a: V, b: V, c: V, col: Rgb, mat: number = MAT.FLAT, k = 0) { this.v(a[0], a[1], 0, 0, a[0], a[1], col, mat, k); this.v(b[0], b[1], 0, 0, b[0], b[1], col, mat, k); this.v(c[0], c[1], 0, 0, c[0], c[1], col, mat, k); }
  quad(a: V, b: V, c: V, d: V, col: Rgb, mat: number = MAT.FLAT, k = 0) { this.tri(a, b, c, col, mat, k); this.tri(a, c, d, col, mat, k); }
  rect(x: number, y: number, w: number, h: number, col: Rgb, mat: number = MAT.FLAT, k = 0) { this.quad([x, y], [x + w, y], [x + w, y + h], [x, y + h], col, mat, k); }
  poly(p: V[], col: Rgb, mat: number = MAT.FLAT, k = 0) { for (let i = 1; i < p.length - 1; i++) this.tri(p[0], p[i], p[i + 1], col, mat, k); }
  heavy(nx: number, ny: number, x: number, y: number) { const lx = this.light[0] - x, ly = this.light[1] - y, l = Math.hypot(lx, ly) || 1; return Math.max(0, -(nx * lx + ny * ly) / l); }
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const add = (a: V, x: number, y: number): V => [a[0] + x, a[1] + y];
export const rot = (x: number, y: number, a: number): V => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
export const at = (o: V, x: number, y: number, a: number): V => { const r = rot(x, y, a); return [o[0] + r[0], o[1] + r[1]]; };
export const angle = (a: V, b: V) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export type Path = { p: V[]; w: number[] };
export const smooth = (p: V[], w: number[], seg = 5): Path => {
  const op: V[] = [], ow: number[] = [], n = p.length;
  for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)], wa = w[Math.max(0, i - 1)], wd = w[Math.min(n - 1, i + 2)];
    for (let k = 0; k < seg; k++) { const t = k / seg; op.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]); ow.push(Math.max(0.2, cr(wa, w[i], w[i + 1], wd, t))); } }
  op.push(p[n - 1]); ow.push(w[n - 1]); return { p: op, w: ow };
};
const normals = (p: V[]): V[] => p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = dist(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
const CAP = 5;
export const ribbon = (m: Mesh, path: Path, col: Rgb, mat: number, grow: number | null, capA = true, capB = true, k = 0) => {
  const { p, w } = path, ns = normals(p), n = p.length; let u = 0;
  const g = (i: number, s: number): number => { if (grow === null) return w[i]; const nx = ns[i][0] * s, ny = ns[i][1] * s; return w[i] + grow * (0.75 + 1.1 * m.heavy(nx, ny, p[i][0], p[i][1])); };
  for (let i = 0; i < n - 1; i++) {
    const a = p[i], b = p[i + 1], na = ns[i], nb = ns[i + 1], u2 = u + dist(a, b), al = g(i, 1), ar = g(i, -1), bl = g(i + 1, 1), br = g(i + 1, -1);
    const A = () => m.v(a[0] + na[0] * al, a[1] + na[1] * al, na[0], na[1], u, 1, col, mat, k), B = () => m.v(b[0] + nb[0] * bl, b[1] + nb[1] * bl, nb[0], nb[1], u2, 1, col, mat, k);
    const C = () => m.v(b[0] - nb[0] * br, b[1] - nb[1] * br, -nb[0], -nb[1], u2, -1, col, mat, k), D = () => m.v(a[0] - na[0] * ar, a[1] - na[1] * ar, -na[0], -na[1], u, -1, col, mat, k);
    A(); B(); C(); A(); C(); D(); u = u2;
  }
  const cap = (i: number, dir: number) => { const c = p[i], nn = ns[i], base = Math.atan2(nn[1], nn[0]);
    for (let j = 0; j < CAP; j++) { const a0 = base + dir * (Math.PI * j) / CAP, a1 = base + dir * (Math.PI * (j + 1)) / CAP, r = (q: number) => (grow === null ? w[i] : w[i] + grow * (0.75 + 1.1 * m.heavy(Math.cos(q), Math.sin(q), c[0], c[1])));
      m.v(c[0], c[1], 0, 0, i ? u : 0, 0, col, mat, k); m.v(c[0] + Math.cos(a0) * r(a0), c[1] + Math.sin(a0) * r(a0), Math.cos(a0), Math.sin(a0), i ? u : 0, 1, col, mat, k); m.v(c[0] + Math.cos(a1) * r(a1), c[1] + Math.sin(a1) * r(a1), Math.cos(a1), Math.sin(a1), i ? u : 0, 1, col, mat, k); } };
  if (capA) cap(0, 1); if (capB) cap(n - 1, -1);
};
export const loop = (p: V[], seg = 4): V[] => { const n = p.length, o: V[] = []; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let k = 0; k < seg; k++) { const t = k / seg; o.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]); } } return o; };
export const blob = (m: Mesh, p: V[], col: Rgb, mat: number, grow: number | null, flat = 0) => {
  const n = p.length; let cx = 0, cy = 0, area = 0;
  for (let i = 0; i < n; i++) { cx += p[i][0]; cy += p[i][1]; const q = p[(i + 1) % n]; area += p[i][0] * q[1] - q[0] * p[i][1]; }
  cx /= n; cy /= n; const s = area > 0 ? 1 : -1;
  const nn: V[] = p.map((_, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], l = dist(a, b) || 1; return [(s * (b[1] - a[1])) / l, (-s * (b[0] - a[0])) / l]; });
  let u = 0; const inner = 0.62, us = flat > 0.3 ? 0.25 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = p[i], b = p[j], na = nn[i], nb = nn[j], ga = grow === null ? 0 : grow * (0.75 + 1.1 * m.heavy(na[0], na[1], a[0], a[1])), gb = grow === null ? 0 : grow * (0.75 + 1.1 * m.heavy(nb[0], nb[1], b[0], b[1])), f = 1 - flat, u2 = u + dist(a, b) * us;
    const ax = a[0] + na[0] * ga, ay = a[1] + na[1] * ga, bx = b[0] + nb[0] * gb, by = b[1] + nb[1] * gb, ia = [cx + (a[0] - cx) * inner, cy + (a[1] - cy) * inner], ib = [cx + (b[0] - cx) * inner, cy + (b[1] - cy) * inner];
    m.v(ax, ay, na[0] * f, na[1] * f, u, 1, col, mat); m.v(bx, by, nb[0] * f, nb[1] * f, u2, 1, col, mat); m.v(ib[0], ib[1], nb[0] * f * 0.45, nb[1] * f * 0.45, u2, 0.4, col, mat);
    m.v(ax, ay, na[0] * f, na[1] * f, u, 1, col, mat); m.v(ib[0], ib[1], nb[0] * f * 0.45, nb[1] * f * 0.45, u2, 0.4, col, mat); m.v(ia[0], ia[1], na[0] * f * 0.45, na[1] * f * 0.45, u, 0.4, col, mat);
    m.v(ia[0], ia[1], na[0] * f * 0.45, na[1] * f * 0.45, u, 0.4, col, mat); m.v(ib[0], ib[1], nb[0] * f * 0.45, nb[1] * f * 0.45, u2, 0.4, col, mat); m.v(cx, cy, 0, 0, u, 0, col, mat); u = u2;
  }
};
export type Item = { t: "r"; path: Path; col: Rgb; a: boolean; b: boolean } | { t: "b"; p: V[]; col: Rgb; flat: number };
export class Group {
  items: Item[] = [];
  limb(p: V[], w: number[], col: Rgb, a = true, b = true, seg = 5) { this.items.push({ t: "r", path: smooth(p, w, seg), col, a, b }); return this; }
  form(p: V[], col: Rgb, flat = 0, seg = 4) { this.items.push({ t: "b", p: seg > 1 ? loop(p, seg) : p, col, flat }); return this; }
  put(m: Mesh, line = m.line) {
    for (const i of this.items) if (i.t === "r") ribbon(m, i.path, INK, MAT.LINE, line, i.a, i.b); else blob(m, i.p, INK, MAT.LINE, line);
    for (const i of this.items) if (i.t === "r") ribbon(m, i.path, i.col, MAT.BODY, null, i.a, i.b); else blob(m, i.p, i.col, MAT.BODY, null, i.flat);
    return this;
  }
}
export const stroke = (m: Mesh, p: V[], w: number[], col: Rgb = INK, mat: number = MAT.LINE, seg = 4) => ribbon(m, smooth(p, w, seg), col, mat, null);
