import type { Move } from "../sim/types.ts";
import type { Limb } from "./limb.ts";
import { mix, X, type Act, type How, type Pose, type Via } from "./pose.ts";
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const soft = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };
export const quick = (t: number, p = 2.2) => 1 - (1 - clamp(t)) ** p;
export const span = (t: number, a: number, b: number) => clamp((t - a) / Math.max(0.01, b - a));
const rise = (u: number) => (soft(u) + quick(u)) / 2, whip = (p: number) => (u: number) => clamp(u) ** p, drive = (u: number) => soft(clamp(u) ** 1.35);
type Beat = { lag: number; lead: number; early: number; go: (u: number) => number; fol: number; ret: number };
const HIPS: Beat = { lag: 0, lead: 2.6, early: 1.4, go: soft, fol: -0.5, ret: -2.5 }, SEAT: Beat = { lag: 0, lead: 1.6, early: 0.5, go: soft, fol: 0, ret: -1.5 }, TRUNK: Beat = { lag: 0.4, lead: 1.2, early: 0.3, go: drive, fol: 0.6, ret: -0.5 }, RIBS: Beat = { lag: 0.8, lead: 0.3, early: -0.7, go: drive, fol: 1.2, ret: 0.5 }, SKULL: Beat = { lag: 1.2, lead: 0, early: -1.2, go: drive, fol: 1.6, ret: 0.5 };
const FIST: Beat = { lag: 1, lead: 0, early: 0, go: whip(2.3), fol: 0, ret: 2 }, SPARE: Beat = { lag: 0.6, lead: 0.9, early: 0.2, go: drive, fol: 0.8, ret: 1.2 }, TOOL: Beat = { lag: 1.4, lead: -0.3, early: 0, go: whip(2.6), fol: 0.6, ret: 2.6 }, KICK: Beat = { lag: 0.4, lead: 0.4, early: 0, go: whip(1.9), fol: 0, ret: -1 }, TREAD: Beat = { lag: 0.2, lead: 1.2, early: 0.8, go: whip(1.5), fol: 0, ret: -1.5 };
const GROUP: [Beat, number[]][] = [[HIPS, [X.px, X.hip]], [SEAT, [X.py]], [TRUNK, [X.lean, X.tw, X.side]], [RIBS, [X.bend]], [SKULL, [X.hd, X.hy]], [TOOL, [X.w, X.wz, X.L]]];
type P3 = [number, number, number];
export const arc = (a: P3, b: P3, u: number, via?: Via): P3 => {
  if (u <= 0) return a; if (u >= 1) return b; if (via) { const v = 1 - u, c = (i: 0 | 1 | 2) => 2 * via[i] - (a[i] + b[i]) / 2; return [0, 1, 2].map((i) => v * v * a[i] + 2 * v * u * c(i as 0) + u * u * b[i]) as P3; }
  const ra = Math.hypot(a[0], a[1]), rb = Math.hypot(b[0], b[1]), z = a[2] + (b[2] - a[2]) * u, qa = Math.atan2(a[1], a[0]); let d = Math.atan2(b[1], b[0]) - qa; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) > 2.5 || ra < 12 || rb < 12) return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z]; const r = ra + (rb - ra) * u, q = qa + d * u; return [Math.cos(q) * r, Math.sin(q) * r, z];
};
const NEAR = [X.nhx, X.nhy, X.nhz] as const, FAR = [X.fhx, X.fhy, X.fhz] as const, HAND = { n: NEAR, f: FAR };
export type Step = { x: number; y: number; free: boolean; due: number; stay?: boolean; fix?: boolean; skid?: number; now?: boolean };
export type Shape = { pose: Pose; n: Step; f: Step; hot: number; bite: number };
const HAUL = 0.56;
export const beatOf = (m: Move, t: number): number => { const n = (t - m.s) / (m.gap ?? 4); return Math.max(0, Math.min((m.hits ?? 1) - 1, Math.floor(n + 1 - HAUL))); };
export const nearHit = (m: Move, t: number): number => { const hits = m.hits ?? 1, n = (t - m.s) / (m.gap ?? 4); if (hits < 2 || n <= 0 || n >= hits - 1) return 1; const v = n - Math.floor(n); return v < HAUL ? 1 - quick(v / HAUL, 1.7) : ((v - HAUL) / (1 - HAUL)) ** 1.7; };
export const perHit = (seq: readonly Pose[], hits: number) => Math.round((seq.length - 1) / Math.max(1, hits - 1));
const CUTS = [[0, HAUL, 1], [0, 0.36, 0.68, 1]];
const cutAt = (m: Move, per: number, t: number): { n: number; j: number; u: number } | null => { const g = m.gap ?? 4, hits = m.hits ?? 1, n = Math.min(hits - 1, Math.floor((t - m.s) / g)), v = n >= hits - 1 ? 0 : (t - m.s) / g - n; if (v <= 0) return null; const cuts = CUTS[per > 2 ? 1 : 0], j = cuts.findIndex((c) => v < c) - 1; return { n, j, u: (v - cuts[j]) / (cuts[j + 1] - cuts[j]) }; };
export const sweepOf = (m: Move, a: Act, t: number): Limb | undefined => { if (!a.sweeps || !a.seq) return undefined; const q = cutAt(m, perHit(a.seq, m.hits ?? 1), t); return q ? a.sweeps[q.n]?.[q.j] : undefined; };
const relay = (seq: readonly Pose[], m: Move, t: number): Pose => { const hits = m.hits ?? 1, per = perHit(seq, hits), q = cutAt(m, per, t); if (!q) return seq[Math.max(0, Math.min(hits - 1, Math.floor((t - m.s) / (m.gap ?? 4)))) * per]; const { n, j, u } = q, out = j < per - 1, A = seq[n * per + j], B = seq[n * per + j + 1], e = out ? quick(u, 1.7) : u ** 1.7, o = mix(A, B, out ? quick(u, 1.5) : u ** 1.25), p = arc([A[X.nhx], A[X.nhy], A[X.nhz]], [B[X.nhx], B[X.nhy], B[X.nhz]], e), z = arc([A[X.fhx], A[X.fhy], A[X.fhz]], [B[X.fhx], B[X.fhy], B[X.fhz]], e); NEAR.forEach((c, i) => (o[c] = p[i])); FAR.forEach((c, i) => (o[c] = z[i])); return o; };
export const paceOf = (m: Move, how: How = {}) => { const D = clamp(m.s * 0.38, 2.4, 5.6) * (how.D ?? (m.special ? 1.5 : 1)), A = clamp(m.s * 0.44, 1.5, Math.max(1.5, m.s - D - 0.3)); return { D, A, B: m.s - D, end: m.s - 1 + m.a, out: m.s - 1 + m.a + m.r }; };
export const strike = (m: Move, a: Act, b: Pose, time: number, limb: Limb, o: { lead: number; coil: number; hit: boolean; creep: number; since: number }): Shape => {
  const h = a.how ?? {}, s = m.s, { A, B, end, out } = paceOf(m, h), many = (m.hits ?? 1) > 1 && a.seq, press = 1 - (1 - o.creep) ** 2, t = time + (many ? clamp((o.creep - 0.4) / 0.6) ** 1.5 : press) * 0.8, q = clamp(s / 13, 0.4, 1.25) * o.lead, z = clamp(m.r / 22, 0.4, 1.2), K = many && t >= s ? relay(a.seq!, m, t) : a.K, from = a.pre && t < s ? flow([[0, b], ...a.pre], t, 0.6) : null, last = !many && a.K2 ? soft(span(t, s, end + 1) ** 1.4) : 0, flip = a.C && o.hit ? quick(Math.max(press * 1.5, o.since > 0 ? 1 : 0, span(t, s, s + 3))) : 0, F = a.F ?? mix(a.K, b, 0.4), G = a.G, coil = (h.coil ?? o.coil) * soft(span(t, A * 0.7, B + 1)), over = 0.1 * quick(span(t, s, end + 2));
  const fa = many ? Math.max(s + m.a * 0.7, s + (m.gap ?? 4) * (m.hits! - 1) + 2) : s + m.a * 0.7, fb = end + m.r * (G ? 0.22 : 0.34), stay = h.stay ?? 0.1, ra = end + m.r * (G ? stay + 0.4 : 0.32), rb = out + 4, snap = 0.45 + 0.55 * span(s, 6, 12), E = (g: Beat) => [rise(span(t, g.lag * q, A + g.lag * q)), g.go(span(t, B - g.lead * q, s - g.early * q) ** (g.go(0.5) < 0.4 ? snap : 1)), quick(span(t, fa + g.fol * z, fb + g.fol * z), 2), soft(span(t, ra + g.ret * z, rb + g.ret * z)), G ? soft(span(t, end + m.r * stay + g.fol * z, end + m.r * (h.stay ? stay + 0.3 : 0.56) + g.fol * z)) : 0] as const;
  const pose = b.slice(), run = (c: number, e: readonly number[], swell: number) => { const w = a.W[c] + (a.W[c] - b[c]) * coil; let v = from ? from[c] + (w - a.W[c]) * e[0] : b[c] + (w - b[c]) * e[0]; v += (K[c] + (K[c] - a.W[c]) * swell - v) * e[1]; if (last) v += (a.K2![c] - v) * last; if (flip) v += (a.C![c] - v) * flip; v += (F[c] - v) * e[2]; if (G) v += (G[c] - v) * e[4]; return v + (b[c] - v) * e[3]; };
  for (const [g, cs] of GROUP) { const e = E(g); for (const c of cs) pose[c] = run(c, e, g === HIPS || g === TRUNK || g === RIBS ? over : 0); }
  const both = limb === "both" || limb === "tip" || limb === "butt"; for (const k of ["n", "f"] as const) { const C = HAND[k], g = both || limb === (k === "n" ? "haN" : "haF") || (limb === "elF" && k === "f") ? FIST : SPARE, e = E(g), at = (p: Pose): P3 => [p[C[0]], p[C[1]], p[C[2]]], w = at(a.W), b0 = at(b); let p = from ? at(from) : arc(b0, [0, 1, 2].map((i) => w[i] + (w[i] - b0[i]) * coil) as P3, e[0], h[k === "n" ? "bn" : "bf"]); p = arc(p, at(K), e[1], h[k]); if (last) p = arc(p, at(a.K2!), last); if (flip) p = arc(p, at(a.C!), flip); p = arc(p, at(F), e[2]); if (G) p = arc(p, at(G), e[4]); p = arc(p, b0, e[3], h[k === "n" ? "rn" : "rf"]); C.forEach((c, i) => (pose[c] = p[i])); }
  if (h.back && o.hit) { const v = h.back * quick(o.since / 2) * (1 - span(t, end + m.r * 0.08, end + m.r * 0.36)); pose[X.nhx] -= v; pose[X.fhx] -= v; }
  { const e = E(SPARE), on = (p: Pose) => p[X.on]; let v = from ? on(from) : on(b) + (on(a.W) - on(b)) * e[0]; v += (on(K) - v) * e[1]; v += (on(F) - v) * e[2]; if (G) v += (on(G) - v) * e[4]; pose[X.on] = v + (on(b) - v) * e[3] > 0.5 ? 1 : 0; }
  pose[X.e] = t < 1 ? b[X.e] : t < s - 1 ? a.W[X.e] : t < end + m.r * 0.3 ? K[X.e] : t < end + m.r * 0.7 ? (G ?? F)[X.e] : b[X.e];
  const foot = (ix: number, iy: number, iz: number, name: Limb): Step => {
    const up = [b, a.W, K, F, ...(G ? [G] : []), ...(a.K2 ? [a.K2] : []), ...(a.seq ?? []), ...(a.pre ?? []).map((q) => q[1])].some((p) => p[iy] > 6), due = t < s ? s - 1 - t : 0;
    if (!up) { const gap = K[ix] - b[ix], go = h.step ? h.step.includes(ix === X.nfx ? "n" : "f") : ix === X.ffx ? gap > 8 || gap < -20 : gap > 20 || (gap < -14 && K[X.py] < -30); return { x: go && t >= B - 2.6 * q && t < end + m.r * 0.42 ? K[ix] : from ? from[ix] : b[ix], y: 0, free: false, due }; }
    const e = E(limb === name || limb === "knN" ? KICK : TREAD), at = (p: Pose): P3 => [p[ix], p[iy], p[iz]], w = at(a.W); let p: P3 = from ? at(from) : at(b); if (!from) p = p.map((v, i) => v + (w[i] - v) * e[0]) as P3; p = limb === name && h.foot ? arc(p, at(K), e[1], h.foot) : (p.map((v, i) => v + (at(K)[i] - v) * e[1]) as P3); if (last) p = arc(p, at(a.K2!), last); if (flip) p = arc(p, at(a.C!), flip); p = p.map((v, i) => v + (at(F)[i] - v) * e[2]) as P3; if (G) p = p.map((v, i) => v + (at(G)[i] - v) * e[4]) as P3; p = p.map((v, i) => v + (at(b)[i] - v) * e[3]) as P3; pose[iz] = p[2]; return { x: p[0], y: p[1], free: p[1] > 4, due };
  };
  const n = foot(X.nfx, X.nfy, X.nfz, "anN"), f = foot(X.ffx, X.ffy, X.ffz, "anF"), cue = !a.aft ? 0 : !a.aft.hit ? t : o.hit ? o.since : t - end; if (a.aft && cue > (a.aft.hit ? 0 : a.aft.ks[0][0] - 4)) {
    const ks = a.aft.ks, last = ks[ks.length - 1][0], p = flow([...ks, [a.aft.hit ? last + 8 : Math.max(last + 3, out + 3), b]], cue, 0.6), u = soft((cue - (a.aft.hit ? 0 : ks[0][0] - 4)) / 5); for (let c = 0; c < pose.length; c++) if (c !== X.e && c !== X.on) pose[c] += (p[c] - pose[c]) * u; pose[X.e] = u > 0.5 ? p[X.e] : pose[X.e];
    for (const [q, x, y] of [[n, X.nfx, X.nfy], [f, X.ffx, X.ffy]] as const) { q.x += (p[x] - q.x) * u; q.y += (p[y] - q.y) * u; q.free = q.y > 4; }
  }
  return { pose, n, f, hot: t < B ? 0 : t < s ? soft(span(t, B - 1, s - 0.5)) : 1 - soft(span(t, end + 1, end + m.r * 0.5)), bite: t <= s ? soft(span(t, A, s - 1)) : 1 - soft(span(time, end, end + 2.5)) };
};
const slope = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));
export type Key = readonly [number, Pose];
const LAG: number[] = Array.from({ length: 26 }, () => 0); for (const [v, cs] of [[-1.2, [X.px, X.hip]], [-0.6, [X.py]], [0.4, [X.bend]], [1, [X.nhx, X.nhy, X.nhz, X.fhx, X.fhy, X.fhz]], [1.4, [X.hd, X.hy, X.w, X.wz]]] as const) for (const c of cs) LAG[c] = v;
export const flow = (ks: readonly Key[], t: number, lag = 1): Pose => {
  const n = ks.length, first = ks[0][1]; return first.map((_, c) => {
    const at = t - LAG[c] * lag; if (n === 1 || at <= ks[0][0]) return first[c]; if (at >= ks[n - 1][0]) return ks[n - 1][1][c]; let i = 0; while (i < n - 2 && at >= ks[i + 1][0]) i++; const [t0, p0] = ks[i], [t1, p1] = ks[i + 1]; if (c === X.e || c === X.on) return (at - t0) / (t1 - t0) < 0.5 ? p0[c] : p1[c];
    const d = (p1[c] - p0[c]) / (t1 - t0), dl = i > 0 ? (p0[c] - ks[i - 1][1][c]) / (t0 - ks[i - 1][0]) : 0, dr = i < n - 2 ? (ks[i + 2][1][c] - p1[c]) / (ks[i + 2][0] - t1) : 0, m0 = slope(dl, d), m1 = slope(d, dr), l = t1 - t0, u = (at - t0) / l, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0[c] + (u3 - 2 * u2 + u) * l * m0 + (3 * u2 - 2 * u3) * p1[c] + (u3 - u2) * l * m1;
  });
};
