import { expect, it } from "vitest";
import { CAST } from "../src/sim/cast.ts";
import { S } from "../src/sim/types.ts";
import { step } from "../src/sim/world.ts";
import { U } from "../src/tuning.ts";
import { arena, press } from "./lab.ts";
const pull = (a: number, b: number, gap: number, y: number, dash = false) => {
  const w = arena(a, b, gap), notes: string[] = []; w.rope = 370 * U; const q = w.p[1]; if (y) { q.st = S.AIR; q.y = y * U; q.vy = 400; } if (dash) { q.st = S.BACKDASH; q.t = -40; } let far = 0;
  for (let k = 0; k < 90; k++) { step(w, press(w, "5E", k === 0), 0); for (const e of w.ev) if (e.k === "tug" || e.k === "snap") notes.push(e.k + ":" + e.note); far = Math.max(far, w.p[0].x - q.x); }
  return { w, notes, far: far / U };
};
for (const [a, me] of CAST.entries()) for (const [b, foe] of CAST.entries()) {
  it(`${me.name} が近くで跳んだ ${foe.name} を引くと、反対側の縄の端で跳ね返る`, () => { const r = pull(a, b, 150, 60); expect(r.notes[0]).toBe("tug:haul"); expect(r.notes.some((n) => n.startsWith("snap"))).toBe(true); expect(r.far).toBeGreaterThan(330); });
  it(`${me.name} が遠くで跳んだ ${foe.name} を引いても、頭の上を越えて反対側で跳ね返る`, () => { const r = pull(a, b, 340, 60); expect(r.notes[0]).toBe("tug:haul"); expect(r.notes.some((n) => n.startsWith("snap"))).toBe(true); expect(r.far).toBeGreaterThan(330); });
  it(`${me.name} が離れて踏み込んだ ${foe.name} を引くと、手元まで引きずる`, () => { const r = pull(a, b, 340, 0, true); expect(r.notes[0]).toBe("tug:haul"); expect(r.far).toBe(0); expect((r.w.p[1].x - r.w.p[0].x) / U).toBeLessThan(260); });
  it(`${me.name} が立っている ${foe.name} を引いても、${foe.name} は${me.heavy ? "引きずられるだけ" : "動かない"}`, () => { const r = pull(a, b, 340, 0); expect(r.notes[0]).toBe(me.heavy ? "tug:drag" : "tug:self"); });
}
for (const [a, me] of CAST.entries()) it(`${me.name} が飛んでいる相手を続けて引けるのは2回まで`, () => {
  const w = arena(a, 2, 150), q = w.p[1]; q.st = S.AIR; q.y = 60 * U; q.vy = 400; let hauls = 0;
  for (let k = 0; k < 400; k++) { if (q.st === S.AIRHIT && q.y < 60 * U) { q.y = 200 * U; q.vy = 0; } step(w, press(w, "5E", w.p[0].st === S.FREE && k % 3 === 0), 0); hauls += w.ev.filter((e) => e.k === "tug" && e.note === "haul").length; }
  expect(hauls).toBe(2);
});
