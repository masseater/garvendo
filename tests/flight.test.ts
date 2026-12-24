import { describe, expect, test } from "vitest";
import { B } from "../src/sculpt/rest.ts";
import { CAST, slotIndex } from "../src/sim/cast.ts";
import { press } from "../src/sim/route.ts";
import { IN, S, type Slot } from "../src/sim/types.ts";
import { moveOf } from "../src/sim/world.ts";
import { RULE, STAGE, U } from "../src/tuning.ts";
import { drift, type Midair, struck } from "../src/view/midair.ts";
import { FRAMES } from "../src/view/rig.ts";
import { duel, NAMES, open, type Play, solid } from "./dry.ts";
const PAIRS = NAMES.flatMap(([n, a]) => NAMES.map(([m, b]): [string, string, number, number] => [n, m, a, b])), KNOTS = ["head", "haN", "haF", "knN", "knF", "anN", "anF"] as const;
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i])), pairs = <T>(list: T[], each: (a: T, b: T) => void) => list.forEach((a, i) => list.slice(i + 1).forEach((b) => each(a, b)));
const form = (p: Play, i: 0 | 1): number[] => { const f = p.w.p[i], at = p.s.actors[i].s!.at, h = (FRAMES[f.ch].thigh + FRAMES[f.ch].shin) * 1.75; return KNOTS.flatMap((n) => [((at[n][0] - at.pelvis[0]) * f.face * 100) / h, ((at[n][1] - at.pelvis[1]) * 100) / h]); };
const drive = (p: Play, slot: Slot, frames: number, each: (t: number) => void, foe = 0) => { for (let t = 0; t < frames; t++) { p.go(t < 2 ? press(p.w, slot, true) : 0, t < 4 ? foe : 0); each(t); } };
describe.each(PAIRS)("%s が %s を近くから鎖で引くと", (_, __, a, b) => {
  test("体が引いた側の頭の上を越え、背中側へ落ちる", () => {
    const p = open(a, b, 150, solid); let over = Infinity, land = NaN; drive(p, "5E", 60, () => { const [f, o] = p.w.p, A = p.s.actors[0].s!.at, V = p.s.actors[1].s!.at; if (o.st === S.DOWN && isNaN(land)) land = ((f.x - o.x) * Math.sign(o.vx || f.x - o.x)) / U; if (o.st === S.AIRHIT && !p.w.stop && Math.abs(V.pelvis[0] - A.head[0]) < 26) over = Math.min(over, V.pelvis[1] - A.head[1], V.chest[1] - A.head[1]); }, IN.U);
    expect(over).toBeLessThan(300); expect(over).toBeGreaterThan(4); expect(Math.abs(land)).toBeGreaterThan(200);
  });
});
test("近くから引く形は、相手が頭の上を越えるとき、4人とも違う", () => {
  pairs(NAMES.map(([, ch]) => { const p = open(ch, (ch + 1) % 4, 150, solid); let shape: number[] = []; drive(p, "5E", 60, () => { const s = p.s.actors[0].sling, o = p.w.p[1]; if (!shape.length && s && o.st === S.AIRHIT && !p.w.stop && o.t >= s.cross) shape = form(p, 0); }, IN.U); return shape; }), (a, b) => { expect(a).toHaveLength(14); expect(far(a, b)).toBeGreaterThan(70); });
});
test.each(NAMES)("壁ぎわの %s が近くから引くと、前へ出て、相手の落ちる場所を空ける", (_, ch) => {
  const p = open(ch, (ch + 1) % 4, 150, solid), back = p.w.p[0].x - STAGE.left - 20 * U; for (const f of p.w.p) f.x -= back; for (let i = 0; i < 20; i++) p.go(); const from = p.w.p[0].x; let land = NaN; drive(p, "5E", 80, () => { if (p.w.p[1].st === S.DOWN && isNaN(land)) land = p.w.p[0].x - p.w.p[1].x; }, IN.U);
  expect(p.w.p[0].x - from).toBeGreaterThan(120 * U); expect(land).toBeGreaterThan(150 * U);
});
test.each(NAMES)("%s の跳びの弱は、続けるごとに形が変わる", (_, ch) => {
  pairs([1, 2, 3].map((n) => { const p = open(ch, (ch + 1) % 4, 420), f = p.w.p[0]; Object.assign(f, { st: S.AIR, y: 160 * U, vy: 200, t: 0, mv: slotIndex.jA, airUsed: n, struck: 0, contact: 0 }); let out: number[] = []; for (let t = 0; t < 30; t++) { p.go(); const m = moveOf(f); if (m?.slot === "jA" && f.t === m.s + 1) out = form(p, 0); } return out; }), (a, b) => { expect(a).toHaveLength(14); expect(far(a, b)).toBeGreaterThan(55); });
});
describe.each(NAMES)("宙で打たれた %s は", (_, ch) => {
  const hit = (last: Midair | null, lie: number, y: number) => struck(ch, last, { w: 1, lie, bend: 0, at: [Math.sin((lie * Math.PI) / 180) * y, Math.cos((lie * Math.PI) / 180) * y], push: [-0.86, 0.5], rem: 30 }), coast = (m: Midair, n: number) => { let q = m; for (let i = 0; i < n; i++) q = drift(q); return q; };
  test("頭なら後ろへ、脚なら前へ回り、次に打たれるまで回り続ける", () => { for (const [y, way] of [[90, -1], [-80, 1]]) { const m = hit(null, 0, y); expect(m.a * way).toBeGreaterThan(9); expect((coast(m, 8).a - m.a) * way).toBeGreaterThan(24); } });
  test("胴を続けて打たれるごとに腰の折れが変わり、回る向きは変わらない", () => { let m = hit(null, 0, 60); const way = Math.sign(m.v); for (let i = 0; i < 4; i++) { const was = coast(m, 12); m = hit(was, was.a, 0); expect(Math.sign(m.v)).toBe(way); expect(Math.abs(m.b - was.b)).toBeGreaterThan(24); } });
  test("仰向けかうつ伏せの、回る先にある向きへ落ちる", () => { for (const y of [90, -80]) { const m = hit(null, 0, y); expect((m.goal - m.a) * Math.sign(m.v)).toBeGreaterThan(0); expect(Math.abs(Math.sin((m.goal * Math.PI) / 180))).toBeGreaterThan(0.99); } });
});
describe.each(PAIRS)("%s の弱を続けて受けた %s は", (_, __, a, b) => {
  test("次の1発まで、構えに戻らない", () => {
    const p = open(a, b, 110, solid), idle = form(p, 1), ends: number[] = []; for (let t = 0; t < 60; t++) { p.go(t % 3 < 1 ? press(p.w, "5A", true) : 0); const o = p.w.p[1]; if (o.st === S.HIT && !p.w.stop && o.t === o.stunMax - 3) ends.push(far(form(p, 1), idle)); } expect(ends.length).toBeGreaterThan(0); expect(Math.min(...ends)).toBeGreaterThan(10);
  });
});
test("倒れた体は4人が別々の形で起きる支度をし、立つ側も別々の形で見下ろす", () => {
  const seen = NAMES.map(([, ch]) => { let lie: number[] = [], late: number[] = [], loom: number[] = []; const p = open((ch + 1) % 4, ch, 110, solid), q = open(ch, (ch + 1) % 4, 110, solid); drive(p, "2B", 160, () => { const o = p.w.p[1]; if (o.st !== S.DOWN) return; if (o.t === 8) lie = form(p, 1); if (o.t === RULE.down - 2) late = form(p, 1); }); drive(q, "2B", 160, () => { const o = q.w.p[1]; if (o.st === S.DOWN && o.t === RULE.down - 2) loom = form(q, 0); }); expect(far(lie, late)).toBeGreaterThan(14); return { late, loom }; });
  pairs(seen, (a, b) => { expect(far(a.late, b.late)).toBeGreaterThan(34); expect(far(a.loom, b.loom)).toBeGreaterThan(26); });
});
test.each(NAMES)("ゴズは、%s を担いでから頭の上へ差し上げる", (_, foe) => {
  const p = open(1, foe, 84, solid), high: number[] = []; drive(p, "T", 60, () => { if (p.w.p[1].st === S.THROWN && !p.w.stop) high.push(p.s.actors[1].s!.at.pelvis[1] - p.s.actors[0].s!.at.chest[1]); }); const top = high.indexOf(Math.max(...high)), low = high.indexOf(Math.min(...high.slice(0, top))), rise = high.slice(low + 1, top + 1).map((v, i) => v - high[low + i]);
  expect(high[top]).toBeGreaterThan(80); expect(high[low]).toBeLessThan(-20); expect(rise.some((v, i) => i > 0 && v < 13 && Math.max(...rise.slice(0, i)) > 18 && Math.max(...rise.slice(i)) > 18)).toBe(true);
});
test("立っている側の足は、倒れた体に重ならない", () => {
  let seen = 0; for (const [a, b, seed] of [[0, 1, 3], [1, 2, 7], [2, 3, 5]]) { const { w, s, next } = duel(a, b, seed, solid); for (let t = 0; t < 2400; t++) { next(); for (const i of [0, 1]) { const f = w.p[i], o = w.p[1 - i]; if (o.st !== S.DOWN || o.t < 8 || f.y > 0 || f.st !== S.FREE) continue; seen++; const A = s.actors[i].s!.at, V = s.actors[1 - i].s!.at; for (const foot of [A.anN, A.anF]) for (const part of [V.pelvis, V.mid, V.chest]) expect(far(foot, part)).toBeGreaterThan(18); } } } expect(seen).toBeGreaterThan(120);
}, 60000);
test.each(NAMES.filter(([, ch]) => ch !== 2))("上から胴を叩かれた %s は、前へ折れて、うつ伏せで落ちる", (_, foe) => {
  const p = open(3, foe, 300, solid), [f, o] = p.w.p, v = p.s.actors[1], m = CAST[3].moves[slotIndex.jA]!; f.x = o.x - 60 * U; Object.assign(f, { st: S.AIR, y: 210 * U, vy: 0, t: m.s - 4, mv: slotIndex.jA, airUsed: 1 }); Object.assign(o, { st: S.AIRHIT, t: 4, y: 130 * U, vy: 200, stun: 99, launched: 1 }); v.blow = { ...v.blow, z: "gut", w: 2, air: { a: 40, v: 3, b: 30, nth: 0, t: 4, goal: 87, belly: true } };
  for (let t = 0; t < 90 && o.st !== S.DOWN; t++) p.go(); for (let t = 0; t < 10; t++) p.go(); expect([o.st, v.blow.prone]).toEqual([S.DOWN, true]); expect(v.s!.palette[B.RIB * 12 + 4]).toBeLessThan(-0.5);
});
test("跳んでいるあいだの脚の形は、4人とも違う", () => {
  for (const at of [10, 16, 22]) pairs(NAMES.map(([, ch]) => { const p = open(ch, (ch + 1) % 4, 420); let legs: number[] = []; for (let t = 0; t < 40; t++) { p.go(t < 3 ? IN.U : 0); if (p.w.p[0].st === S.AIR && p.w.p[0].t === at) legs = form(p, 0).slice(6); } return legs; }), (a, b) => { expect(a).toHaveLength(8); expect(far(a, b)).toBeGreaterThan(18); });
});
test.each(NAMES)("%s の後ろ跳びで、床に着いた足が滑らない", (_, ch) => {
  const p = open(ch, (ch + 1) % 4, 300, solid); let was: number[][] | null = null, seen = 0; for (let t = 0; t < 34; t++) { p.go(t < 2 || t === 4 || t === 5 ? IN.L : 0); const at = p.s.actors[0].s!.at, now = [at.toeN.slice(), at.toeF.slice()]; if (was && p.w.p[0].st === S.BACKDASH) now.forEach((q, i) => { if (q[1] > 4.5 || was![i][1] > 4.5) return; seen++; expect(Math.abs(q[0] - was![i][0])).toBeLessThan(10); }); was = now; } expect(seen).toBeGreaterThan(1);
});
describe.each(NAMES)("%s が地上から振り下ろす中段は", (_, a) => {
  test.each(NAMES)("%s の体を前へ折る", (_n, b) => {
    const p = open(a, b, 100, solid); let lean = NaN; drive(p, "6B", 80, () => { const o = p.w.p[1]; if (o.st !== S.HIT || p.w.stop || o.t !== 6) return; const at = p.s.actors[1].s!.at; lean = (Math.atan2((at.neck[0] - at.pelvis[0]) * o.face, at.neck[1] - at.pelvis[1]) * 180) / Math.PI; }); expect(lean).toBeGreaterThan(24);
  });
});
