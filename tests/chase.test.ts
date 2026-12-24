import { expect, test } from "vitest";
import { createCpu, planOf, play, runner, STYLES } from "../src/sim/cpu.ts";
import { press } from "../src/sim/route.ts";
import { PHASE, S } from "../src/sim/types.ts";
import { createWorld, moveOf, step } from "../src/sim/world.ts";
import { RULE, U } from "../src/tuning.ts";
import { arena, NAMES } from "./lab.ts";
const ALL = [0, 1, 2, 3], DUOS = ALL.flatMap((a) => ALL.map((b): [string, string, number, number] => [NAMES[a], NAMES[b], a, b]));
test.each(DUOS.filter(([, , a]) => a !== 1))("%s が %s を宙で続けて打つと、1発ごとに離れては詰め、最後に床へ叩き落とす", (_n, _m, a, b) => {
  const w = arena(a, b, 70, 620), r = runner(planOf(a, "c2")), hits: { slot: string; gap: number; fall: number; far: number; t: number }[] = []; let floor = NaN;
  for (let t = 0; t < 170 && isNaN(floor); t++) {
    const [f, o] = w.p; step(w, play(r, f, w.stop > 0 || w.freeze > 0, o, false), 0); const gap = Math.abs(o.x - f.x) / U; if (hits.length) hits.at(-1)!.far = Math.max(hits.at(-1)!.far, gap);
    for (const e of w.ev) if (e.k === "hit" && e.who === 0) hits.push({ slot: moveOf(f)!.slot, gap, fall: o.vy, far: gap, t }); if (o.st === S.DOWN) floor = t;
  }
  expect(hits.map((h) => h.slot)).toEqual(["2C", "jA", "jA", "jB"]); hits.slice(1).forEach((h) => expect(h.gap).toBeLessThan(104)); hits.slice(1, 3).forEach((h) => expect(h.far - h.gap).toBeGreaterThan(12)); expect(hits[3].fall).toBeLessThan(-600); expect(floor - hits[3].t).toBeLessThan(30);
});
test.each(DUOS)("%s に投げられた %s は、目の前で止まる", (_n, _m, a, b) => {
  const w = arena(a, b, 84); let gap = NaN; for (let t = 0; t < 160; t++) { step(w, t < 2 ? press(w, "T", true) : 0, 0); if (w.p[1].st === S.DOWN) gap = Math.abs(w.p[1].x - w.p[0].x) / U; }
  expect(gap).toBeGreaterThan(150); expect(gap).toBeLessThan(260);
});
test("いちばん強い CPU は、倒れてもたいていすぐ起きる", () => {
  const lain: number[] = []; for (const [a, b, seed] of [[0, 1, 3], [2, 3, 5]]) {
    const w = createWorld(a, b), cpu = [createCpu(0, seed, STYLES[4]), createCpu(1, seed + 100, STYLES[4])], run = [0, 0];
    for (let t = 0; t < 6000 && w.phase !== PHASE.END; t++) { step(w, cpu[0].next(w), cpu[1].next(w)); if (w.stop || w.phase !== PHASE.FIGHT) continue; run.forEach((n, i) => { if (w.p[i].st === S.DOWN) run[i]++; else if (n) { lain.push(n); run[i] = 0; } }); }
  }
  expect(lain.length).toBeGreaterThan(20); expect(lain.filter((n) => n <= RULE.down + 4).length / lain.length).toBeGreaterThan(0.6);
}, 60000);
