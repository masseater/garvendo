import { eyeOf, FACES } from "../sculpt/visage.ts";
import type { Four } from "./gpu.ts";
import type { Mien } from "./skel.ts";
import type { C3 } from "./vec.ts";
export type Eye = { at: Four; iris: C3 };
export const EYES: Eye[] = FACES.map((f, i) => ({ at: eyeOf(i), iris: f.iris }));
type Look = readonly [open: number, jaw: number, brow: number, squint: number];
const TOP = 17.5, LOW = -21, SHUT = -2.4, WRATH: Look = [1.12, 14, -0.72, 0.4];
const LOOKS: Look[] = [[0.82, SHUT, -0.3, 0.1], [0.72, 1.5, -0.7, 0.7], [1.02, 17, -0.6, 0.5], [0.12, 8, -0.8, 0.9], [0.7, SHUT, 0.1, 0.35], [0, 3, 0, 0]];
export class Visage {
  v: number[] = [...LOOKS[0]]; to: [number, number] = [0, 0]; private at: [number, number] = [0, 0]; private t: number;
  constructor(ch: number) { this.t = ch * 53; }
  step(mood: number, wrath: boolean, aim: [number, number] = [0, 0]) {
    this.t++; const to = wrath ? WRATH : LOOKS[mood] ?? LOOKS[0], n = this.t % 190, wink = !wrath && mood !== 3 && mood !== 5 && (n < 5 || (n > 96 && n < 100)), k = mood === 5 ? 0.12 : 0.42; for (let i = 0; i < 4; i++) this.v[i] += ((i === 0 && wink ? 0 : to[i]) - this.v[i]) * k; if (mood === 3) this.v[1] += Math.sin(this.t * 1.7) * 0.8; for (const i of [0, 1] as const) this.at[i] += (aim[i] + 0.03 * Math.sin(this.t * 0.043 + i * 2) - this.at[i]) * 0.35;
  }
  mien(): Mien { const [o, jaw, brow, s] = this.v; return { lid: (1 - o) * 28 + s * 3, bag: Math.max(0, 1 - o) * 10 + s * 5, jaw, brow }; }
  gaze(): Four { const { lid, bag } = this.mien(), R = Math.PI / 180; return [this.at[0], this.at[1], Math.sin((TOP - lid) * R), Math.sin((LOW + bag) * R)]; }
}
