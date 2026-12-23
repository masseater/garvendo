export type P3 = readonly [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const ball = (c: P3, r: number): Sdf => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
export const egg = (c: P3, r: P3, rot: P3 = [0, 0, 0]): Sdf => {
  const m = euler(rot);
  return (x, y, z) => {
    const a = x - c[0], b = y - c[1], d = z - c[2], u = (m[0] * a + m[1] * b + m[2] * d) / r[0], v = (m[3] * a + m[4] * b + m[5] * d) / r[1], w = (m[6] * a + m[7] * b + m[8] * d) / r[2];
    const k0 = Math.hypot(u, v, w), k1 = Math.hypot(u / r[0], v / r[1], w / r[2]); return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
  };
};
export const euler = (r: P3): number[] => {
  const [a, b, c] = r.map((v) => (v * Math.PI) / 180), [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return [cb * cc, cb * sc, -sb, sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb, ca * sb * cc + sa * sc, ca * sb * sc - sa * cc, ca * cb];
};
export const cone = (a: P3, b: P3, r1: number, r2: number): Sdf => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], yy = px * bx + py * by + pz * bz, zz = yy - l2, qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy, x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1;
    return (Math.sqrt(x2 * a2 * il) + yy * rr) * il - r1;
  };
};
export const slab = (c: P3, h: P3, r = 0, rot: P3 = [0, 0, 0]): Sdf => {
  const m = euler(rot);
  return (x, y, z) => { const a = x - c[0], b = y - c[1], d = z - c[2], u = Math.abs(m[0] * a + m[1] * b + m[2] * d) - h[0] + r, v = Math.abs(m[3] * a + m[4] * b + m[5] * d) - h[1] + r, w = Math.abs(m[6] * a + m[7] * b + m[8] * d) - h[2] + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r; };
};
export const drum = (a: P3, b: P3, r: number, round = 0): Sdf => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l = Math.hypot(bx, by, bz), n: P3 = [bx / l, by / l, bz / l];
  return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = px * n[0] + py * n[1] + pz * n[2], q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - t * t)) - r + round, v = Math.abs(t - l / 2) - l / 2 + round; return Math.min(Math.max(q, v), 0) + Math.hypot(Math.max(q, 0), Math.max(v, 0)) - round; };
};
export const ring = (c: P3, n: P3, r: number, t: number): Sdf => { const l = Math.hypot(...n), u: P3 = [n[0] / l, n[1] / l, n[2] / l]; return (x, y, z) => { const px = x - c[0], py = y - c[1], pz = z - c[2], h = px * u[0] + py * u[1] + pz * u[2], q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - h * h)) - r; return Math.hypot(q, h) - t; }; };
export const any = (k: number, ...s: Sdf[]): Sdf => (x, y, z) => { let d = s[0](x, y, z); for (let i = 1; i < s.length; i++) { const e = s[i](x, y, z); d = e - d > k ? d : d - e > k ? e : smin(d, e, k); } return d; };
export const cut = (k: number, a: Sdf, ...s: Sdf[]): Sdf => (x, y, z) => { let d = a(x, y, z); for (const f of s) d = smax(d, -f(x, y, z), k); return d; };
export const both = (k: number, a: Sdf, b: Sdf): Sdf => (x, y, z) => smax(a(x, y, z), b(x, y, z), k);
export const shell = (a: Sdf, t: number): Sdf => (x, y, z) => Math.abs(a(x, y, z)) - t;
export const grow = (a: Sdf, t: number): Sdf => (x, y, z) => a(x, y, z) - t;
export const mirror = (a: Sdf): Sdf => (x, y, z) => a(x, y, Math.abs(z));
export const below = (h: number): Sdf => (_x, y) => y - h;
export const above = (h: number): Sdf => (_x, y) => h - y;
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 5); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (v: number) => v * v * (3 - 2 * v), u = f(x - i), v = f(y - j), w = f(z - k), L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
};
export const fbm = (x: number, y: number, z: number, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= 0.5; } return s; };
export const ridge = (x: number, y: number, z: number) => 1 - Math.abs(noise(x, y, z)) * 2;
export const bump = (a: Sdf, f: Sdf): Sdf => (x, y, z) => { const d = a(x, y, z); return d > 6 || d < -6 ? d : d + f(x, y, z); };

