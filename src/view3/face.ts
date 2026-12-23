import { B, BUILD, rest } from "../sculpt/rest.ts";
import type { Spray } from "./gpu.ts";
import { carried, type Skel } from "./skel.ts";
import { v3, type C3, type V3 } from "./vec.ts";
type Eye = { x: number; at: readonly [number, number, number, number]; c: C3 };
type Mien = readonly [number, number, number, number];
const spot = (ch: number, x: number, y: number, z: number, w: number, h: number, c: C3): Eye => { const o = rest(BUILD[ch]).head; return { x: o[0] + x, at: [o[1] + y, z, w, h], c }; };
export const EYES: Eye[] = [spot(0, 10.4, 2.4, 4, 2.9, 1.9, [9, 4.2, 1.1]), spot(1, 13.4, 3.2, 7.4, 1.8, 1.8, [9, 1.5, 0.4]), spot(2, 11, 2.6, 4.8, 3.6, 3.6, [9, 0.8, 0.35]), spot(3, 9.8, 3, 5, 2.4, 3.4, [7, 6.2, 4.2])];
const CALM: Mien = [0.5, 0.12, 0.9, 0.8], WRATH: Mien = [0.86, 0.6, 5.5, 1.1], MIEN: Mien[] = [CALM, [0.34, 0.55, 1.6, 1], [1.1, 0.4, 3.4, 1.1], [0.2, -0.55, 0.8, 1], [0.26, 0.3, 1.9, 1], [0.04, 0, 0.1, 0.9]];
export class Visage {
  v: [number, number, number, number] = [...CALM]; past: [V3, V3][] = []; private t: number; ch: number;
  constructor(ch: number) { this.ch = ch; this.t = ch * 53; }
  step(mood: number, wrath: boolean, s: Skel, hold: boolean) {
    this.t++; const to = wrath ? WRATH : MIEN[mood] ?? CALM, wink = mood === 0 && !wrath && this.t % 190 < 5, k = mood === 5 ? 0.12 : 0.45; for (let i = 0; i < 4; i++) this.v[i] += ((i === 0 && wink ? 0.03 : to[i]) - this.v[i]) * k; if (mood === 3) this.v[2] *= this.t % 5 < 2 ? 0.6 : 1.1;
    if (!hold) { this.past.push(this.pair(s)); if (this.past.length > 7) this.past.shift(); }
  }
  pair(s: Skel): [V3, V3] { const e = EYES[this.ch]; return [carried(s, this.ch, B.HEAD, [e.x, e.at[0], e.at[1]]), carried(s, this.ch, B.HEAD, [e.x, e.at[0], -e.at[1]])]; }
  emit(o: Spray, s: Skel) {
    const e = EYES[this.ch], g = this.v[2] * Math.min(1, this.v[0] * 3), now = this.pair(s), tone = (k: number): C3 => [e.c[0] * k, e.c[1] * k, e.c[2] * k];
    if (g > 0.5) for (const p of now) { const q: V3 = [p[0], p[1], p[2] + 3]; o.puff(q, 3.5 + g * 1.9, 0, tone(0.035 * g), 0); if (g > 4.2) o.quad([q[0] - 46, q[1] - 0.7, q[2]], [q[0] + 46, q[1] - 0.7, q[2]], [q[0] + 46, q[1] + 0.7, q[2]], [q[0] - 46, q[1] + 0.7, q[2]], 2, tone(0.16 * (g - 4)), 0); }
    const n = this.past.length; if (n < 3 || g < 1.1) return; const fast = v3.len(v3.sub(this.past[n - 1][0], this.past[0][0])); if (fast < 34) return; const h = e.at[3] * 0.62;
    for (const k of [0, 1] as const) for (let i = 0; i + 1 < n; i++) { const a = this.past[i][k], b = this.past[i + 1][k], u = 1 - i / (n - 1), w = 1 - (i + 1) / (n - 1); o.band([a[0], a[1] - h, a[2] + 2], [a[0], a[1] + h, a[2] + 2], [b[0], b[1] + h, b[2] + 2], [b[0], b[1] - h, b[2] + 2], u, w, 8, tone(0.22 * Math.min(2, g)), 0); }
  }
}
