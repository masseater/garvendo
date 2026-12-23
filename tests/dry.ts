import { BUILD, B, rest } from "../src/sculpt/rest.ts";
import { CAST } from "../src/sim/cast.ts";
import { createCpu, STYLES } from "../src/sim/cpu.ts";
import { PHASE, type World } from "../src/sim/types.ts";
import { createWorld, step } from "../src/sim/world.ts";
import { STAGE, U } from "../src/tuning.ts";
import type { Feel } from "../src/view3/floor.ts";
import type { Gpu } from "../src/view3/gpu.ts";
import type { Shelf } from "../src/view3/herd.ts";
import type { Cast3 } from "../src/view3/load.ts";
import { Scene } from "../src/view3/scene3.ts";
import type { Set3 } from "../src/view3/stage3.ts";
export type P3 = [number, number, number];
export type Play = { w: World; s: Scene; go: (x?: number, y?: number) => void };
export class Dry extends Scene {
  override setStage(i: number) { this.set = { herds: [] } as unknown as Set3; this.stageId = i; }
}
export const NAMES = CAST.map((c, i) => [c.name, i] as const), BULK = [1, 1.42, 0.86, 0.86], TRUNK = [["pelvis", "mid", 13], ["mid", "chest", 14], ["chest", "neck", 10.4], ["neck", "head", 9.7]] as const, ARMS = [["shN", "elN"], ["elN", "haN"], ["shF", "elF"], ["elF", "haF"]] as const;
const AXES: P3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const feelOf = (ch: number): Feel => {
  const r = rest(BUILD[ch]), ball = (bone: number, [x, y, z]: readonly number[], size: number) => AXES.map(([a, b, c]) => [bone, x + a * size * BULK[ch], y + b * size * BULK[ch], z + c * size * BULK[ch]] as const), far = ([x, y, z]: readonly number[]) => [x, y, -z];
  return [ball(B.PEL, r.pelvis, 13), [...ball(B.RIB, r.mid, 13), ...ball(B.RIB, r.chest, 13)], ball(B.HEAD, r.head, 12), ball(B.UN, r.el, 5), ball(B.UF, far(r.el), 5), ball(B.GN, r.ha, 5), ball(B.GF, far(r.ha), 5), ball(B.TN, r.kn, 7), ball(B.TF, far(r.kn), 7), ball(B.ON, r.ball, 3), ball(B.OF, far(r.ball), 3)];
};
export const gpu = { linkMesh() {}, drop() {}, scatter() {} } as unknown as Gpu, bodies = CAST.map(() => ({ skin: {}, nodes: [] }) as unknown as Cast3), solid = CAST.map((_, i) => ({ skin: {}, nodes: [], feel: feelOf(i) }) as unknown as Cast3);
const play = (w: World, cast: Cast3[]): Play => { const s = new Dry(gpu, cast, {} as Shelf); s.reset(w, [0, 0]); return { w, s, go: (x = 0, y = 0) => { step(w, x, y); s.events(w, w.ev); s.advance(w); } }; };
export const open = (a: number, b: number, gap: number, cast = bodies): Play => {
  const w = createWorld(a, b); w.phase = PHASE.FIGHT; w.p[0].x = STAGE.center - (gap * U) / 2; w.p[1].x = STAGE.center + (gap * U) / 2; w.rope = 620 * U; const p = play(w, cast); for (let i = 0; i < 40; i++) p.go(); return p;
};
export const duel = (a: number, b: number, seed: number, cast = bodies): Play & { next: () => void } => { const p = play(createWorld(a, b), cast), cpu = [createCpu(0, seed, STYLES[4]), createCpu(1, seed + 100, STYLES[4])]; return { ...p, next: () => p.go(cpu[0].next(p.w), cpu[1].next(p.w)) }; };
export const turn = (a: number[], b: number[]) => (Math.acos(Math.max(-1, Math.min(1, a.reduce((m, v, i) => m + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1)))) * 180) / Math.PI, less = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v - b[i]);
export const between = (a: P3, b: P3, c: P3, d: P3): number => { let best = Infinity; for (let i = 0; i <= 12; i++) { const p = a.map((v, k) => v + ((b[k] - v) * i) / 12), e = d.map((v, k) => v - c[k]), l = e.reduce((q, v) => q + v * v, 1e-9), t = Math.max(0, Math.min(1, p.reduce((q, v, k) => q + (v - c[k]) * e[k], 0) / l)); best = Math.min(best, Math.hypot(...p.map((v, k) => v - c[k] - e[k] * t))); } return best; };
