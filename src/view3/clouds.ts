export const NOISE = { cells: 32, fine: 3, n: 96 } as const;
export const clouds = (): Uint8Array => {
  const { cells: C, fine: F, n: N } = NOISE, g = new Float32Array(C * C * C * 3), out = new Uint8Array(N * N * N), raw = new Float32Array(N * N * N); let s = 1234567;
  const roll = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9; return ((s >>> 9) & 65535) / 65536; };
  for (let i = 0; i < C * C * C; i++) { const z = roll() * 2 - 1, a = roll() * Math.PI * 2, r = Math.sqrt(1 - z * z); g[i * 3] = Math.cos(a) * r; g[i * 3 + 1] = Math.sin(a) * r; g[i * 3 + 2] = z; }
  const at = Array.from({ length: F }, (_, k) => (k + 0.5) / F), fade = at.map((t) => t * t * t * (t * (t * 6 - 15) + 10)), cell = (x: number, y: number, z: number) => ((z % C) * C * C + (y % C) * C + (x % C)) * 3;
  let sum = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let cx = 0; cx < C; cx++) {
    const cz = (z / F) | 0, cy = (y / F) | 0, fz = at[z % F], fy = at[y % F], wz = fade[z % F], wy = fade[y % F], c: number[] = [];
    for (let k = 0; k < 8; k++) { const o = cell(cx + (k & 1), cy + ((k >> 1) & 1), cz + (k >> 2)); c.push(g[o], g[o + 1] * (fy - ((k >> 1) & 1)) + g[o + 2] * (fz - (k >> 2))); }
    for (let q = 0; q < F; q++) { const fx = at[q], wx = fade[q], e = (k: number) => { const l = c[k * 4] * fx + c[k * 4 + 1], r = c[k * 4 + 2] * (fx - 1) + c[k * 4 + 3]; return l + (r - l) * wx; }, a = e(0), b = e(1), d = e(2), h = e(3), lo = a + (b - a) * wy, hi = d + (h - d) * wy, v = lo + (hi - lo) * wz; raw[(z * N + y) * N + cx * F + q] = v; sum += v * v; }
  }
  const k = 0.314 / Math.sqrt(sum / raw.length); for (let i = 0; i < raw.length; i++) out[i] = Math.max(0, Math.min(255, Math.round((raw[i] * k * 0.5 + 0.5) * 255)));
  return out;
};
