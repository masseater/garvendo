import type { P3, Sdf } from "./sdf.ts";
export type Paint = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => readonly [number, number, number];
export type Part = { sdf: Sdf; lo: P3; hi: P3; res: number; bones: number[]; mat: number; paint: Paint; soft?: number };
export type Soup = { pos: number[]; nor: number[]; col: number[]; mat: number[]; bone: number[]; wt: number[]; idx: number[] };
export const soup = (): Soup => ({ pos: [], nor: [], col: [], mat: [], bone: [], wt: [], idx: [] });
export type Seg = readonly [P3, P3];
const near = (p: P3, [a, b]: Seg) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], t = Math.max(0, Math.min(1, l ? ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l : 0)); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t); };
export const carve = (out: Soup, part: Part, segs: readonly Seg[]) => {
  const { sdf, lo, hi } = part, res = part.res * (part.res < 0.5 ? 1.15 : 1.4), nx = Math.ceil((hi[0] - lo[0]) / res) + 1, ny = Math.ceil((hi[1] - lo[1]) / res) + 1, nz = Math.ceil((hi[2] - lo[2]) / res) + 1, g = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[at(i, j, k)] = sdf(lo[0] + i * res, lo[1] + j * res, lo[2] + k * res);
  const id = new Int32Array(nx * ny * nz).fill(-1), base = out.pos.length / 3; let n = 0;
  const grad = (x: number, y: number, z: number, e: number): P3 => { const a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v: number[] = []; for (let c = 0; c < 8; c++) { const q = g[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; v.push(q); if (q < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0; for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) { const b = a | s; if (b === a || (v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + (s === 1 ? t : 0); sy += ((a >> 1) & 1) + (s === 2 ? t : 0); sz += (a >> 2) + (s === 4 ? t : 0); cnt++; }
    let x = lo[0] + (i + sx / cnt) * res, y = lo[1] + (j + sy / cnt) * res, z = lo[2] + (k + sz / cnt) * res;
    const q = grad(x, y, z, res * 0.4), d = Math.max(-res, Math.min(res, sdf(x, y, z))) * 0.8; x -= q[0] * d; y -= q[1] * d; z -= q[2] * d; const nn = grad(x, y, z, res * 0.55);
    let ao = 0; for (const [h, w] of [[1.5, 0.35], [4, 0.35], [9, 0.3]]) ao += w * Math.max(0, Math.min(1, sdf(x + nn[0] * h, y + nn[1] * h, z + nn[2] * h) / h));
    const c = part.paint(x, y, z, nn[0], nn[1], nn[2]); id[at(i, j, k)] = base + n++; out.pos.push(x, y, z); out.nor.push(nn[0], nn[1], nn[2]); out.col.push(c[0], c[1], c[2], ao); out.mat.push(part.mat);
    const ds = part.bones.map((b) => [b, near([x, y, z], segs[b])]).sort((p, r) => p[1] - r[1]).slice(0, 4), s = part.soft ?? 3.2, ws = ds.map(([, r]) => Math.exp(-(r - ds[0][1]) / s)), tot = ws.reduce((p, r) => p + r, 0); for (let e = 0; e < 4; e++) { out.bone.push(ds[e]?.[0] ?? 0); out.wt.push(ds[e] ? ws[e] / tot : 0); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[at(i, j, k)] < 0; const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) out.idx.push(a, c, b, a, d, c); else out.idx.push(a, b, c, a, c, d); };
    if (s !== g[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== g[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== g[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
};
export const pack = (s: Soup): Uint8Array => {
  const n = s.pos.length / 3, m = s.idx.length, stride = 24, out = new Uint8Array(8 + n * stride + m * 4), v = new DataView(out.buffer); v.setUint32(0, n, true); v.setUint32(4, m, true);
  for (let i = 0; i < n; i++) {
    const o = 8 + i * stride; for (let c = 0; c < 3; c++) v.setInt16(o + c * 2, Math.round(s.pos[i * 3 + c] * 100), true); v.setInt16(o + 6, s.mat[i], true);
    for (let c = 0; c < 3; c++) v.setInt8(o + 8 + c, Math.round(s.nor[i * 3 + c] * 127)); v.setInt8(o + 11, 0);
    for (let c = 0; c < 4; c++) v.setUint8(o + 12 + c, Math.max(0, Math.min(255, Math.round(s.col[i * 4 + c] * 255))));
    let left = 255; const w = [0, 1, 2, 3].map((c) => Math.round(s.wt[i * 4 + c] * 255)); for (let c = 1; c < 4; c++) left -= w[c]; w[0] = Math.max(0, left);
    for (let c = 0; c < 4; c++) { v.setUint8(o + 16 + c, s.bone[i * 4 + c]); v.setUint8(o + 20 + c, w[c]); }
  }
  for (let i = 0; i < m; i++) v.setUint32(8 + n * stride + i * 4, s.idx[i], true); return out;
};
export const squeeze = (d: Uint8Array): Uint8Array => { const v = new DataView(d.buffer, d.byteOffset, d.byteLength), n = v.getUint32(0, true), m = v.getUint32(4, true), o = new Uint8Array(d.length); o.set(d.subarray(0, 8)); let at = 8; for (let c = 0; c < 24; c++) for (let i = 0, prev = 0; i < n; i++) { const b = d[8 + i * 24 + c]; o[at++] = (b - prev) & 255; prev = b; } const q = new DataView(o.buffer), base = 8 + n * 24; const out = new Uint32Array(m); for (let i = 0, prev = 0; i < m; i++) { const x = v.getUint32(base + i * 4, true), e = x - prev; out[i] = ((e << 1) ^ (e >> 31)) >>> 0; prev = x; } for (let c = 0; c < 4; c++) for (let i = 0; i < m; i++) q.setUint8(at++, (out[i] >>> (c * 8)) & 255); return o; };
export const swell = (o: Uint8Array): ArrayBuffer => { const q = new DataView(o.buffer, o.byteOffset, o.byteLength), n = q.getUint32(0, true), m = q.getUint32(4, true), d = new Uint8Array(o.length), v = new DataView(d.buffer); d.set(o.subarray(0, 8)); let at = 8; for (let c = 0; c < 24; c++) for (let i = 0, prev = 0; i < n; i++) { prev = (prev + o[at++]) & 255; d[8 + i * 24 + c] = prev; } const base = 8 + n * 24; for (let i = 0, prev = 0; i < m; i++) { const e = (o[at + i] | (o[at + m + i] << 8) | (o[at + m * 2 + i] << 16) | (o[at + m * 3 + i] << 24)) >>> 0; prev += (e >>> 1) ^ -(e & 1); v.setUint32(base + i * 4, prev, true); } return d.buffer; };
