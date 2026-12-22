import { expect, it } from "vitest";
import { Match } from "../src/app/match.ts";
import { createCpu, STYLES } from "../src/sim/cpu.ts";
import { PHASE } from "../src/sim/types.ts";
import { cloneWorld, createWorld, hashWorld, step } from "../src/sim/world.ts";
import { random } from "../src/sim/cpu.ts";
it.each([[0, 1], [2, 3], [1, 2], [3, 0]])("記録した試合は最後まで同じ状態になる %i 対 %i", (a, b) => {
  const m = new Match({ chars: [a, b], skins: [0, 1], stage: 0 }), trail: number[] = []; m.cpus = [createCpu(0, a * 7 + 1, STYLES[2]), createCpu(1, b * 5 + 2, STYLES[2])]; while (!m.over) { m.tick(0, 0); trail.push(hashWorld(m.w)); }
  const r = JSON.parse(JSON.stringify(m.replay("試験"))), again = Match.from(r); for (const h of trail) { again.tick(0, 0); if (hashWorld(again.w) !== h) throw new Error(`${again.n} フレーム目でずれた`); }
  expect(again.finished).toBe(true); expect(again.same).toBe(true); expect(again.w.phase).toBe(PHASE.END);
});
it("途中の状態から巻き戻して進めても同じ状態になる", () => { const r = random(9), w = createWorld(1, 3), log: [number, number][] = []; for (let i = 0; i < 400; i++) { const v: [number, number] = [r() & 255, r() & 255]; step(w, ...v); } const at = cloneWorld(w); for (let i = 0; i < 600; i++) { const v: [number, number] = [r() & 255, r() & 255]; log.push(v); step(w, ...v); } for (const v of log) step(at, ...v); expect(hashWorld(at)).toBe(hashWorld(w)); });
it("でたらめな入力でも状態は整数のまま", () => { const r = random(4), w = createWorld(3, 2); for (let i = 0; i < 12000 && w.phase !== PHASE.END; i++) { step(w, r() & 255, r() & 255); for (const p of w.p) for (const v of Object.values(p)) if (!Number.isInteger(v)) throw new Error(JSON.stringify(p)); for (const v of [w.lampX, w.lampV, w.lampH]) expect(Number.isInteger(v)).toBe(true); } });
