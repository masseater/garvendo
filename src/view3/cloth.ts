import { B, BUILD, rest } from "../sculpt/rest.ts";
import type { Geo } from "./gpu.ts";
import { rnd } from "./shape.ts";
import { carried, type Skel } from "./skel.ts";
import { v3, type C3, type V3 } from "./vec.ts";
export type Cap = { a: V3; b: V3; r: number };
type Cut = { top: V3[]; bone: number; out: V3[]; len: number[]; rows: number; mat: number; col: C3; dirt: C3; hang?: number };
const arc = (n: number, from: number, to: number, y: number, rx: number, rz: number, flare: number, len: (t: number) => number, x0 = 0): Pick<Cut, "top" | "out" | "len"> => { const top: V3[] = [], out: V3[] = [], l: number[] = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = from + (to - from) * t, c = Math.cos(a), s = Math.sin(a); top.push([x0 + c * rx, y, s * rz]); out.push([c * flare, -1, s * flare]); l.push(len(t)); } return { top, out, len: l }; };
const CUTS: Cut[][] = [0, 1, 2, 3].map((ch) => {
  const r = rest(BUILD[ch]), y = r.pelvis[1], P = Math.PI;
  if (ch === 0) return [{ ...arc(22, 0.24, P * 2 - 0.24, y + 1, 17, 19.5, 0.42, (t) => 60 + 8 * Math.sin(t * P) - 5 * rnd(t * 91), -1), bone: B.PEL, rows: 11, mat: 42, col: [0.15, 0.17, 0.145], dirt: [0.07, 0.065, 0.055] }];
  if (ch === 1) return [{ ...arc(15, -1.02, 1.02, y + 8, 25.5, 27, 0.12, (t) => 74 - 14 * Math.abs(t - 0.5) - 6 * rnd(t * 57), 3), bone: B.PEL, rows: 12, mat: 41, col: [0.26, 0.17, 0.12], dirt: [0.26, 0.03, 0.02] }];
  if (ch === 2) return [{ ...arc(12, P - 1.25, P + 1.25, y + 1, 13.6, 14.6, 0.3, (t) => 34 - 12 * rnd(t * 33) + 8 * Math.sin(t * P), -1), bone: B.PEL, rows: 8, mat: 40, col: [0.3, 0.12, 0.11], dirt: [0.06, 0.05, 0.055] }, { top: [[-6, r.neck[1] + 4, -5], [-6.8, r.neck[1] + 4.6, -2], [-7, r.neck[1] + 4.6, 2], [-6, r.neck[1] + 4, 5]], out: [[-0.5, -1, -0.1], [-0.5, -1, 0], [-0.5, -1, 0], [-0.5, -1, 0.1]], len: [40, 46, 48, 37], bone: B.COL, rows: 9, mat: 40, col: [0.2, 0.2, 0.21], dirt: [0.06, 0.06, 0.06] }];
  const tail = (s: number): Cut => ({ ...arc(7, P - s * 0.08, P - s * 1.5, y + 4, 13.4, 16.6, 0.2, (t) => 88 - 34 * t ** 1.6, -1), bone: B.PEL, rows: 13, mat: 40, col: [0.105, 0.105, 0.125], dirt: [0.05, 0.045, 0.04] }); return [tail(1), tail(-1)];
});
const GIRTH = [1, 1.42, 0.82, 0.84], HEFT = [0.8, 0.98, 0.62, 0.72];
class Sheet {
  p: Float32Array; q: Float32Array; nu: number; nv: number; rest: Float32Array; ready = false;
  constructor(public cut: Cut) { this.nu = cut.top.length; this.nv = cut.rows; const n = this.nu * this.nv; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.rest = new Float32Array(n * 3); for (let u = 0; u < this.nu; u++) for (let v = 0; v < this.nv; v++) { const t = v / (this.nv - 1), l = cut.len[u] * t, i = (v * this.nu + u) * 3, o = cut.out[u], k = 1 / v3.len(o); for (let c = 0; c < 3; c++) this.rest[i + c] = cut.top[u][c] + o[c] * k * l; } }
  place(s: Skel, ch: number) { for (let i = 0; i < this.nu * this.nv; i++) { const w = carried(s, ch, this.cut.bone, [this.rest[i * 3], this.rest[i * 3 + 1], this.rest[i * 3 + 2]]); for (let c = 0; c < 3; c++) this.p[i * 3 + c] = this.q[i * 3 + c] = w[c]; } this.ready = true; }
  step(s: Skel, ch: number, caps: Cap[], gx: number, gy: number, time: number, gust: number) {
    const { p, q, nu, nv, rest: R } = this, top: V3[] = this.cut.top.map((t) => carried(s, ch, this.cut.bone, t)), last = (nv - 1) * nu * 3, hang: V3[] = this.cut.top.map((_, u) => { const d = v3.unit(v3.sub(carried(s, ch, this.cut.bone, [R[last + u * 3], R[last + u * 3 + 1], R[last + u * 3 + 2]]), top[u])), m = v3.add(d, [0, -1, 0], 0.8); return v3.len(m) < 0.25 ? [0, -1, 0] : v3.unit(m); }); if (!this.ready || Math.hypot(p[0] - top[0][0], p[1] - top[0][1], p[2] - top[0][2]) > 90) { this.place(s, ch); for (let i = 0; i < 12; i++) this.solve(caps, top, hang); return; }
    const jx = top[0][0] - p[0], jy = top[0][1] - p[1]; for (let i = nu; i < nu * nv; i++) { const k = 0.62 * (1 - Math.floor(i / nu) / nv) ** 1.4; p[i * 3] += jx * k; q[i * 3] += jx * k; p[i * 3 + 1] += jy * k; q[i * 3 + 1] += jy * k; }
    for (let i = nu; i < nu * nv; i++) { const b = i * 3; for (let c = 0; c < 3; c++) { const v = Math.max(-11, Math.min(11, (p[b + c] - q[b + c]) * 0.955)); q[b + c] = p[b + c]; p[b + c] += v; } const v = Math.floor(i / nu), u = i % nu, a = b - nu * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], l = Math.hypot(dx, dy) + 0.01, w = gust * (v / nv) * 1.5 * Math.sin(time * 31 - v * 1.05 + u * 0.42); p[b] += gx - (dy / l) * w + 0.05 * Math.sin(time * 2.1 + i * 0.4); p[b + 1] += gy + (dx / l) * w; p[b + 2] += w * 0.5 + 0.05 * Math.sin(time * 1.7 + i * 0.23); }
    for (let n = 0; n < 9; n++) this.solve(caps, top, hang);
  }
  private solve(caps: Cap[], top: V3[], hang: V3[]) {
    const { p, nu, nv, rest: R } = this; for (let u = 0; u < nu; u++) for (let c = 0; c < 3; c++) p[u * 3 + c] = top[u][c];
    const link = (a: number, b: number, k: number, slackOnly = false) => { const i = a * 3, j = b * 3, l = Math.hypot(R[i] - R[j], R[i + 1] - R[j + 1], R[i + 2] - R[j + 2]), dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1; if (slackOnly && d > l) return; const wa = a < nu ? 0 : 1, wb = b < nu ? 0 : 1, m = ((d - l) / d) * k / Math.max(1, wa + wb); p[i] += dx * m * wa; p[i + 1] += dy * m * wa; p[i + 2] += dz * m * wa; p[j] -= dx * m * wb; p[j + 1] -= dy * m * wb; p[j + 2] -= dz * m * wb; };
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const i = v * nu + u; if (v + 1 < nv) link(i, i + nu, 1); if (u + 1 < nu) link(i, i + 1, 0.8); if (v + 1 < nv && u + 1 < nu) { link(i, i + nu + 1, 0.35); link(i + 1, i + nu, 0.35); } if (v + 2 < nv) link(i, i + nu * 2, 0.4, true); if (u + 2 < nu) link(i, i + 2, 0.4, true); }
    for (let i = nu; i < nu * nv; i++) { const b = i * 3, u = i % nu, t = top[u], h = hang[u], q = Math.floor(i / nu) / (nv - 1), d: V3 = [p[b] - t[0], p[b + 1] - t[1], p[b + 2] - t[2]], l = v3.len(d), along = v3.dot(d, h), max = 0.62 + q * 0.62; if (l > 1 && along < l * Math.cos(max)) { const o = v3.add(d, h, -along), k = (l * Math.sin(max)) / (v3.len(o) || 1), g = l * Math.cos(max); for (let c = 0; c < 3; c++) p[b + c] += (t[c] + h[c] * g + o[c] * k - p[b + c]) * 0.5; } }
    for (let i = nu; i < nu * nv; i++) { const b = i * 3; for (const { a, b: e, r } of caps) { const dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2], t = Math.max(0, Math.min(1, ((p[b] - a[0]) * dx + (p[b + 1] - a[1]) * dy + (p[b + 2] - a[2]) * dz) / (dx * dx + dy * dy + dz * dz + 1e-6))), ox = p[b] - a[0] - dx * t, oy = p[b + 1] - a[1] - dy * t, oz = p[b + 2] - a[2] - dz * t, d = Math.hypot(ox, oy, oz); if (d < r && d > 1e-4) { const m = r / d - 1; p[b] += ox * m; p[b + 1] += oy * m; p[b + 2] += oz * m; } } if (p[b + 1] < 1.5) p[b + 1] = 1.5; }
  }
  emit(g: Geo) {
    const { p, nu, nv, cut } = this, at = (u: number, v: number): V3 => { const i = (Math.max(0, Math.min(nv - 1, v)) * nu + Math.max(0, Math.min(nu - 1, u))) * 3; return [p[i], p[i + 1], p[i + 2]]; }, base = g.nv;
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const n = v3.unit(v3.cross(v3.sub(at(u, v + 1), at(u, v - 1)), v3.sub(at(u + 1, v), at(u - 1, v)))), t = v / (nv - 1), k = Math.max(0, Math.min(1, t * t * 0.8 + (rnd(u * 3.1 + v * 7.7) - 0.5) * 0.5)), c: C3 = [cut.col[0] + (cut.dirt[0] - cut.col[0]) * k, cut.col[1] + (cut.dirt[1] - cut.col[1]) * k, cut.col[2] + (cut.dirt[2] - cut.col[2]) * k], i = (v * nu + u) * 3; g.v(at(u, v), n, c, 0.55 + 0.45 * t, cut.mat, [this.rest[i], this.rest[i + 1], this.rest[i + 2]]); }
    for (let v = 0; v < nv - 1; v++) for (let u = 0; u < nu - 1; u++) { const a = base + v * nu + u; g.t(a, a + 1, a + nu + 1, a, a + nu + 1, a + nu); }
  }
}
export class Wear {
  sheets: Sheet[]; constructor(public ch: number) { this.sheets = CUTS[ch].map((c) => new Sheet(c)); }
  step(s: Skel, vx: number, vy: number, time: number, foe?: { s: Skel; ch: number }) { const k = GIRTH[this.ch], A = s.at, caps: Cap[] = [{ a: A.hipN, b: A.knN, r: 10.6 * k }, { a: A.hipF, b: A.knF, r: 10.6 * k }, { a: A.knN, b: A.anN, r: 7.4 * k }, { a: A.knF, b: A.anF, r: 7.4 * k }, { a: A.pelvis, b: A.mid, r: 13 * k }, { a: A.hipN, b: A.hipF, r: 12 * k }, { a: A.mid, b: A.chest, r: 13.5 * k }], gust = Math.min(1, Math.hypot(vx, vy) / 1.8); if (foe && Math.abs(foe.s.at.pelvis[0] - A.pelvis[0]) < 170) { const F = foe.s.at, g = GIRTH[foe.ch]; caps.push({ a: F.pelvis, b: F.chest, r: 14 * g }, { a: F.hipN, b: F.knN, r: 10 * g }, { a: F.hipF, b: F.knF, r: 10 * g }); } for (const c of this.sheets) c.step(s, this.ch, caps, -vx * 0.055, -HEFT[this.ch] - Math.max(-0.4, Math.min(0.3, vy * 0.03)), time, gust); }
  emit(g: Geo) { for (const c of this.sheets) c.emit(g); }
}
