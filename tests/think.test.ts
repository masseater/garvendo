import { describe, expect, it } from "vitest";
import { createCpu, STYLES, TOIL, toiled } from "../src/sim/cpu.ts";
import { PHASE } from "../src/sim/types.ts";
import { createWorld, step } from "../src/sim/world.ts";
const labour = (level: number, chars: [number, number], frames: number): number[] => {
  const w = createWorld(...chars), cpu = [createCpu(0, 21, STYLES[level]), createCpu(1, 121, STYLES[level])], spent: number[] = [];
  for (let t = 0; t < frames && w.phase !== PHASE.END; t++) { const [a, b] = cpu.map((c) => { const from = toiled(), keys = c.next(w); spent.push(toiled() - from); return keys; }); step(w, a, b); }
  return spent;
};
describe("考える量", () => {
  it.each([[0, 1], [2, 3]] as [number, number][])("最上位の CPU も1フレームに考える量が限られる %i対%i", (a, b) => {
    const spent = labour(4, [a, b], 3600), over = spent.filter((n) => n > TOIL + 1000).length;
    expect(Math.max(...spent)).toBeGreaterThan(TOIL); expect(Math.max(...spent)).toBeLessThan(TOIL * 2.5); expect(over / spent.length).toBeLessThan(0.002);
  }, 60000);
  it("弱い CPU ほど考える量が少ない", () => { const sum = [0, 1, 2, 3, 4].map((l) => labour(l, [0, 3], 1800).reduce((s, n) => s + n, 0)); expect([...sum].sort((x, y) => x - y)).toEqual(sum); }, 60000);
});
