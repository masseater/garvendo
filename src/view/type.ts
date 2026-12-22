import { type Mesh } from "./geo.ts";
import type { Rgb } from "./palette.ts";
type P = [number, number];
type Raw = { w: number; d: string; adv?: number };
const K = (d: string, w = 17.5): Raw => ({ w, d });
const N = (d: string, adv = 66, w = 18): Raw => ({ w, d, adv });
const BASE: Record<string, Raw> = {
  ア: K("12,18 86,18 74,40 58,52|~50,36 48,64 28,92"), イ: K("~78,10 50,40 12,60|54,38 54,94"), ウ: K("50,4 50,22|16,46 16,24 84,24|~84,24 78,62 42,94"), エ: K("18,20 82,20|50,20 50,82|8,82 92,82"),
  オ: K("10,32 90,32|62,6 62,90 46,86|60,36 12,78"), カ: K("12,34 82,34 76,86 58,86|~44,6 40,52 14,92"), キ: K("16,34 80,24|10,62 90,50|42,6 58,94"), ク: K("~42,6 32,30 10,50|38,22 82,22|~82,22 70,62 30,94"),
  ケ: K("~30,6 24,32 6,52|26,30 92,30|~64,30 60,66 34,94"), コ: K("16,20 82,20 82,86|12,82 82,82"), サ: K("8,34 92,34|30,10 30,60|~70,8 68,62 40,94"), シ: K("18,12 42,24|10,38 34,50|~12,88 58,76 90,30"),
  ス: K("16,18 78,18|~78,18 60,58 10,92|54,56 90,92"), セ: K("8,46 88,30 72,58|34,8 34,84 88,84"), ソ: K("14,14 30,44|~84,10 74,60 32,94"), タ: K("~42,4 32,28 10,48|38,20 84,20|~84,20 72,62 26,95|34,42 68,64"),
  チ: K("76,10 20,22|8,46 92,46|~52,18 50,66 24,94"), ツ: K("12,18 24,46|44,12 54,40|~88,12 78,62 34,94"), テ: K("22,16 80,16|8,42 92,42|~52,42 48,74 26,94"), ト: K("34,4 34,96|36,34 84,60"),
  ナ: K("8,34 92,34|~54,6 52,60 20,94"), ニ: K("18,24 82,24|8,80 92,80"), ヌ: K("16,18 80,18|~80,18 62,62 10,94|30,40 86,82"), ネ: K("46,2 58,15|16,28 80,28 8,70|50,52 50,98|62,52 92,72"),
  ノ: K("~82,8 66,60 12,94"), ハ: K("~36,18 28,58 6,86|~62,16 74,56 94,86"), ヒ: K("20,8 20,84 88,84|82,28 22,50"), フ: K("12,20 86,20|~86,20 72,62 24,94"), ヘ: K("6,62 36,28 94,80"), ホ: K("8,30 92,30|50,4 50,94|28,48 12,78|72,48 90,78"),
  マ: K("10,20 90,20 52,62|32,46 66,86"), ミ: K("26,10 80,26|24,40 76,55|14,70 84,92"), ム: K("46,8 14,82 84,74|66,48 92,94"), メ: K("~80,8 60,60 10,94|26,32 86,80"), モ: K("18,18 82,18|8,48 92,48|46,18 46,86 88,86"),
  ヤ: K("8,42 90,26 72,56|32,8 54,96"), ユ: K("20,26 70,26 66,80|6,80 94,80"), ヨ: K("18,18 82,18 82,92|22,51 82,51|16,84 82,84"), ラ: K("20,14 80,14|12,38 86,38|~86,38 74,70 30,95"), リ: K("24,10 24,60|~76,8 74,62 38,95"),
  ル: K("~30,12 28,60 4,90|58,8 58,86 94,56"), レ: K("24,8 24,86 90,42"), ロ: K("16,20 84,20 84,90|18,20 18,90|18,82 84,82"), ヲ: K("14,18 86,18|14,48 80,48|~86,18 74,64 34,95"), ワ: K("16,50 16,20 86,20|~86,20 78,64 38,95"), ン: K("16,14 42,32|~12,88 60,74 92,26"), ー: K("8,52 92,48", 17),
  一: K("6,52 94,48", 17), 二: K("18,26 82,24|6,82 94,80", 16), 三: K("14,18 86,16|22,50 78,48|6,86 94,84"), 本: K("8,30 92,30|50,4 50,96|48,32 8,74|52,32 92,74|30,74 70,74", 12), 目: K("22,8 22,96|22,14 78,14 78,96|22,40 78,40|22,64 78,64|22,90 78,90", 12), 人: K("~50,6 44,50 6,94|52,38 94,94"),
  影: K("14,8 14,36|14,10 54,10 54,36|14,22 54,22|14,34 54,34|4,46 64,46|14,57 54,57 54,72|14,57 14,72|14,71 54,71|34,71 34,96|18,80 6,94|50,80 62,94|~92,6 82,20 66,28|~94,34 82,50 66,60|~96,62 84,82 62,95", 8),
  灯: K("12,30 8,52|42,24 34,44|~28,6 26,54 4,94|28,56 42,82|46,18 96,18|72,18 72,92 56,86", 12), 体: K("~30,4 22,28 4,50|22,30 22,96|36,28 96,28|66,6 66,96|~64,30 54,56 34,76|68,30 96,74|50,76 84,76", 11),
  0: N("~34,10 10,28 10,72 34,90 56,72 56,28 34,10"), 1: N("14,28 34,12 34,94", 54), 2: N("~10,30 20,12 46,14 54,32 12,88|10,88 58,88"), 3: N("10,14 54,14 32,44|~32,44 56,52 52,82 30,92 8,82"), 4: N("42,94 42,10 6,68 60,68"), 5: N("54,14 16,14 12,48|~12,48 38,42 56,62 48,86 10,88"), 6: N("~50,10 18,34 10,68 28,90 52,82 54,58 34,50 12,62"), 7: N("8,14 56,14 26,94"), 8: N("~32,48 12,32 32,10 54,30 32,48 10,72 32,91 56,72 32,48"), 9: N("~54,40 32,54 12,42 14,18 36,10 54,28 52,64 20,92"),
  A: N("4,96 34,6 62,96|16,66 52,66", 68), B: N("12,4 12,96|12,11 42,12 50,30 38,48 12,48|38,48 56,64 50,90 12,90", 64), C: N("~56,24 36,8 12,28 12,72 36,92 58,76", 66), D: N("12,4 12,96|12,11 38,12 56,34 56,66 38,90 12,90", 68), E: N("12,4 12,96|12,12 54,12|12,50 46,50|12,88 56,88", 62), F: N("12,4 12,96|12,12 54,12|12,50 46,50", 58), G: N("~56,24 36,8 12,28 12,72 36,92 56,78|38,56 58,56 58,94", 70), H: N("12,4 12,96|56,4 56,96|12,50 56,50", 70), I: N("16,4 16,96", 34), K: N("12,4 12,96|56,6 14,54|26,44 60,96", 66), L: N("12,4 12,88 54,88", 58), M: N("10,96 14,6 40,62 66,6 70,96", 82), N: N("12,96 12,6 56,94 56,4", 70), O: N("~36,8 10,30 10,70 36,92 62,70 62,30 36,8", 74), P: N("12,96 12,4|12,11 44,12 54,30 42,52 12,52", 62), Q: N("~36,8 10,30 10,70 36,92 62,70 62,30 36,8|40,68 66,98", 76), R: N("12,96 12,4|12,11 44,12 54,30 42,50 12,50|32,52 58,96", 66), S: N("~54,22 34,8 12,24 22,46 46,54 56,74 34,92 8,78", 64), T: N("4,12 62,12|33,12 33,96", 66), U: N("12,4 12,68|~12,66 34,92 56,66|56,4 56,68", 70), V: N("4,4 34,94 62,4", 66), W: N("4,4 22,94 42,30 62,94 80,4", 86), X: N("6,4 60,96|58,4 6,96", 66), Y: N("4,4 33,50|62,4 33,50 33,96", 66), Z: N("8,12 56,12 8,88 58,88", 64), "/": N("44,2 10,98", 52, 12), "-": N("8,52 44,52", 52), "+": N("8,52 60,52|34,26 34,78", 68), "・": N("26,46 40,56", 60, 20), "。": N("~14,78 24,70 34,80 24,90 14,78", 56, 8), "!": N("20,4 20,64|20,82 20,96", 42), "×": N("12,26 60,76|58,26 12,76", 70), " ": N("", 40),
};
const VOICED: Record<string, string> = { ガ: "カ", ギ: "キ", グ: "ク", ゲ: "ケ", ゴ: "コ", ザ: "サ", ジ: "シ", ズ: "ス", ゼ: "セ", ゾ: "ソ", ダ: "タ", ヂ: "チ", ヅ: "ツ", デ: "テ", ド: "ト", バ: "ハ", ビ: "ヒ", ブ: "フ", ベ: "ヘ", ボ: "ホ", ヴ: "ウ" };
const SMALL: Record<string, string> = { ァ: "ア", ィ: "イ", ゥ: "ウ", ェ: "エ", ォ: "オ", ッ: "ツ", ャ: "ヤ", ュ: "ユ", ョ: "ヨ" };
const PSOUND: Record<string, string> = { パ: "ハ", ピ: "ヒ", プ: "フ", ペ: "ヘ", ポ: "ホ" };
type Stroke = { l: P[]; r: P[] };
export type Glyph = { adv: number; strokes: Stroke[] };
const noise = (n: number) => { const x = Math.sin(n * 91.7 + 3.1) * 4751.3; return x - Math.floor(x) - 0.5; };
const curve = (p: P[]): P[] => { const o: P[] = [], n = p.length, f = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)]; o.push([f(a[0], b[0], c[0], d[0], k / 4), f(a[1], b[1], c[1], d[1], k / 4)]); } o.push(p[n - 1]); return o; };
const outline = (pts: P[], w: number, seed: number): Stroke => {
  const n = pts.length, l: P[] = [], r: P[] = [], dir = pts.slice(1).map((b, i): P => { const a = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; });
  for (let i = 0; i < n; i++) {
    const a = dir[Math.max(0, i - 1)], b = dir[Math.min(n - 2, i)], flat = Math.abs(b[0]) > 0.8 ? 0.84 : 1, h = (w / 2) * flat * (1 + noise(seed + i * 3) * 0.12); let nx = -(a[1] + b[1]), ny = a[0] + b[0]; const q = Math.hypot(nx, ny) || 1; nx /= q; ny /= q;
    const m = Math.min(1.7, 1 / Math.max(0.3, nx * -b[1] + ny * b[0])), cut = i === 0 ? -0.34 : i === n - 1 ? 0.34 : 0, t = i === 0 ? b : a, ext = i === 0 ? -w * 0.16 : i === n - 1 ? w * 0.16 : 0, [x, y] = pts[i];
    l.push([x + nx * h * m + t[0] * (ext + cut * h), y + ny * h * m + t[1] * (ext + cut * h)]); r.push([x - nx * h * m + t[0] * (ext - cut * h), y - ny * h * m + t[1] * (ext - cut * h)]);
  }
  return { l, r };
};
const fold = (p: P[]): P[][] => { const o: P[][] = [[p[0]]]; for (let i = 1; i < p.length; i++) { o[o.length - 1].push(p[i]); if (i < p.length - 1) { const ax = p[i][0] - p[i - 1][0], ay = p[i][1] - p[i - 1][1], bx = p[i + 1][0] - p[i][0], by = p[i + 1][1] - p[i][1]; if ((ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1) < -0.1) o.push([p[i]]); } } return o; };
const cache = new Map<string, Glyph>();
const raw = (ch: string): { adv: number; paths: { p: P[]; w: number }[] } => {
  const read = (g: Raw) => g.d === "" ? [] : g.d.split("|").map((s) => { const soft = s.startsWith("~"), p = (soft ? s.slice(1) : s).split(" ").map((q) => q.split(",").map(Number) as P); return soft ? [{ p: curve(p), w: g.w }] : fold(p).map((q) => ({ p: q, w: g.w })); }).flat();
  if (VOICED[ch] || PSOUND[ch]) { const b = BASE[VOICED[ch] ?? PSOUND[ch]], paths = read(b).map((s) => ({ w: s.w, p: s.p.map(([x, y]): P => [x * 0.9 - 1, y * 0.94 + 6]) })); const o = ch === "ド" ? -18 : 0; if (VOICED[ch]) paths.push({ w: 10, p: [[78 + o, 0], [86 + o, 15]] }, { w: 10, p: [[93 + o, -6], [101 + o, 9]] }); else paths.push({ w: 6, p: curve([[90, -4], [98, 4], [90, 13], [81, 4], [90, -4]]) }); return { adv: ch === "ド" ? 96 : 104, paths }; }
  if (SMALL[ch]) return { adv: 78, paths: read(BASE[SMALL[ch]]).map((s) => ({ w: s.w * 0.86, p: s.p.map(([x, y]): P => [x * 0.68 + 4, y * 0.68 + 30]) })) };
  const g = BASE[ch] ?? BASE["・"]; return { adv: g.adv ?? 104, paths: read(g) };
};
export const glyph = (ch: string): Glyph => { let g = cache.get(ch); if (!g) { const r = raw(ch); g = { adv: r.adv, strokes: r.paths.map((s, i) => outline(s.p, s.w, (ch.codePointAt(0) ?? 0) + i * 17)) }; cache.set(ch, g); } return g; };
export const CHARS = [...Object.keys(BASE), ...Object.keys(VOICED), ...Object.keys(SMALL), ...Object.keys(PSOUND)];
export const measure = (s: string, size: number) => [...s].reduce((a, c) => a + glyph(c).adv, 0) * size / 100;
export const letters = (m: Mesh, s: string, x: number, y: number, size: number, c: Rgb, mat = 0, grow = 0, skew = 0) => {
  let cx = x; const k = size / 100;
  for (const ch of s) {
    const g = glyph(ch); for (const st of g.strokes) { const f = ([px, py]: P, o: P): P => { const dx = px - o[0], dy = py - o[1], d = Math.hypot(dx, dy) || 1, q = grow / k; const ax = px + (dx / d) * q, ay = py + (dy / d) * q; return [cx + ax * k + (100 - ay) * k * skew, y + (100 - ay) * k]; }; const L = st.l.map((p, i) => f(p, st.r[i])), R = st.r.map((p, i) => f(p, st.l[i])); if (grow) { const n = L.length - 1; for (const [i, j] of [[0, 1], [n, n - 1]]) { const dx = (L[i][0] + R[i][0] - L[j][0] - R[j][0]) / 2, dy = (L[i][1] + R[i][1] - L[j][1] - R[j][1]) / 2, d = Math.hypot(dx, dy) || 1; for (const p of [L[i], R[i]]) { p[0] += (dx / d) * grow; p[1] += (dy / d) * grow; } } } for (let i = 0; i < L.length - 1; i++) m.quad(L[i], L[i + 1], R[i + 1], R[i], c, mat); }
    cx += g.adv * k;
  }
  return cx - x;
};
export const buildFont = (): ArrayBuffer => {
  const list = CHARS.filter((c) => c !== " ").sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!), S = 10, bytes: number[][] = [], glyf: number[] = [], loca: number[] = [], adv: number[] = [];
  const u16 = (a: number[], ...v: number[]) => { for (const n of v) a.push((n >> 8) & 255, n & 255); }, u32 = (a: number[], ...v: number[]) => { for (const n of v) a.push((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255); };
  let maxP = 0, maxC = 0;
  const all: (Glyph | null)[] = [null, { adv: 40, strokes: [] }, ...list.map(glyph)];
  for (const g of all) {
    loca.push(glyf.length); adv.push(Math.round((g?.adv ?? 60) * S)); if (!g || !g.strokes.length) continue;
    const cs = g.strokes.map((s) => { let p = [...s.l, ...[...s.r].reverse()].map(([x, y]): P => [Math.round(x * S), Math.round((88 - y) * S)]); let a = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; a += q[0] * n[1] - n[0] * q[1]; }); if (a > 0) p = p.reverse(); return p; }), pts = cs.flat(), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), b: number[] = [];
    maxP = Math.max(maxP, pts.length); maxC = Math.max(maxC, cs.length); u16(b, cs.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)); let e = -1; for (const c of cs) { e += c.length; u16(b, e); } u16(b, 0); pts.forEach((_, i) => b.push(i ? 1 : 0x41)); let v = 0; for (const x of xs) { u16(b, x - v); v = x; } v = 0; for (const y of ys) { u16(b, y - v); v = y; } while (b.length % 4) b.push(0); for (const q of b) glyf.push(q);
  }
  loca.push(glyf.length); const n = all.length, cmap: number[] = [], codes = [32, ...list.map((c) => c.codePointAt(0)!)], segs = codes.length + 1, pw = 2 ** Math.floor(Math.log2(segs)) * 2; u16(cmap, 0, 1, 3, 1); u32(cmap, 12); u16(cmap, 4, 16 + segs * 8, 0, segs * 2, pw, Math.log2(pw / 2), segs * 2 - pw); for (const c of codes) u16(cmap, c); u16(cmap, 0xffff, 0); for (const c of codes) u16(cmap, c); u16(cmap, 0xffff); codes.forEach((c, i) => u16(cmap, i + 1 - c)); u16(cmap, 1); for (let i = 0; i < segs; i++) u16(cmap, 0);
  const head: number[] = []; u32(head, 0x10000, 0x10000, 0, 0x5f0f3cf5); u16(head, 0x0b, 1000); u32(head, 0, 0, 0, 0); u16(head, -100, -200, 1100, 1000, 0, 8, 2, 1, 0);
  const hhea: number[] = []; u32(hhea, 0x10000); u16(hhea, 900, -160, 0, 1100, 0, 0, 1100, 1, 0, 0, 0, 0, 0, 0, 0, n);
  const maxp: number[] = []; u32(maxp, 0x10000); u16(maxp, n, maxP, maxC, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0); const hmtx: number[] = []; adv.forEach((a) => u16(hmtx, a, 0)); const lb: number[] = []; u32(lb, ...loca);
  const os2: number[] = []; u16(os2, 4, 900, 900, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0); os2.push(...Array(10).fill(0)); u32(os2, 0, 0, 0, 0); os2.push(71, 65, 82, 86); u16(os2, 0x40, 32, 0xffff, 900, -160, 0, 900, 160); u32(os2, 1, 0); u16(os2, 500, 700, 0, 32, 1);
  const str = "Garvendo", names: number[] = [], text: number[] = [], ids = [1, 2, 4, 6]; for (const c of str) u16(text, c.charCodeAt(0)); u16(names, 0, ids.length, 6 + ids.length * 12); for (const i of ids) u16(names, 3, 1, 0x409, i, text.length, 0); names.push(...text); const post: number[] = []; u32(post, 0x30000, 0, 0, 0, 0, 0, 0, 0);
  const tables: [string, number[]][] = [["OS/2", os2], ["cmap", cmap], ["glyf", glyf], ["head", head], ["hhea", hhea], ["hmtx", hmtx], ["loca", lb], ["maxp", maxp], ["name", names], ["post", post]], dir: number[] = []; u32(dir, 0x10000); u16(dir, 10, 128, 3, 32); let off = 12 + 160; for (const [t, d] of tables) { const len = d.length; while (d.length % 4) d.push(0); let sum = 0; for (let i = 0; i < d.length; i += 4) sum = (sum + ((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3])) >>> 0; dir.push(...[...t].map((c) => c.charCodeAt(0))); u32(dir, sum, off, len); off += d.length; bytes.push(d); }
  const out = new Uint8Array(off); out.set(dir); let o = dir.length; for (const b of bytes) { out.set(b, o); o += b.length; } return out.buffer;
};
