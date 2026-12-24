import { expect, test } from "vitest";
import { createCpu, planOf, play, runner, STYLES } from "../src/sim/cpu.ts";
import { press } from "../src/sim/route.ts";
import { IN, PHASE, S } from "../src/sim/types.ts";
import { createWorld, moveOf, step } from "../src/sim/world.ts";
import { RULE, U } from "../src/tuning.ts";
import { arena, NAMES } from "./lab.ts";
type Blow = { slot: string; gap: number; y: number; vy: number };
const juggle = (a: number, b: number): { blows: Blow[]; wait: number; end: number } => {
  const w = arena(a, b, a === 1 ? 60 : 70, 620), [f, o] = w.p, r = runner(planOf(a, a === 1 ? "jab" : "c2")), blows: Blow[] = []; let last = 0;
  if (a === 1) { o.st = S.AIRHIT; o.y = 90 * U; o.vy = 900; o.stun = 99; o.launched = 1; f.combo = 1; f.st = S.AIR; f.y = 70 * U; f.vy = 900; }
  for (let t = 0; t < 170; t++) {
    step(w, a === 1 ? (t % 2 ? 0 : blows.length < 3 ? IN.A : IN.B) : play(r, f, w.stop > 0 || w.freeze > 0, o, false), 0);
    for (const e of w.ev) if (e.k === "hit" && e.who === 0) { blows.push({ slot: moveOf(f)!.slot, gap: Math.abs(o.x - f.x) / U, y: o.y / U, vy: o.vy }); last = t; }
    if (o.st === S.DOWN) return { blows, wait: t - last, end: Math.abs(o.x - f.x) / U };
  }
  throw new Error("落ちない");
};
const ALL = [0, 1, 2, 3], DUOS = ALL.flatMap((a) => ALL.map((b): [string, string, number, number] => [NAMES[a], NAMES[b], a, b]));
test.each(ALL)("モズは %i番を宙で追いながら昇り、最後に床へ叩き落とす", (b) => {
  const { blows: [, p, q, r], wait } = juggle(0, b); expect(q.y - p.y).toBeGreaterThan(12); expect(q.gap - p.gap).toBeGreaterThan(20); expect(r.vy).toBeLessThan(-900); expect(wait).toBeLessThan(26);
});
test.each(ALL)("ゴズは %i番を宙で打つたびに低く落とし、3発で床まで運ぶ", (b) => {
  const { blows: [p, q, r], wait } = juggle(1, b); expect(q.vy).toBeLessThan(0); expect(r.vy).toBeLessThan(q.vy); expect(r.y).toBeLessThan(p.y - 20); expect(wait).toBeLessThan(22);
});
test.each(ALL)("イタチは %i番に貼り付いたまま打ち、最後に遠くへ飛ばす", (b) => {
  const { blows, end } = juggle(2, b), room = blows.map((h) => h.gap), [, , , r] = blows; expect(Math.max(...room) - Math.min(...room)).toBeLessThan(6); expect(r.vy).toBeGreaterThan(-600); expect(end - r.gap).toBeGreaterThan(60);
});
test.each(ALL)("ヨミは %i番を外へ振り出してから、手前へ落とす", (b) => {
  const { blows: [, p, q, r], end } = juggle(3, b); expect(q.gap - p.gap).toBeGreaterThan(24); expect(q.gap - r.gap).toBeGreaterThan(18); expect(r.vy).toBeLessThan(-1000); expect(end - r.gap).toBeLessThan(40);
});
test.each(DUOS.filter(([, , a]) => a !== 1))("%s が蹴り上げた %s に、宙の3発がつながる", (_n, _m, a, b) => { expect(juggle(a, b).blows.map((h) => h.slot)).toEqual(["2C", "jA", "jA", "jB"]); });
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
