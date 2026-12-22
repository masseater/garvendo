import { INK, LAMP_C, PAPER, RUST, type Rgb } from "./palette.ts";
import { MAT, stroke, type Mesh, type V } from "./geo.ts";
const N = 34, FLOOR = 5, HEMP: Rgb = [0.86, 0.68, 0.38], DARK: Rgb = [0.6, 0.42, 0.2];
export type Pin = { at: number; p: V; side?: -1 | 1 };
export class Rope {
  p: [number, number][] = []; q: [number, number][] = []; ends: [V[], V[]] = [[], []];
  reset(a: V, b: V) { this.p = Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return [a[0] + (b[0] - a[0]) * t, Math.max(FLOOR, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 60)]; }); this.q = this.p.map((v) => [v[0], v[1]]); }
  step(a: V, b: V, len: number, pins: Pin[], jolt: number, tight = 0) {
    if (this.p.length !== N || Math.hypot(this.p[0][0] - a[0], this.p[0][1] - a[1]) > 420) { this.reset(a, b); for (let i = 0; i < 60; i++) this.step(a, b, len, pins, 0, tight); }
    const pts: V[] = [a, ...pins.map((x) => x.p), b]; let need = 0; for (let i = 1; i < pts.length; i++) need += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const whole = Math.max(len, need * 1.004), seg = whole / (N - 1), fix = new Map<number, V>([[0, a], [N - 1, b]]), hard = new Map<number, -1 | 1>(); let run = 0; pins.forEach((x, k) => { run += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); const spare = whole - need, i = Math.max(1, Math.min(N - 2, Math.round((run + spare * x.at) / seg))); if (!fix.has(i)) fix.set(i, x.p); if (x.side) hard.set(i, x.side); });
    for (let i = 0; i < N; i++) { const p = this.p[i], q = this.q[i], vx = (p[0] - q[0]) * 0.93, vy = (p[1] - q[1]) * 0.93; q[0] = p[0]; q[1] = p[1]; p[0] += vx; p[1] += vy - 1.5; }
    if (jolt && tight < 0.5) for (let i = 1; i < N - 1; i++) this.p[i][1] += Math.sin(i * 1.9) * jolt;
    for (let n = 0; n < 44; n++) {
      for (const [i, v] of fix) { this.p[i][0] = v[0]; this.p[i][1] = v[1]; }
      const back = n % 2 === 1; for (let k = 0; k < N - 1; k++) { const i = back ? N - 2 - k : k, s = this.p[i], e = this.p[i + 1], dx = e[0] - s[0], dy = e[1] - s[1], d = Math.hypot(dx, dy) || 1, m = (d - seg) / d / 2; s[0] += dx * m; s[1] += dy * m; e[0] -= dx * m; e[1] -= dy * m; }
      for (const v of this.p) if (v[1] < FLOOR) { v[1] = FLOOR; }
    }
    const at = [...fix.keys()].sort((x, y) => x - y), line = (i0: number, i1: number, k: number) => { const s = fix.get(i0)!, e = fix.get(i1)!; for (let i = i0 + 1; i < i1; i++) { const t = (i - i0) / (i1 - i0); this.p[i][0] += (s[0] + (e[0] - s[0]) * t - this.p[i][0]) * k; this.p[i][1] += (s[1] + (e[1] - s[1]) * t - this.p[i][1]) * k; } };
    for (let n = 1; n < at.length; n++) { const k = hard.size ? 0.6 : tight * 0.35; if (k > 0) line(at[n - 1], at[n], k); }
    for (const [i, v] of fix) { this.p[i][0] = v[0]; this.p[i][1] = v[1]; } for (let i = 0; i < N; i++) if (this.p[i][1] <= FLOOR + 0.1) this.q[i][0] += (this.p[i][0] - this.q[i][0]) * 0.4;
  }
  points(waves: { x: number; h: number }[]): V[] { return this.p.map(([x, y], i) => { let h = 0; if (i && i < N - 1) for (const w of waves) { const d = (x - w.x) / 34; h += w.h * Math.exp(-d * d); } return [x, y + h]; }); }
  draw(m: Mesh, pts: V[], heat: number, clock: number, shock: number, seed: number) {
    const r = (s: number) => { const v = Math.sin((s + seed) * 127.1) * 43758.5; return v - Math.floor(v) - 0.5; }, buzz = heat > 0.35 ? (heat - 0.3) * 1.6 : 0, line = pts.map(([x, y], i): V => [x, y + (i && i < pts.length - 1 ? (clock % 2 ? 1 : -1) * Math.sin(i * 0.38) * buzz : 0)]), w = (v: number) => line.map(() => v);
    for (let n = 0; n < 2; n++) for (let i = 1; i < line.length - 1; i++) { const p = line[i - 1], q = line[i + 1], c = line[i]; line[i] = [c[0] * 0.5 + (p[0] + q[0]) * 0.25, c[1] * 0.5 + (p[1] + q[1]) * 0.25]; }
    if (shock > 0) { const j = line.map(([x, y], i): V => [x, y + r(i * 3 + Math.floor(clock / 2) * 11) * 20 * shock]); stroke(m, j, j.map((_, i) => (10 + r(i) * 9) * shock + 4), INK, MAT.FLAT, 1); stroke(m, j, j.map((_, i) => (6.5 + r(i) * 7) * shock + 2), LAMP_C, MAT.FLAT, 1); stroke(m, line, w(2.6 * shock + 1), PAPER, MAT.FLAT, 1); return; }
    const hot = Math.max(0, Math.min(1, heat)), c: Rgb = [HEMP[0] + (RUST[0] - HEMP[0]) * hot, HEMP[1] + (RUST[1] - HEMP[1]) * hot, HEMP[2] + (RUST[2] - HEMP[2]) * hot];
    if (hot >= 1) stroke(m, line, w(11 + Math.sin(clock * 0.3) * 1.5), LAMP_C, MAT.FLAT, 2);
    const thin = 1 - hot * 0.22; stroke(m, line, line.map((_, i) => (7.4 + Math.sin(i * 1.3) * 0.5) * thin), INK, MAT.FLAT, 2); stroke(m, line, line.map((_, i) => (4.9 + Math.sin(i * 1.3) * 0.5) * thin), c, MAT.FLAT, 2);
    Rope.twist(m, line, hot > 0.6 ? INK : DARK);
    if (hot > 0.5) for (let k = 0; k < 7; k++) { const i = 2 + Math.floor((r(k * 7) + 0.5) * (line.length - 4)), [x, y] = line[i], s = r(k) > 0 ? 1 : -1; stroke(m, [[x, y + s * 4], [x + r(k + 3) * 18, y + s * (12 + r(k + 9) * 8)]], [1.8, 0.4], INK, MAT.FLAT, 1); }
  }
  static twist(m: Mesh, line: V[], c: Rgb) { let run = 0; for (let i = 1; i < line.length; i++) { const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay); if (d < 0.5) continue; const ux = (bx - ax) / d, uy = (by - ay) / d; for (let s = 9 - (run % 9); s < d; s += 9) { const x = ax + ux * s, y = ay + uy * s; stroke(m, [[x - ux * 3.2 - uy * 4.3, y - uy * 3.2 + ux * 4.3], [x + ux * 3.2 + uy * 4.3, y + uy * 3.2 - ux * 4.3]], [1.1, 1.1], c, MAT.FLAT, 1); } run += d; } }
  static stub(m: Mesh, a: V, dir: number, age: number) {
    const k = Math.min(1, age / 16), P: V[] = [a, [a[0] + dir * (34 - 12 * k), a[1] + 26 - 34 * k], [a[0] + dir * (84 - 58 * k), Math.max(8, a[1] + 40 - 92 * k)], [a[0] + dir * (130 - 88 * k), Math.max(7, a[1] + 30 - 96 * k)]], pts: V[] = Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [0, 1].map((q) => u * u * u * P[0][q] + 3 * u * u * t * P[1][q] + 3 * u * t * t * P[2][q] + t * t * t * P[3][q]) as unknown as V; }), e = pts[12];
    for (let n = 0; n < 7; n++) { const g = (n - 3) * 0.42 + (dir > 0 ? 0 : Math.PI) - dir * 0.5 * k, l = 20 + (n % 3) * 7, q: V = [e[0] + Math.cos(g) * l, Math.max(3, e[1] + Math.sin(g) * l)]; stroke(m, [e, q], [4.6, 2.2], INK, MAT.FLAT, 1); stroke(m, [e, q], [2.6, 0.8], HEMP, MAT.FLAT, 1); }
    stroke(m, pts, pts.map(() => 7.4), INK, MAT.FLAT, 2); stroke(m, pts, pts.map(() => 4.9), HEMP, MAT.FLAT, 2); Rope.twist(m, pts, DARK);
  }
  static knot(m: Mesh, a: V, dir: number) { for (const [g, c] of [[2.4, INK], [0, HEMP]] as const) { const p: V[] = Array.from({ length: 12 }, (_, i) => [a[0] + Math.cos(i * 0.5236) * (6 + g), a[1] + Math.sin(i * 0.5236) * (7.2 + g)]); m.poly(p, c, MAT.FLAT); stroke(m, [[a[0] - dir * 3, a[1] - 5], [a[0] - dir * 12, a[1] - 22]], [2.6 + g, 1.4 + g], c, MAT.FLAT, 2); } stroke(m, [[a[0] - 5, a[1] + 5], [a[0] + 5, a[1] - 5]], [1.3, 1.3], DARK, MAT.FLAT, 1); }
}
