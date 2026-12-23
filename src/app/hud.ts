import { CAST } from "../sim/cast.ts";
import { PHASE, S, type World } from "../sim/types.ts";
import { moveOf } from "../sim/world.ts";
import { RULE } from "../tuning.ts";
import { MAT, type Mesh, type V } from "../view/geo.ts";
import { INK, LAMP_C, MADDER, OCHRE, PAPER, RUST, SEA, SLATE, type Rgb } from "../view/palette.ts";
import { letters, measure } from "../view/type.ts";
export type View = { x: number; y: number; k: number; w: number };
const r = (s: number) => { const x = Math.sin(s * 57.3) * 9341.7; return x - Math.floor(x); };
const cut = (m: Mesh, x: number, y: number, w: number, h: number, c: Rgb, skew: number, seed: number, rough = 1.3, k = 1) => { const n = Math.max(2, Math.ceil(w / (46 * k))), top: V[] = [], bot: V[] = []; for (let i = 0; i <= n; i++) { const q = (i / n) * w, j = i === 0 || i === n ? 0 : 1; top.push([x + q + skew, y + h + (r(seed + i) - 0.5) * rough * 2 * j * k]); bot.push([x + q, y + (r(seed + i + 40) - 0.5) * rough * 2 * j * k]); } for (let i = 0; i < n; i++) m.quad(bot[i], bot[i + 1], top[i + 1], top[i], c, MAT.FLAT); };
export class Hud {
  lag: [number, number] = [1, 1]; combo: [{ n: number; t: number; d: number }, { n: number; t: number; d: number }] = [{ n: 0, t: 0, d: 0 }, { n: 0, t: 0, d: 0 }]; strip: { c: [number, number] }[] = []; showStrip = false; single = false; quiet = false; toll = 0;
  reset() { this.toll = 0; this.lag = [1, 1]; this.combo = [{ n: 0, t: 0, d: 0 }, { n: 0, t: 0, d: 0 }]; this.strip = []; }
  private code(w: World, i: number): number { const f = w.p[i], m = moveOf(f); if (m && (f.st === S.ATK || f.st === S.AIR)) return f.t < m.s ? 1 : f.t < m.s + m.a ? 2 : 3; if (f.st === S.HIT || f.st === S.AIRHIT || f.st === S.DOWN || f.st === S.THROWN) return 4; if (f.st === S.BLOCK) return 5; if (f.st === S.FREE) return 0; return 6; }
  advance(w: World) {
    this.toll = w.phase !== PHASE.KO ? 0 : this.toll || w.p.every((f) => f.hp > 0) || w.p.some((f) => f.hp <= 0 && f.st === S.DOWN) || w.phaseT > 104 ? this.toll + 1 : 0;
    for (const i of [0, 1] as const) { const q = w.p[i].hp / CAST[w.p[i].ch].hp; if (this.lag[i] < q) this.lag[i] = q; else if (w.p[i].st !== S.HIT && w.p[i].st !== S.AIRHIT) this.lag[i] += (q - this.lag[i]) * 0.09; const c = this.combo[i]; const v = w.p[1 - i].st, held = v === S.HIT || v === S.AIRHIT; if (!held && v !== S.DOWN && v !== S.KO) c.t = Math.min(c.t, 18); if (held && w.p[i].combo > 1 && w.p[i].comboT > 0) { if (c.n !== w.p[i].combo) c.t = 70; c.n = w.p[i].combo; c.d = w.p[i].comboDmg; } if (c.t > 0) c.t--; else c.n = 0; }
    if (this.showStrip && w.stop === 0 && w.freeze === 0) { const c: [number, number] = [this.code(w, 0), this.code(w, 1)]; if (c[0] || c[1] || (this.strip.length && this.strip.at(-1)!.c.some((q) => q))) { if (this.strip.length >= 100 || (this.strip.length > 6 && this.strip.slice(-1)[0].c.every((q) => q === 0) && this.gap > 20)) this.strip = []; this.strip.push({ c }); this.gap = 0; } else this.gap++; }
  }
  private gap = 0;
  draw(m: Mesh, w: World, v: View) {
    if (this.quiet) return; const show = w.round === 1 && w.phase === PHASE.INTRO && !this.single ? RULE.entrance : 0; if (w.phaseT < show) { this.herald(m, w, v); return; } const k = v.k, X = (x: number) => v.x + x * k, Y = (y: number) => v.y - y * k, W = v.w, L = W / 2 - 104; m.depth = 1;
    const T = (s: string, x: number, y: number, z: number, c: Rgb, edge = 0, skew = 0) => letters(m, s, X(x), Y(y), z * k, c, MAT.FLAT, edge * k, skew);
    for (const i of [0, 1] as const) {
      const f = w.p[i], q = f.hp / CAST[f.ch].hp, sgn = i ? -1 : 1, x0 = i ? W - 34 : 34, bar = (a: number, b: number, c: Rgb, pad: number, seed: number) => { const p = x0 + sgn * a * L, e = x0 + sgn * b * L, lo = Math.min(p, e) - pad, hi = Math.max(p, e) + pad; cut(m, X(lo), Y(37 + pad), (hi - lo) * k, (21 + pad * 2) * k, c, sgn * -6 * k, seed, 1.6, k); };
      bar(0, 1, INK, 5, 3 + i); bar(0, 1, [0.4, 0.37, 0.34], 1.6, 9 + i); bar(0, 1, [0.075, 0.06, 0.06], 0, 13 + i); if (this.lag[i] > q) bar(1 - this.lag[i], 1, RUST, 0, 17 + i); if (q > 0) { bar(1 - q, 1, q < 0.3 ? LAMP_C : PAPER, 0, 21 + i); const lo = x0 + sgn * (1 - q) * L, hi = x0 + sgn * L; for (let a = 0; a < 3; a++) cut(m, X(Math.min(lo, hi) + 3), Y(22 + a * 6), Math.max(0, Math.abs(hi - lo) - 6) * k, 1.1 * k, [0.45, 0.4, 0.36], 0, 31 + a + i * 5, 0.8, k); }
      const nm = CAST[f.ch].name, nw = measure(nm, 28), nx = i ? W - 34 - nw : 34; T(nm, nx, 72, 28, INK, 4.2); T(nm, nx, 72, 28, PAPER);
      if (!this.single) for (let n = 0; n < 2; n++) { const lx = x0 + sgn * (L - 16 - n * 42), on = w.wins[i] > n, box = (g: number, c: Rgb) => m.poly([[X(lx - 11 - g), Y(46 - g)], [X(lx + 11 + g), Y(46 - g)], [X(lx + 16 + g), Y(62)], [X(lx + 10 + g), Y(79 + g)], [X(lx - 10 - g), Y(79 + g)], [X(lx - 16 - g), Y(62)]], c, MAT.FLAT); box(4, INK); box(on ? 1.5 : 0, on ? RUST : [0.12, 0.1, 0.1]); if (on) m.poly([[X(lx - 5), Y(73)], [X(lx + 5), Y(73)], [X(lx + 7), Y(62)], [X(lx), Y(49)], [X(lx - 7), Y(62)]], PAPER, MAT.FLAT); }
      const c = this.combo[i]; if (c.n > 1) { const t = Math.min(1, (70 - c.t) / 5), z = 92 + (1 - t) * 40, s = String(c.n), dy = 262, cx = i ? W - 60 - measure(s, z) - measure("ダン", 38) : 60; const a = T(s, cx, dy, z, INK, 7, 0.12) / k; T(s, cx, dy, z, OCHRE, 0, 0.12); T("ダン", cx + a, dy - 4, 38, INK, 5, 0.12); T("ダン", cx + a, dy - 4, 38, PAPER, 0, 0.12); }
    }
    const tm = this.single ? "" : String(Math.max(0, Math.ceil(w.timer / 60))).padStart(2, "0"), low = w.timer < 600; if (tm) { const p = (g: number, c: Rgb) => m.poly([[X(W / 2 - 44 - g), Y(9 - g)], [X(W / 2 + 43 + g), Y(7 - g)], [X(W / 2 + 47 + g), Y(36)], [X(W / 2 + 39 + g), Y(62 + g)], [X(W / 2 - 40 - g), Y(60 + g)], [X(W / 2 - 48 - g), Y(35)]], c, MAT.FLAT); p(4.5, [0.4, 0.37, 0.34]); p(1.5, INK); T(tm, W / 2 - measure(tm, 46) / 2 + 1, 54, 46, low ? RUST : PAPER); }
    if (w.phase === PHASE.INTRO && !this.single) { const t = w.phaseT - show; if (t < 62) this.shout(m, v, ["一本目", "二本目", "三本目", "三本目"][Math.min(3, w.round - 1)], 130, t, PAPER); else this.shout(m, v, "ヤレ", 170, t - 62, RUST); }
    if (w.phase === PHASE.FIGHT && w.phaseT < 14 && !this.single) this.shout(m, v, "ヤレ", 170, 38 + w.phaseT * 0.5, RUST);
    if (w.phase === PHASE.KO) { const t = this.toll; if (t && t < 74) this.shout(m, v, w.timer <= 0 && w.p[0].hp > 0 && w.p[1].hp > 0 ? "ジカンギレ" : w.p[0].hp <= 0 && w.p[1].hp <= 0 ? "アイウチ" : "シトメタ", 122, t, RUST, true); }
    if (w.freeze > 0) this.decree(m, w, v);
    if (this.showStrip && !document.querySelector("#stop")) this.meter(m, v);
  }
  private slam(m: Mesh, v: View, s: string, x: number, y: number, z: number, t: number, c: Rgb) { if (t < 0) return; const k = v.k, q = z * (1 + 0.9 * Math.max(0, 1 - t / 5) ** 2), w = measure(s, q), px = v.x + (x - (w - measure(s, z)) / 2) * k, py = v.y - (y + (q - z) / 2) * k, e = z / 100; letters(m, s, px + 7 * e * k, py - 7 * e * k, q * k, INK, MAT.FLAT, 9 * e * k, 0.06); letters(m, s, px + 5 * e * k, py - 5 * e * k, q * k, RUST, MAT.FLAT, 0, 0.06); letters(m, s, px, py, q * k, c, MAT.FLAT, 0, 0.06); }
  private herald(m: Mesh, w: World, v: View) {
    const half = RULE.entrance / 2, i = w.phaseT < half ? 0 : 1, t = w.phaseT - i * half, k = v.k, c = CAST[w.p[i].ch], slide = 700 * Math.max(0, 1 - t / 7) ** 2 - t * 0.35, z = 236, nw = measure(c.name, z), x = i ? 96 + -slide : v.w - 96 - nw + slide; for (const y of [-24, 812]) cut(m, v.x - 10, v.y - (y + 112) * k, (v.w + 20) * k, 112 * k, INK, 0, 7 + y, 5, k);
    this.slam(m, v, c.title, i ? x + 6 : x + nw - measure(c.title, 84) - 6, 500, 84, t - 5, PAPER); this.slam(m, v, c.name, x, 748, z, t, PAPER);
  }
  private decree(m: Mesh, w: World, v: View) {
    const i = w.p.findIndex((f) => f.st === S.ATK && moveOf(f)?.slot === "SP" && f.t <= 2); if (i < 0) return; const f = w.p[i], mv = moveOf(f)!, t = (mv.freeze ?? 0) - w.freeze, s = [...mv.name], z = Math.min(250, 760 / s.length), right = f.face > 0, x = right ? v.w - z * 1.02 - 70 : 70, y0 = 450 + (s.length * z) / 2;
    s.forEach((q, n) => this.slam(m, v, q, x + (z - measure(q, z)) / 2, y0 - (s.length - 1 - n) * z * 0.99 - z * 0.03, z * 0.94, t - 3 - n * 4, PAPER));
  }
  private shout(m: Mesh, v: View, s: string, size: number, t: number, c: Rgb, slab = false) { const k = v.k, z = size * (1 + 0.5 * Math.max(0, 1 - t / 6)), w = measure(s, z), x = v.x + (v.w / 2 - w / 2) * k, y = v.y - ((slab ? 808 : 236) + z / 2) * k; if (slab) cut(m, v.x - 8 * k, v.y - 908 * k, (v.w + 16) * k, 166 * k, INK, 0, 71, 6, k); letters(m, s, x, y, z * k, INK, MAT.FLAT, 11 * k, 0.1); letters(m, s, x, y, z * k, c, MAT.FLAT, 0, 0.1); }
  private meter(m: Mesh, v: View) { const C: Rgb[] = [[0.42, 0.37, 0.3], OCHRE, RUST, SLATE, MADDER, SEA, [0.6, 0.55, 0.45]], k = v.k, n = 100, x0 = 490, z = (v.w - x0 * 2) / n; m.rect(v.x + (x0 - 6) * k, v.y - 216 * k, (v.w - x0 * 2 + 10) * k, 46 * k, INK, MAT.FLAT); for (let i = 0; i < n; i++) for (const p of [0, 1]) { const s = this.strip[i]; m.rect(v.x + (x0 + i * z) * k, v.y - (190 + p * 21) * k, (z - 1.4) * k, 17 * k, s ? C[s.c[p]] : [0.18, 0.15, 0.12], MAT.FLAT); } }
}
export const SHOWN = [PAPER];