export const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const curve = (pts: readonly (readonly number[])[], t: number): number[] => {
  const n = pts.length - 1, q = clamp(t) * n, i = Math.min(n - 1, Math.floor(q)), u = q - i, A = pts[Math.max(0, i - 1)], P = pts[i], Q = pts[i + 1], D = pts[Math.min(n, i + 2)];
  return P.map((p, c) => p + 0.5 * u * (Q[c] - A[c] + u * (2 * A[c] - 5 * p + 4 * Q[c] - D[c] + u * (3 * (p - Q[c]) + D[c] - A[c]))));
};
const NT = 56, NA = 64;
export const loft = (a: P3, b: P3, fwd: P3, rows: readonly (readonly number[])[], k = 1, full = false): Sdf => {
  const cols = rows[0].length - 1, T = new Float32Array((NT + 1) * (NA + 1)), wrap = (j: number) => (full ? (j + cols) % cols : j < 0 ? -j : j > cols - 1 ? 2 * (cols - 1) - j : j);
  const at = (row: readonly number[], th: number) => { const q = th * (full ? cols : cols - 1), i = Math.min(full ? cols - 1 : cols - 2, Math.floor(q)), u = q - i, g = (j: number) => row[1 + wrap(j)], A = g(i - 1), P = g(i), Q = g(i + 1), D = g(i + 2); return P + 0.5 * u * (Q - A + u * (2 * A - 5 * P + 4 * Q - D + u * (3 * (P - Q) + D - A))); };
  for (let i = 0; i <= NT; i++) { const t = i / NT; let n = 0; while (n < rows.length - 2 && rows[n + 1][0] < t) n++; const P = rows[n], Q = rows[n + 1], A = rows[Math.max(0, n - 1)], D = rows[Math.min(rows.length - 1, n + 2)], h = Q[0] - P[0], u = (t - P[0]) / h; for (let j = 0; j <= NA; j++) { const th = j / NA, p = at(P, th), q = at(Q, th), m0 = n === 0 ? q - p : ((q - at(A, th)) / (Q[0] - A[0])) * h, m1 = n + 2 >= rows.length ? q - p : ((at(D, th) - p) / (D[0] - P[0])) * h, u2 = u * u, u3 = u2 * u; T[i * (NA + 1) + j] = k * ((2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q + (u3 - u2) * m1); } }
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = unit(sub(b, a)), f = unit(add(fwd, d, -dot(fwd, d))), s = cross(d, f), sg = s[2] < 0 ? -1 : 1, look = (i: number, j: number) => T[i * (NA + 1) + j], arc = full ? 2 * Math.PI : Math.PI;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], h = px * d[0] + py * d[1] + pz * d[2], u = px * f[0] + py * f[1] + pz * f[2], w = (px * s[0] + py * s[1] + pz * s[2]) * sg, rho = Math.hypot(u, w), th = Math.atan2(full ? w : Math.abs(w), u), ta = ((th < 0 ? th + arc : th) / arc) * NA, tq = clamp(h / L) * NT, i = Math.min(NT - 1, Math.floor(tq)), j = Math.min(NA - 1, Math.floor(ta)), v = tq - i, q = ta - j;
    const r00 = look(i, j), r10 = look(i + 1, j), r01 = look(i, j + 1), r11 = look(i + 1, j + 1), R = (r00 + (r10 - r00) * v) * (1 - q) + (r01 + (r11 - r01) * v) * q, gt = (((r10 - r00) * (1 - q) + (r11 - r01) * q) * NT) / L, ga = (((r01 - r00) * (1 - v) + (r11 - r10) * v) * NA) / arc / Math.max(rho, R * 0.6), e = Math.max(-h, h - L, 0);
    return ((e > 0 ? Math.hypot(rho, e) : rho) - R) / Math.sqrt(1 + ga * ga + (e > 0 ? 0 : gt * gt));
  };
};
export const sweep = (pts: readonly (readonly [number, number, number, number])[], k = 0.6): Sdf => any(k, ...pts.slice(1).map((q, i) => cone([pts[i][0], pts[i][1], pts[i][2]], [q[0], q[1], q[2]], pts[i][3], q[3])));
export const spline = (pts: readonly (readonly [number, number, number, number])[], n = 8, k = 0.6): Sdf => sweep(Array.from({ length: n + 1 }, (_, i) => curve(pts, i / n) as unknown as [number, number, number, number]), k);
export const near = (pts: readonly P3[]): Sdf => { const S = pts.slice(1).map((q, i) => { const p = pts[i], d = sub(q, p); return [p, d, dot(d, d) || 1] as const; }); return (x, y, z) => { let m = Infinity; for (const [p, d, l] of S) { const a = x - p[0], b = y - p[1], c = z - p[2], t = Math.max(0, Math.min(1, (a * d[0] + b * d[1] + c * d[2]) / l)), e = (a - d[0] * t) ** 2 + (b - d[1] * t) ** 2 + (c - d[2] * t) ** 2; if (e < m) m = e; } return Math.sqrt(m); }; };
export type Field = { at: Sdf; push: (x: number, y: number, z: number, o: number[]) => number };
export const field = (f: Sdf, lo: P3, hi: P3, res: number): Field => {
  const nx = Math.ceil((hi[0] - lo[0]) / res) + 1, ny = Math.ceil((hi[1] - lo[1]) / res) + 1, nz = Math.ceil((hi[2] - lo[2]) / res) + 1, g = grid(f, lo, nx, ny, nz, res), X = 1, Y = nx, Z = nx * ny;
  const push = (x: number, y: number, z: number, o: number[]): number => {
    const a = clamp((x - lo[0]) / res, 0, nx - 1.001), b = clamp((y - lo[1]) / res, 0, ny - 1.001), c = clamp((z - lo[2]) / res, 0, nz - 1.001), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, n = i + Y * j + Z * k, q000 = g[n], q100 = g[n + X], q010 = g[n + Y], q110 = g[n + X + Y], q001 = g[n + Z], q101 = g[n + X + Z], q011 = g[n + Y + Z], q111 = g[n + X + Y + Z];
    const e00 = q000 + (q100 - q000) * u, e10 = q010 + (q110 - q010) * u, e01 = q001 + (q101 - q001) * u, e11 = q011 + (q111 - q011) * u, f0 = e00 + (e10 - e00) * v, f1 = e01 + (e11 - e01) * v;
    o[0] = (((q100 - q000) * (1 - v) + (q110 - q010) * v) * (1 - w) + ((q101 - q001) * (1 - v) + (q111 - q011) * v) * w) / res; o[1] = ((e10 - e00) * (1 - w) + (e11 - e01) * w) / res; o[2] = (f1 - f0) / res; return f0 + (f1 - f0) * w;
  }, junk = [0, 0, 0]; return { push, at: (x, y, z) => push(x, y, z, junk) };
};
export const grid = (f: Sdf, lo: P3, nx: number, ny: number, nz: number, res: number, cell = 6): Float32Array => {
  const g = new Float32Array(nx * ny * nz), half = cell * res * 0.8661;
  for (let k0 = 0; k0 < nz; k0 += cell) for (let j0 = 0; j0 < ny; j0 += cell) for (let i0 = 0; i0 < nx; i0 += cell) {
    const i1 = Math.min(nx, i0 + cell), j1 = Math.min(ny, j0 + cell), k1 = Math.min(nz, k0 + cell), q = f(lo[0] + (i0 + cell / 2) * res, lo[1] + (j0 + cell / 2) * res, lo[2] + (k0 + cell / 2) * res), skip = Math.abs(q) > half * 1.75 + res;
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) { let n = i0 + nx * (j + ny * k); for (let i = i0; i < i1; i++, n++) g[n] = skip ? q : f(lo[0] + i * res, lo[1] + j * res, lo[2] + k * res); }
  } return g;
};
