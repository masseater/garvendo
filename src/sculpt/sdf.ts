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
