import { createCpu, STYLES, type Style } from "../src/sim/cpu.ts";
import { PHASE, type World } from "../src/sim/types.ts";
import { createWorld, step } from "../src/sim/world.ts";
export const playMatch = (a: number, b: number, seed: number, sa: Style = STYLES[4], sb: Style = STYLES[4], watch?: (w: World, plans: [string, string]) => void, rules = 0): World => {
  const k = Math.imul(seed ^ (seed >>> 13), 0x9e3779b1) >>> 6, w = createWorld(a, b, rules), p = createCpu(0, k * 2 + 11, sa), q = createCpu(1, k * 2 + 12, sb);
  while (w.phase !== PHASE.END && w.f < 40000) { step(w, p.next(w), q.next(w)); watch?.(w, [p.last(), q.last()]); }
  return w;
};
