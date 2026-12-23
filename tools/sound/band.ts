import { existsSync, readdirSync } from "node:fs";
import * as D from "./dsp.ts";
export const LIB = process.env.SAMPLES ?? "/home/user/sfzinstruments", FS = process.env.FREESOUND ?? "/home/user/audio/fs";
const DR = `${LIB}/karoryfer.big-rusty-drums/Samples`, GT = `${LIB}/karoryfer.black-and-green-guitars/Samples`, BS = `${LIB}/karoryfer.growlybass`, VC = `${LIB}/karoryfer-bigcat.cello/Samples`;
export const NAME = ["c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b"];
export const fs = (id: number) => D.load(`${FS}/${id}.ogg`);
type Piece = { dir: string; pre: string; top: number; mics: [string, number][]; pan: number };
const KIT: Record<string, Piece> = {
  K: { dir: "kick_24/kick", pre: "k", top: 14, mics: [["kick", 1], ["oh", 0.5], ["sn", 0.12]], pan: 0 }, S: { dir: "snare_14/rimshot", pre: "sn_rims", top: 6, mics: [["top", 1], ["btm", 0.4], ["oh", 0.7]], pan: 0 }, s: { dir: "snare_14/center", pre: "sn_center", top: 10, mics: [["top", 1], ["btm", 0.5], ["oh", 0.6]], pan: 0 },
  h: { dir: "hihat_14/tc", pre: "ht_tc", top: 8, mics: [["cl", 0.7], ["oh", 0.7]], pan: -0.35 }, H: { dir: "hihat_14/ho", pre: "ht_ho", top: 4, mics: [["cl", 0.7], ["oh", 0.7]], pan: -0.35 }, C: { dir: "crash_17/cr", pre: "cr", top: 5, mics: [["cl", 0.5], ["oh", 1]], pan: -0.5 }, N: { dir: "china_18/cn", pre: "cn", top: 5, mics: [["cl", 0.5], ["oh", 1]], pan: 0.55 }, R: { dir: "ride_22/bl", pre: "rd_bl", top: 4, mics: [["cl", 0.7], ["oh", 0.6]], pan: 0.4 }, X: { dir: "stack_3_layer/ed", pre: "st_ed", top: 6, mics: [["cl", 0.8], ["oh", 0.6]], pan: 0.3 },
  T: { dir: "tom_18/center", pre: "t18", top: 8, mics: [["cl", 1], ["oh", 0.6]], pan: 0.15 }, F: { dir: "tom_22/center", pre: "t22", top: 7, mics: [["cl", 1], ["oh", 0.6]], pan: 0.4 }, t: { dir: "tom_14/center", pre: "t14", top: 8, mics: [["cl", 1], ["oh", 0.6]], pan: -0.2 },
};
const tops = new Map<string, number>();
const file = (p: Piece, mic: string, v: number, rr: number) => { const d = `${DR}/${p.dir}/${mic}`; let n = tops.get(d); if (n === undefined) { n = existsSync(d) ? Math.max(...readdirSync(d).map((f) => Number(/_vl(\d+)_/.exec(f)?.[1] ?? 1))) : 0; tops.set(d, n); } if (!n) return null; return D.load(`${d}/${p.pre}_vl${Math.max(1, Math.min(n, Math.round(v * n)))}_rr${1 + (rr % 4)}.flac`); };
export type Hit = { t: number; k: string; v: number };
export const drums = (hits: Hit[], sec: number, seed: number) => {
  const r = D.rand(seed), out: Record<string, D.Stereo> = { kick: D.buf(sec), snare: D.buf(sec), toms: D.buf(sec), cym: D.buf(sec), over: D.buf(sec) }; let rr = 0;
  const byHat = hits.filter((h) => "hH".includes(h.k)).map((h) => h.t);
  for (const h of hits) { const p = KIT[h.k]; if (!p) continue; rr += 1 + Math.floor(r() * 3); const to = h.k === "K" ? "kick" : "sS".includes(h.k) ? "snare" : "tTF".includes(h.k) ? "toms" : "cym", at = Math.max(0, h.t + (r() - 0.5) * 0.004), next = h.k === "H" ? (byHat.find((t) => t > h.t + 0.01) ?? 99) - h.t : 99; for (const [mic, g] of p.mics) D.mix(mic === "oh" ? out.over : out[to], file(p, mic, h.v, rr), at, g * (0.55 + 0.45 * h.v), mic === "oh" ? 0 : p.pan, 1, Math.min(next, "CNR".includes(h.k) ? 3.2 : 1.4), 0.06); }
  return out;
};
export type Note = { t: number; d: number; n: number; v: number; m?: boolean };
const pick = (dir: string, stem: (nm: string, o: number) => string, n: number, lo: number, hi: number, off: number, rr: number, rrs: number): [D.Stereo | null, number] => { let k = Math.max(lo, Math.min(hi, n)); for (let tries = 0; tries < 24; tries++) { const nm = NAME[k % 12], o = Math.floor((k - off) / 12); for (let q = 0; q < rrs; q++) { const f = `${dir}/${stem(nm, o)}${1 + ((rr + q) % rrs)}.wav`; if (existsSync(f)) { const s = D.load(f); if (s) return [s, 2 ** ((n - k - (dir.startsWith(GT) ? 0.08 : 0)) / 12)]; } } k = k < hi ? k + 1 : lo; } return [null, 1]; };
const start = new WeakMap<D.Stereo, number>();
const onset = (s: D.Stereo) => { let v = start.get(s); if (v === undefined) { const m = D.peak(s[0].subarray(0, D.SR)), i = s[0].findIndex((x) => Math.abs(x) > m * 0.08); v = Math.max(0, i / D.SR - 0.002); start.set(s, v); } return v; };
export const strings = (notes: Note[], sec: number, body: "black" | "green", seed: number): D.Mono => {
  const o = D.buf(sec), r = D.rand(seed); let rr = Math.floor(r() * 4);
  for (const n of notes) { rr++; const [s, rate] = n.m ? pick(`${GT}/${body}/stac`, (a, b) => `staccato_${a}${b}_rr`, n.n, 40, 96, 0, rr, 4) : pick(`${GT}/${body}/ord`, (a, b) => `twang_${a}${b}_${n.v > 0.7 ? "f" : "mf"}_rr`, n.n, 40, 96, 0, rr, 4); if (!s) continue; const one: D.Stereo = D.buf(n.d + 0.05); D.mix(one, s, 0, (0.6 + 0.4 * n.v) / Math.max(0.2, D.peak(s[0])), 0, rate, n.d, n.m ? 0.03 : 0.025, onset(s)); let x = one[0]; if (n.m) { x = D.eq(x, D.lp(1500, 0.6), D.shelf(160, 3, false)); for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / (0.11 * D.SR)) * 1.25; } D.mix(o, [x, x], Math.max(0, n.t + (r() - 0.5) * 0.007), 1); }
  return o[0];
};
const irs = (() => { let v: D.Mono | null = null; return () => { if (!v) { const m = D.mono(fs(618897)!).slice(0, 9600); let e = 0; for (const x of m) e += x * x; v = m.map((x, i) => (x / Math.sqrt(e)) * Math.min(1, (9600 - i) / 2400)); } return v; }; })();
export const amp = (x: D.Mono, gain: number, tone: { low?: number; mid?: number; high?: number } = {}): D.Mono => {
  const a = D.eq(x, D.hp(110), D.bell(900, 6, 0.5), D.shelf(160, -6, false), D.lp(6500)), one = D.shape(a, (v) => { const q = v * gain * 0.4; return q > 0 ? Math.tanh(q) : Math.tanh(q * 0.82) * 1.05; }), two = D.shape(D.eq(one, D.hp(90), D.lp(8500)), (v) => Math.tanh(v * 1.8 + 0.12) - 0.12);
  return D.eq(D.conv(D.eq(two, D.shelf(150, 4 + (tone.low ?? 0), false), D.bell(650, 3 + (tone.mid ?? 0), 0.7), D.shelf(1500, 7 + (tone.high ?? 0), true)), irs()), D.hp(72), D.bell(3000, 3, 0.7), D.lp(9000));
};
export const bass = (notes: Note[], sec: number, seed: number): D.Mono => { const o = D.buf(sec), r = D.rand(seed); let rr = 0; for (const n of notes) { rr++; const [s, rate] = pick(`${BS}/sustain`, (a, b) => `${a}${b}_${n.v > 0.8 ? "ff" : "f"}_rr`, n.n, 30, 63, 0, rr, 4); if (s) D.mix(o, s, Math.max(0, n.t + (r() - 0.5) * 0.004), 0.6 + 0.4 * n.v, 0, rate * 0.997, n.d, 0.03, onset(s)); } return o[0]; };
export const cello = (notes: Note[], sec: number, seed: number): D.Stereo => { const o = D.buf(sec), r = D.rand(seed); for (const n of notes) for (const [k, pan] of [[0, -0.35], [1, 0.35]]) { let b: D.Stereo | null = null, best = 0; for (let k2 = 0; k2 < 7 && !b; k2++) for (const q of [n.n + k2, n.n - k2]) { const nm = NAME[((q % 12) + 12) % 12], f = `${VC}/sus/${nm[0].toUpperCase()}${nm.slice(1)}${Math.floor((q - 24) / 12)}_${n.v > 0.75 ? "f" : n.v > 0.45 ? "mf" : "mp"}_${k ? "g" : "d"}.wav`; if (existsSync(f) && (b = D.load(f))) { best = q; break; } } if (!b) continue; const cents = (r() - 0.5) * 0.12, one = D.buf(n.d + 0.3), rate = 2 ** ((n.n - best + cents) / 12); D.mix(one, b, 0, n.v, pan, rate, n.d + 0.25, 0.35, onset(b)); for (const c of [0, 1] as const) for (let i = 0; i < 2880; i++) one[c][i] *= i / 2880; D.mix(o, one, n.t, 1); } return o; };
export const spot = (id: number, from: number, len: number) => { const s = fs(id)!, o = D.buf(len); D.mix(o, s, 0, 1 / Math.max(0.05, Math.max(D.peak(s[0].subarray(from * D.SR, (from + len) * D.SR)), D.peak(s[1].subarray(from * D.SR, (from + len) * D.SR)))), 0, 1, len, Math.min(0.12, len / 3), from + 1e-6); return o; };
