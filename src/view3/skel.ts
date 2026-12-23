import { B, BONES, BUILD, RIG, UPPER, rest, segments, type Rest } from "../sculpt/rest.ts";
import { eyeOf } from "../sculpt/visage.ts";
import type { Joints } from "../view/rig.ts";
import { frame, mul, point, rigidInv, v3, type M4, type V3 } from "./vec.ts";
type Q = readonly [number, number, number, number];
type P2 = readonly [number, number];
const RAD = Math.PI / 180, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), flat = (p: readonly number[]): V3 => [p[0], p[1], -p[2]], side = (a: V3, d: V3): V3 => v3.add(a, d, -v3.dot(a, d));
const bone = (a: V3, b: V3, ref: V3): M4 => { const d = v3.unit(v3.sub(b, a)); let x = side(ref, d); if (v3.len(x) < 1e-3) x = [d[1], -d[0], 0]; x = v3.unit(x); return frame(x, d, v3.cross(x, d), a); };
const pull = (m: M4, s: number): M4 => { if (s === 1) return m; const o = m.slice(); for (let i = 4; i < 7; i++) o[i] *= s; return o; };
const quat = (m: M4): Q => {
  const [a, b, c, , d, e, f, , g, h, i] = m, t = a + e + i; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; }
  if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } const s = Math.sqrt(1 + i - a - e) * 2; return [(g + c) / s, (h + f) / s, s / 4, (b - d) / s];
};
const times = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const back = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const blend = (a: Q, b: Q, t = 0.5): Q => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v * (1 - t) + b[i] * t * s), l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const spun = (q: Q, v: V3): V3 => { const u: V3 = [q[0], q[1], q[2]], t = v3.cross(u, v), w = v3.cross(u, t); return [v[0] + 2 * (q[3] * t[0] + w[0]), v[1] + 2 * (q[3] * t[1] + w[1]), v[2] + 2 * (q[3] * t[2] + w[2])]; };
const about = (q: Q, now: V3, was: V3): M4 => { const x = spun(q, [1, 0, 0]), y = spun(q, [0, 1, 0]), z = spun(q, [0, 0, 1]), p = spun(q, was); return frame(x, y, z, v3.sub(now, p)); };
const arcOf = (a: V3, b: V3): Q => { const c = v3.cross(a, b), w = 1 + v3.dot(a, b), l = Math.hypot(...c, w); return l < 1e-4 ? [0, 0, 1, 0] : [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const flex = (s: V3, e: V3, h: V3): V3 => v3.sub(v3.mix(s, h, 0.5), e);
const v = (p: readonly number[]): V3 => [p[0], p[1], p[2]];
export const REST = BUILD.map((b, ch) => {
  const r = rest(b) as Rest, n = flex(v(r.sh), v(r.el), v(r.ha)), ref: V3[] = Array.from({ length: BONES }, () => [1, 0, 0]); ref[B.UN] = ref[B.FN] = n; ref[B.UF] = ref[B.FF] = flat(n); ref[B.ON] = ref[B.OF] = [0, 1, 0];
  const m = segments(b).map(([p, q], i) => bone(v(p), v(q), ref[i])), sN = v(r.sh), cl = v(r.cl); return { r, m, inv: m.map(rigidInv), home: m.map((k) => back(quat(k))), up: v(UPPER), bend: v3.unit(side(n, v(UPPER))), key: v3.unit(v3.sub(sN, cl)), cl, eye: eyeOf(ch) };
});
export const ROOM = [0, 0, 0, 0];
export type Mien = { lid: number; bag: number; jaw: number; brow: number };
export const PLAIN: Mien = { lid: 0, bag: 0, jaw: 0, brow: 0 };
export type Skel = { m: M4[]; root: M4; face: number; at: Record<"pelvis" | "mid" | "chest" | "neck" | "head" | "elN" | "elF" | "haN" | "haF" | "shN" | "shF" | "hipN" | "hipF" | "knN" | "knF" | "anN" | "anF" | "tip" | "butt" | "toeN" | "toeF", V3>; palette: Float32Array };
const ik = (a: V3, t: V3, l1: number, l2: number, hint: V3, stretch: number): [V3, V3] => {
  const full = l1 + l2; let d = v3.sub(t, a), n = v3.len(d) || 1; const u = v3.unit(d), max = full * stretch; if (n > max) { n = max; t = v3.add(a, u, n); } d = v3.sub(t, a);
  const s = n > full * 0.999 ? n / (full * 0.999) : 1, p = l1 * s, q = l2 * s, x = (p * p - q * q + n * n) / (2 * n), h = Math.sqrt(Math.max(0, p * p - x * x)); let o = side(hint, u); if (v3.len(o) < 1e-3) o = [u[1], -u[0], 0]; return [v3.add(v3.add(a, u, x), v3.unit(o), h), t];
};
const level = (h: P2, body: V3, k: number): V3 => { const a = Math.atan2(h[0], h[1]), t = Math.atan2(body[0], body[1]), f = k * clamp((1.6 - Math.abs(a)) / 0.5) * clamp((1.5 - Math.abs(t)) / 0.4), g = a > 0 ? a - Math.min(a, 0.95) * 0.8 * f : a; return [Math.sin(g), Math.cos(g), 0]; };
export type Bolt = { tip: readonly [number, number]; w: number };
export type Stance = { x: number; y: number; z: number; face: number; spin: number; yaw?: number; tool: boolean; grip: number; bolt?: Bolt; mien?: Mien; look?: number };
export const skeleton = (ch: number, j: Joints, tw: number, st: Stance): Skel => {
  const b = BUILD[ch], R = REST[ch], yaw = (st.yaw ?? 30) * RAD, yc = yaw - tw * 1.5 * RAD, yp = yaw * 0.72 - tw * 0.5 * RAD, L3 = (p: P2, z = 0): V3 => [p[0], p[1], z];
  const pelvis = L3(j.pelvis), mid = L3(j.mid), chest = L3(j.chest), neck0 = L3(j.neck), up = (a: V3, c: V3): V3 => v3.unit(v3.sub(c, a)), turn = (d: V3, y: number): [V3, V3] => { const n: V3 = [d[1], -d[0], 0]; return [[n[0] * Math.cos(y), n[1] * Math.cos(y), Math.sin(y)], [-n[0] * Math.sin(y), -n[1] * Math.sin(y), Math.cos(y)]]; };
  const d0 = up(pelvis, mid), d1 = up(mid, chest), d2 = up(chest, neck0), [f0, s0] = turn(d0, yp), [f1, s1] = turn(d1, yc), nx = R.r.neck[0], neck = v3.add(v3.add(chest, d2, b.neck), f1, nx * 0.7), hd = level([j.head[0] - j.neck[0], j.head[1] - j.neck[1]], d1, st.look ?? 1), [fh] = turn(hd, yaw * 0.62), head = v3.add(v3.add(neck, hd, b.head * 0.82), fh, b.head * 0.16);
  const hip = (s: number): V3 => v3.add(v3.add(pelvis, s0, s * b.hw), d0, -2), hipN = hip(1), hipF = hip(-1), arm = b.upper + b.fore, rod: V3 = [Math.cos(j.w), Math.sin(j.w), 0];
  const handZ = (h: P2, s: number): number => { const far = Math.min(1, Math.hypot(h[0] - chest[0], h[1] - chest[1]) / arm); return s * b.sw * (1.15 - 0.95 * far * far) + (st.tool ? 7 : 0); }, twoHands = st.tool && Math.hypot(j.haN[0] - j.haF[0], j.haN[1] - j.haF[1]) < 46, tz = b.sw * 0.55;
  const reach = (s: 1 | -1) => {
    const hand = s > 0 ? j.haN : j.haF, holds = st.tool && (s > 0 || twoHands), goal = L3(hand, holds ? tz : handZ(hand, s)), e2 = s > 0 ? j.elN : j.elF, base = v3.add(v3.add(v3.add(chest, s1, s * b.sw), d1, -4), f1, -1), near = (p: V3): V3 => [f1[0] * p[0] + d1[0] * p[1] + s1[0] * p[2] * s, f1[1] * p[0] + d1[1] * p[1] + s1[1] * p[2] * s, f1[2] * p[0] + d1[2] * p[1] + s1[2] * p[2] * s];
    const hint = (a: V3, h: V3): V3 => [e2[0] - (a[0] + h[0]) / 2, e2[1] - (a[1] + h[1]) / 2 - 6, s * 14], [e0] = ik(base, goal, b.upper, b.fore, hint(base, goal), 1.04), u0 = v3.unit(v3.sub(e0, base)), lift = clamp((v3.dot(u0, d1) + 0.79) / 1.79), fore = clamp(v3.dot(u0, f1), -0.4, 1), sh = v3.add(v3.add(v3.add(base, d1, b.upper * 0.24 * lift ** 1.4), f1, b.upper * 0.13 * fore), s1, -s * b.upper * 0.1 * lift);
    const roll = (e: V3, h: V3): V3 => { const u = v3.unit(v3.sub(e, sh)); return v3.add(flex(sh, e, h), spun(arcOf(near(R.up), u), near(R.bend)), 7); }, fit = (h: V3): [V3, V3] => ik(sh, h, b.upper, b.fore, hint(sh, h), 1.04); let [el, ha] = fit(goal), grip: M4 | null = null;
    if (holds) { const f = v3.unit(v3.sub(ha, el)); let d = side(f, rod); d = v3.len(d) < 0.2 ? v3.unit(side([0, -1, 0], rod)) : v3.unit(d); const x: V3 = v3.dot(side(roll(el, ha), f), rod) < -6 ? [-rod[0], -rod[1], 0] : rod, z = v3.cross(x, d); [el, ha] = fit(v3.add(v3.add(goal, d, -7.2 * b.hand), z, -s * 2 * b.hand)); grip = frame(x, d, z, ha); }
    const n = roll(el, ha), U = bone(sh, el, n), F = bone(el, ha, n); return { sh, el, ha, U, F, G: grip ?? mul(mul(F, R.inv[s > 0 ? B.FN : B.FF]), R.m[s > 0 ? B.GN : B.GF]) };
  }, N = reach(1), F = reach(-1);
  const foot = (k: P2, a: P2, h: V3, s: number): [V3, V3, V3] => { const tilt = clamp(((k[0] - a[0]) / b.shin - 0.35) / 0.45) * (a[1] < 14 ? 1 : 0), t: V3 = [a[0] + tilt * 5, a[1] + tilt * 9, s * (b.hw + 6)], hint: V3 = [k[0] - (h[0] + a[0]) / 2 + f0[0] * 8, k[1] - (h[1] + a[1]) / 2 + 3, s * 5 + f0[2] * 6], [kn, an] = ik(h, t, b.thigh, b.shin, hint, 1.08), sd = v3.unit(v3.sub(an, kn)), lift = tilt > 0 ? 0 : clamp((an[1] - 12) / 26), fl: V3 = [Math.cos(0.35), tilt * -0.55, Math.sin(0.35) * (s > 0 ? 1.25 : 0.4)], perp: V3 = [-sd[1] * 0.93 + sd[0] * 0.36, sd[0] * 0.93 + sd[1] * 0.36, 0.12], flipd: V3 = perp[0] * f0[0] + perp[1] * f0[1] < -0.2 ? [-perp[0], -perp[1], perp[2]] : perp; return [kn, an, v3.add(an, v3.unit(v3.mix(fl, flipd, lift)), 18)]; };
  const [knN, anN, toeN] = foot(j.knN, j.anN, hipN, 1), [knF, anF, toeF] = foot(j.knF, j.anF, hipF, -1), fly = st.bolt, tw3 = fly ? fly.w : j.w, tip: V3 = fly ? [fly.tip[0], fly.tip[1], tz] : [j.tip[0], j.tip[1], tz], butt: V3 = fly ? [tip[0] - Math.cos(tw3) * 207, tip[1] - Math.sin(tw3) * 207, tz] : [j.haN[0] - rod[0] * 100, j.haN[1] - rod[1] * 100, tz], ls = (a: V3, c: V3, l: number) => v3.len(v3.sub(c, a)) / l, front = (h: V3, k: V3, a: V3): V3 => v3.add(v3.sub(k, v3.mix(h, a, 0.5)), f0, 6);
  const P: M4[] = [bone(pelvis, mid, f0), bone(mid, chest, f1), bone(chest, neck, f1), bone(neck, v3.add(head, hd, b.head), fh), N.U, N.F, N.G, F.U, F.F, F.G, bone(hipN, knN, front(hipN, knN, anN)), bone(knN, anN, front(hipN, knN, anN)), bone(anN, toeN, v3.sub(knN, anN)), bone(hipF, knF, front(hipF, knF, anF)), bone(knF, anF, front(hipF, knF, anF)), bone(anF, toeF, v3.sub(knF, anF)), bone(tip, butt, [Math.sin(tw3), -Math.cos(tw3), 0])];
  const S: Partial<Record<number, number>> = { [B.UN]: ls(N.sh, N.el, b.upper), [B.FN]: ls(N.el, N.ha, b.fore), [B.UF]: ls(F.sh, F.el, b.upper), [B.FF]: ls(F.el, F.ha, b.fore), [B.TN]: ls(hipN, knN, b.thigh), [B.SN]: ls(knN, anN, b.shin), [B.TF]: ls(hipF, knF, b.thigh), [B.SF]: ls(knF, anF, b.shin) };
  const q = P.map((p, i) => times(quat(p), R.home[i])), W = P.map((p, i) => pull(p, S[i] ?? 1)), L = W.map((p, i) => mul(p, R.inv[i])), put = (k: number, m: M4) => { L[k] = m; }, r = R.r;
  for (const s of [1, -1] as const) {
    const A = s > 0 ? N : F, m = (p: readonly number[]): V3 => (s > 0 ? v(p) : flat(p)), [un, fn, gn, tn, sn] = s > 0 ? [B.UN, B.FN, B.GN, B.TN, B.SN] : [B.UF, B.FF, B.GF, B.TF, B.SF], H = s > 0 ? [B.CN, B.AN, B.EN, B.WN, B.HN, B.KN] : [B.CF, B.AF, B.EF, B.WF, B.HF, B.KF], c = point(L[B.RIB], m(R.cl)), qc = times(arcOf(v3.unit(spun(q[B.RIB], m(R.key))), v3.unit(v3.sub(A.sh, c))), q[B.RIB]);
    put(H[0], about(qc, c, m(R.cl))); put(H[1], about(blend(qc, q[un]), A.sh, m(r.sh))); put(H[2], about(blend(q[un], q[fn]), A.el, m(r.el))); put(H[3], about(blend(q[fn], q[gn]), A.ha, m(r.ha))); put(H[4], about(blend(q[B.PEL], q[tn]), s > 0 ? hipN : hipF, m(r.hip))); put(H[5], about(blend(q[tn], q[sn]), s > 0 ? knN : knF, m(r.kn)));
  }
  const e = st.mien ?? PLAIN, hinge = (o: readonly number[], deg: number, dy = 0): M4 => { const a = deg * RAD, z: Q = [0, 0, Math.sin(a / 2), Math.cos(a / 2)]; return mul(L[B.HEAD], about(z, [o[0], o[1] + dy, 0], [o[0], o[1], 0])); }; put(B.JAW, hinge(r.jaw, -e.jaw)); put(B.LID, hinge(R.eye, -e.lid)); put(B.BAG, hinge(R.eye, e.bag)); put(B.BROW, hinge(R.eye, -e.brow * 0.6, e.brow * R.eye[3]));
  const c = Math.cos(st.spin), sn = Math.sin(st.spin), root = new Float32Array([st.face * c, 0, -sn * st.face, 0, 0, 1, 0, 0, sn, 0, c, 0, st.x, st.y, st.z, 1]), palette = new Float32Array((RIG + ROOM[ch]) * 12); L.forEach((l, i) => { const k = mul(root, l); for (let a = 0; a < 3; a++) for (let d = 0; d < 4; d++) palette[i * 12 + a * 4 + d] = k[d * 4 + a]; });
  const g = (p: V3) => point(root, p); return { m: W.map((p) => mul(root, p)), root, face: st.face, palette, at: { pelvis: g(pelvis), mid: g(mid), chest: g(chest), neck: g(neck), head: g(head), elN: g(N.el), elF: g(F.el), haN: g(N.ha), haF: g(F.ha), shN: g(N.sh), shF: g(F.sh), hipN: g(hipN), hipF: g(hipF), knN: g(knN), knF: g(knF), anN: g(anN), anF: g(anF), tip: g(tip), butt: g(butt), toeN: g(toeN), toeF: g(toeF) } };
};
export const carried = (s: Skel, ch: number, b: number, p: V3): V3 => point(s.m[b], point(REST[ch].inv[b], p));
