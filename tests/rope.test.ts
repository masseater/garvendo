import { expect, it } from "vitest";
import { CAST, SLOTS } from "../src/sim/cast.ts";
import { IN, S, type Slot, type World } from "../src/sim/types.ts";
import { step } from "../src/sim/world.ts";
import { RULE, U } from "../src/tuning.ts";
import { arena, press } from "./lab.ts";
const pull = (a: number, b: number, gap: number, y: number, dash = false) => {
  const w = arena(a, b, gap), notes: string[] = []; w.rope = 370 * U; w.pin = 9999; const q = w.p[1]; if (y) { q.st = S.AIR; q.y = y * U; q.vy = 400; } if (dash) { q.st = S.BACKDASH; q.t = -40; } let far = 0;
  for (let k = 0; k < 90; k++) { step(w, press(w, "5E", k === 0), 0); for (const e of w.ev) if (e.k === "tug" || e.k === "snap") notes.push(e.k + ":" + e.note); far = Math.max(far, w.p[0].x - q.x); }
  return { w, notes, far: far / U };
};
for (const [a, me] of CAST.entries()) for (const [b, foe] of CAST.entries()) {
  it(`${me.name} が近くで跳んだ ${foe.name} を引くと、頭の上を越えて背中側へ落ちる`, () => { const r = pull(a, b, 150, 60); expect(r.notes[0]).toBe("tug:haul"); expect(r.far).toBeGreaterThan(150); });
  it(`${me.name} が遠くで跳んだ ${foe.name} を引いても、頭の上を越えて背中側へ落ちる`, () => { const r = pull(a, b, 340, 60); expect(r.notes[0]).toBe("tug:haul"); expect(r.far).toBeGreaterThan(150); });
  it(`${me.name} が離れて踏み込んだ ${foe.name} を引くと、手元まで引きずる`, () => { const r = pull(a, b, 340, 0, true); expect(r.notes[0]).toBe("tug:haul"); expect(r.far).toBe(0); expect((r.w.p[1].x - r.w.p[0].x) / U).toBeLessThan(260); });
  it(`${me.name} が立っている ${foe.name} を引いても、${foe.name} は${me.heavy ? "引きずられるだけ" : "動かない"}`, () => { const r = pull(a, b, 340, 0); expect(r.notes[0]).toBe(me.heavy ? "tug:drag" : "tug:self"); });
}
for (const [a, me] of CAST.entries()) it(`${me.name} が飛んでいる相手を続けて引けるのは決めた回数まで`, () => {
  const w = arena(a, 2, 150), q = w.p[1]; q.st = S.AIR; q.y = 60 * U; q.vy = 400; let hauls = 0, last = "";
  for (let k = 0; k < 400; k++) { if (q.st === S.AIRHIT && q.y < 60 * U) { q.y = 200 * U; q.vy = 0; } step(w, press(w, "5E", w.p[0].st === S.FREE && k % 3 === 0), 0); hauls += w.ev.filter((e) => e.k === "tug" && e.note === "haul").length; for (const e of w.ev) if (e.k === "hit" && e.via === "rope") last = e.note; }
  expect(hauls).toBe(RULE.reins + 1); expect(last).toBe("鎖で引き落とされた");
});
const hold = (slot: Slot, a: number, gap: number, foe = 0, prep?: (w: World) => void) => { const w = arena(a, 3, gap), notes: string[] = []; w.rope = 620 * U; w.pin = 9999; prep?.(w); for (let k = 0; k < 160; k++) { step(w, press(w, slot, k === 0), foe); for (const e of w.ev) notes.push(e.k + ":" + e.note + ":" + e.via); } return { w, notes }; };
for (const [a, me] of CAST.entries()) {
  it(`${me.name} の鎖打ちは遠くの相手に当たり、密着では空振りする`, () => { const reach = me.moves[SLOTS.indexOf("6E")].box[1]; expect(hold("6E", a, reach - 40).notes).toContain("hit:鎖で打たれた:rope"); expect(hold("6E", a, 80).notes.some((n) => n.startsWith("hit"))).toBe(false); });
  it(`${me.name} の鎖の波は足をすくい、跳んだ相手には当たらない`, () => { expect(hold("2E", a, 420).notes).toContain("hit:鎖の波に足を取られた:rope"); expect(hold("2E", a, 420, IN.U).notes.some((n) => n.startsWith("hit"))).toBe(false); });
  it(`${me.name} の振り回しは反対側へ投げ、鎖が切れているあいだは出せない`, () => { const r = hold("4T", a, 80); expect(r.notes).toContain("hit:鎖で振り回された:rope"); expect(r.w.p[1].x).toBeLessThan(r.w.p[0].x); expect(hold("4T", a, 80, 0, (w) => { w.cut = 200; }).notes.some((n) => n.startsWith("spin"))).toBe(false); });
  it(`${me.name} が壁際で振り回すと、相手は壁に叩きつけられる`, () => { expect(hold("4T", a, 80, 0, (w) => { w.p[0].x -= 900 * U; w.p[1].x -= 900 * U; }).notes.some((n) => n.startsWith("crash"))).toBe(true); });
}
it("強く飛ばされた相手は、鎖の端で跳ね返る", () => { const w = arena(1, 3, 90); w.rope = 330 * U; w.pin = 9999; let snap = false; for (let k = 0; k < 90; k++) { step(w, press(w, "5C", k === 0), 0); snap ||= w.ev.some((e) => e.k === "snap"); } expect(snap).toBe(true); });
it("モズは鎖を繰り出して、いちばん長くできる", () => { const w = arena(0, 3, 300); w.rope = 620 * U; for (let k = 0; k < 20; k++) step(w, press(w, "4E", k === 0), 0); expect(w.rope).toBeGreaterThan(900 * U); });
for (const [a, me] of CAST.entries()) it(`${me.name} が空中で引くと、立っている相手の頭上へ渡る`, () => { const w = arena(a, 3, 380), p = w.p[0]; w.rope = 620 * U; p.st = S.AIR; p.y = 220 * U; p.vy = 0; const x0 = p.x; let self = false; for (let k = 0; k < 24; k++) { step(w, press(w, "jE", k === 0), 0); self ||= w.ev.some((e) => e.k === "tug" && e.note === "self"); } expect(self).toBe(true); expect((p.x - x0) / U).toBeGreaterThan(150); });
for (const [a, me] of CAST.entries()) {
  it(`${me.name} の鎖の波で転んだ相手は、宙にいるあいだ引いても動かない`, () => { const w = arena(a, 3, 420), notes: string[] = []; w.rope = 620 * U; w.pin = 9999; let fell = -1; for (let k = 0; k < 160; k++) { step(w, press(w, k < 30 ? "2E" : "5E", k === 0 || (fell >= 0 && w.p[0].st === S.FREE)), 0); for (const e of w.ev) { if (e.k === "hit") fell = k; if (e.k === "tug" && w.p[1].y > 0) notes.push(e.note); } } expect(fell).toBeGreaterThan(0); expect(notes).not.toContain("haul"); });
  if (!me.heavy) it(`${me.name} が鎖で自分を引き寄せても、相手の一歩手前で止まる`, () => { const w = arena(a, 3, 480); w.rope = 620 * U; w.pin = 9999; let near = 9999; for (let k = 0; k < 70; k++) { step(w, press(w, "5E", k === 0), 0); near = Math.min(near, (w.p[1].x - w.p[0].x) / U); } expect(near).toBeGreaterThan(190); expect(near).toBeLessThan(330); });
}
