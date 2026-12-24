import { createCpu, STYLES } from "../sim/cpu.ts";
import { createWorld, step } from "../sim/world.ts";
export const rehearse = (chars: [number, number], level: number): ((budget: number) => void) => {
  const w = createWorld(chars[0], chars[1]), cpu = [createCpu(0, 1, STYLES[level]), createCpu(1, 2, STYLES[level])];
  return (budget) => { for (const end = performance.now() + budget; performance.now() < end; ) step(w, cpu[0].next(w), cpu[1].next(w)); };
};
