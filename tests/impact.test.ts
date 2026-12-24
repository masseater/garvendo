import { describe, expect, test } from "vitest";
import { B } from "../src/sculpt/rest.ts";
import { CAST } from "../src/sim/cast.ts";
import { press } from "../src/sim/route.ts";
import { IN, PHASE, S, type Slot } from "../src/sim/types.ts";
import { castOf, hurtBoxes, moveOf } from "../src/sim/world.ts";
import { U } from "../src/tuning.ts";
import { limbOf } from "../src/view/limb.ts";
import { FRAMES } from "../src/view/rig.ts";
import { touch } from "../src/view3/contact.ts";
import { lows } from "../src/view3/floor.ts";
import { duel, less, NAMES, open, type P3, type Play, solid, turn } from "./dry.ts";
const PAIRS = NAMES.flatMap(([n, a]) => NAMES.map(([m, b]): [string, string, number, number] => [n, m, a, b])), mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const run = (p: Play, slot: Slot, frames: number, each: (t: number) => boolean | void) => { for (let t = 0; t < frames; t++) { p.go(t < 2 ? press(p.w, slot, true) : 0); if (each(t)) return; } };
const HEAVY: [string, number, Slot][] = [["ゴズの大槌", 1, "5B"], ["ゴズの組み落とし", 1, "6B"], ["モズの長突き", 0, "5B"], ["ヨミの手刀", 3, "5B"], ["イタチの回し蹴り", 2, "5B"]];
describe.each(HEAVY)("%s", (_, ch, slot) => {
  test.each(NAMES)("%s が受けた最初の1コマで、胴の向きが変わる", (_n, foe) => {
    const p = open(ch, foe, 120), trunk = () => { const k = p.s.actors[1].s!.at; return less(k.neck, k.pelvis); }; let was = trunk(), bent = 0, hit = false;
    run(p, slot, 60, () => { const now = trunk(); if (p.w.stop > 0 && p.w.p[0].contact) { hit = true; bent = turn(was, now); return true; } was = now; }); expect(hit).toBe(true); expect(bent).toBeGreaterThan(6);
  });
});
test.each([["モズの跳ね上げ", 0, "2C"], ["イタチの飛び蹴り", 2, "5C"]] as [string, number, Slot][])("%s を受けた4人の倒れ方が違う", (_, ch, slot) => {
  const shots = NAMES.map(([, foe]) => {
    const p = open(ch, foe, 110), rows: number[][] = []; let from = -1; run(p, slot, 120, (t) => { const f = p.w.p[1]; if (f.st === S.AIRHIT && from < 0 && !p.w.stop) from = t; if (from < 0 || (t - from) % 6 || t - from > 36) return; const k = p.s.actors[1].s!.at, leg = FRAMES[foe].thigh + FRAMES[foe].shin; rows.push((["neck", "head", "knN", "knF", "anN", "anF", "haN", "haF"] as const).flatMap((n) => [((k[n][0] - k.pelvis[0]) * f.face) / leg, (k[n][1] - k.pelvis[1]) / leg])); }); return rows;
  });
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { expect(shots[a]).toHaveLength(7); expect(mean(shots[a].flatMap((row, i) => row.map((v, j) => Math.abs(v - shots[b][i][j]))))).toBeGreaterThan(0.1); }
});
describe.each(PAIRS)("%s から %s へ", (_, __, a, b) => {
  test("鎖で振り回して落とすと、途中で鎖に引き戻されても、うつ伏せで床に着く", () => {
    const p = open(a, b, 84, solid); let lain = 0; run(p, "4T", 190, () => p.w.p[1].st === S.DOWN && ++lain === 12); expect(lain).toBe(12); const { palette, at } = p.s.actors[1].s!; expect(palette[B.RIB * 12 + 4]).toBeLessThan(-0.5); expect(at.chest[1]).toBeLessThan(44);
  });
  test("超必殺技が、相手を突き抜けず、最後の一発まで当ててから決着する", () => {
    const p = open(a, b, 120); let hits = 0, need = 0, over = false, near = Infinity; p.w.hot = 60; p.w.p[1].hp = 1; run(p, "SP", 400, () => { const [f, o] = p.w.p, m = moveOf(f); if (m?.slot === "SP" && f.st === S.ATK) { need = m.hits ?? 1; near = Math.min(near, ((o.x - f.x) * f.face) / U); } hits = Math.max(hits, f.struck); over = p.w.phase === PHASE.KO; return over; });
    expect(over).toBe(true); expect(hits).toBe(need); expect(near).toBeGreaterThan(20);
  });
});
test("超必殺技の終わり際の1発だけで体力が尽きても、立ったまま待たずに倒れる", () => {
  const p = open(0, 3, 400); let hit = -1, out = -1; p.w.hot = 60; p.w.p[1].hp = 1; run(p, "SP", 200, (t) => { const f = p.w.p[0], m = moveOf(f); if (m && f.t < m.s + m.a - 2) p.w.p[1].inv = 2; if (hit < 0 && p.w.p[1].hp <= 0) hit = t; if (p.w.phase === PHASE.KO) out = t; return out >= 0; });
  expect(hit).toBeGreaterThan(0); expect(p.w.p[0].struck).toBeLessThan(3); expect(out - hit).toBeLessThan(16);
});
test.each(NAMES)("鎖がいっぱいに張ると、%s は手首だけでなく胴、腰、足まで動く", (_n, foe) => {
  const p = open((foe + 1) % 4, foe, 520), at = () => { const f = p.w.p[1], k = p.s.actors[1].s!.at; return [(k.chest[0] - f.x / U) * f.face, k.pelvis[1], (k.anF[0] - f.x / U) * f.face]; }, rest = at(), rows: number[][] = []; p.w.rope = 560 * U; run(p, "5E", 40, () => { if (p.s.actors[1].tug || rows.length) rows.push(at()); });
  const [chest, hips, foot] = [0, 1, 2].map((c) => rows.map((r) => r[c] - rest[c])); expect(Math.max(...chest) - Math.min(...chest)).toBeGreaterThan(40); expect(Math.min(...hips)).toBeLessThan(-12); expect(Math.max(...foot.map(Math.abs))).toBeGreaterThan(15);
});
test.each(NAMES)("モズの超必殺技の最後の1発は、%s の胸を貫く", (_n, foe) => {
  for (const gap of [110, 190]) { const p = open(0, foe, gap); let out = NaN, deep = NaN; p.w.hot = 60; run(p, "SP", 120, () => { const f = p.w.p[0], k = p.s.actors[0].s!.at, c = p.s.actors[1].s!.at.chest; if (f.struck < 3 || !p.w.stop) return; out = (k.tip[0] - c[0]) * f.face; deep = Math.abs(k.tip[2] - c[2]); return p.s.finale!.t > 4; }); expect(out).toBeGreaterThan(8); expect(deep).toBeLessThan(26); }
});
test("イタチは手と肩を床に突いてから跳ね起きる", () => {
  const p = open(1, 2, 110); let set = 0, up = 0; run(p, "2B", 140, () => { const f = p.w.p[1], k = p.s.actors[1].s!.at; if (f.st !== S.RISE) return; if (k.pelvis[1] > 45 && Math.max(k.haN[1], k.haF[1]) < 14) set++; if (Math.min(k.toeN[1], k.toeF[1], k.haN[1], k.haF[1]) > 18) up++; }); expect(set).toBeGreaterThan(2); expect(up).toBeGreaterThan(0); expect(up).toBeLessThan(5);
});
test("滑り払いの蹴り足が、当たる間は伸びている", () => {
  const p = open(2, 0, 300); let seen = 0; run(p, "2B", 40, () => { const f = p.w.p[0], m = moveOf(f); if (!m || f.st !== S.ATK || f.t < m.s || f.t >= m.s + m.a) return; const k = p.s.actors[0].s!.at; seen++; expect(180 - turn(less(k.knN, k.hipN), less(k.anN, k.knN))).toBeGreaterThan(165); }); expect(seen).toBeGreaterThan(3);
});
test.each(["5A", "2A", "5B", "2B", "6B", "4C", "6C", "2C", "5E", "6E", "4E", "2E"] as Slot[])("モズの %s で、銛の柄が頭を通らない", (slot) => {
  const p = open(0, 1, 420); let gap = Infinity; run(p, slot, 70, () => { if (p.w.p[0].st !== S.ATK) return; const k = p.s.actors[0].s!.at, d = less(k.haF, k.haN), l = Math.hypot(...d); if (l < 4) return; for (let q = -110; q <= 110; q += 2) gap = Math.min(gap, Math.hypot(...k.haN.map((v, i) => v + (d[i] / l) * q - k.head[i]))); }); expect(gap).toBeGreaterThan(14);
});
test("杭渡りは、相手の体の手前を通る", () => {
  for (const [, foe] of NAMES) { const p = open(3, foe, 150); let passed = 0; run(p, "6C", 60, () => { const [f, o] = p.w.p; if (f.st !== S.ATK || Math.abs(o.x - f.x) > 60 * U) return; passed++; expect(p.s.actors[0].z - p.s.actors[1].z).toBeGreaterThan(30); }); expect(passed).toBeGreaterThan(0); }
});
test.each([["モズ", 0], ["ゴズ", 1]] as const)("%s は、跳ぶ向きで体の傾きが違う", (_, ch) => {
  const [back, up, front] = [IN.U | IN.L, IN.U, IN.U | IN.R].map((key) => { const p = open(ch, (ch + 1) % 4, 500); for (let t = 0; t < 60; t++) { p.go(t < 4 ? key : 0); const f = p.w.p[0]; if (f.st !== S.AIR || f.t !== 14) continue; const k = p.s.actors[0].s!.at; return (Math.atan2((k.neck[0] - k.pelvis[0]) * f.face, k.neck[1] - k.pelvis[1]) * 180) / Math.PI; } return NaN; });
  expect(up - back).toBeGreaterThan(6); expect(front - up).toBeGreaterThan(6);
});
test("試合を通して、当たった瞬間に手足が届き、体が跳ばず、宙で急に回らず、倒れた体が床に沈まず揺れない", () => {
  const reach: number[] = [], leap: number[] = [], slip: number[] = [], sway: number[] = [], spin: number[] = [], jerk: number[] = [], fold: number[] = [], lead: number[] = [], hauled: number[] = [], sunk = new Map<number, number[]>(); let stood = 0;
  for (const [a, b, seed] of [[0, 1, 3], [2, 3, 5], [3, 1, 8]]) {
    const { w, s, next } = duel(a, b, seed, solid); let round = w.round, was: { chest: P3; pelvis: P3; st: number; key: string; lean: number; trunk: number[] }[] = [], stop = 0;
    for (let t = 0; t < 3600; t++) {
      next(); if (w.round !== round) { round = w.round; was = []; s.actors.forEach((k, i) => { stood++; expect(k.s!.at.head[1]).toBeGreaterThan([170, 165, 120, 170][k.ch]); expect(Math.abs(k.s!.at.pelvis[0] - w.p[i].x / U)).toBeLessThan(30); }); }
      for (const e of w.ev) if (e.k === "hit" && e.via === "body") { const f = w.p[e.who], o = w.p[1 - e.who], m = moveOf(f); if (!m || o.st === S.THROWN || m.rope || m.level === "throw" || (f.ch === 3 && m.slot === "4C") || f.grab || Math.abs(o.x - f.x) / U > m.box[1] + castOf(o).width / 2 + 6) continue; const A = s.actors[e.who], q = touch(A.s!.at, A.aim?.limb ?? limbOf(f.ch, m.slot, A.j!), s.actors[1 - e.who].s!.at, o.ch); reach.push(Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1])); }
      const now = s.actors.map((k, i) => ({ chest: k.s!.at.chest.slice() as P3, pelvis: k.s!.at.pelvis.slice() as P3, st: w.p[i].st, key: k.aim!.key, lean: Math.atan2(k.s!.at.neck[0] - k.s!.at.pelvis[0], k.s!.at.neck[1] - k.s!.at.pelvis[1]), trunk: less(k.s!.at.neck, k.s!.at.pelvis) })), first = w.stop > 0 && stop === 0, live = w.phase === PHASE.FIGHT || w.phase === PHASE.KO;
      if (was.length && live) now.forEach((q, i) => { const p = was[i], d = Math.hypot(...less(q.chest, p.chest)); if (first && q.st !== S.THROWN && p.st !== S.THROWN) leap.push(d); if (!first && !w.stop && q.st !== S.THROWN && p.st !== S.THROWN && q.st !== S.ATK) slip.push(Math.hypot(...less(q.pelvis, p.pelvis))); if (q.st === S.AIRHIT && w.p[i].drag > 0 && w.p[i].t > 5 && !w.stop && Math.abs(w.p[i].vx || w.p[i].dragV) > 300 && !(s.actors[i].sling && w.p[i].t > s.actors[i].sling!.cross * 0.8)) { const k = s.actors[i].s!.at; if (s.actors[i].sling?.laid && w.p[i].t < 10) hauled.push(k.haN[1] - k.pelvis[1]); else if (!s.actors[i].flip) lead.push((k.haN[0] - (k.anN[0] + k.anF[0]) / 2) * Math.sign(w.p[i].vx || w.p[i].dragV)); } if (first && q.st === S.AIRHIT && p.st === S.AIRHIT && w.p[i].t === 0) fold.push(turn(q.trunk, p.trunk)); if (q.st === S.AIRHIT && p.st === S.AIRHIT) (first || (w.stop > 0 && q.key !== p.key) ? jerk : spin).push(Math.abs((Math.atan2(Math.sin(q.lean - p.lean), Math.cos(q.lean - p.lean)) * 180) / Math.PI)); if (q.st === S.DOWN && p.st === S.DOWN && w.p[i].t > 16) sway.push(Math.abs(q.chest[1] - p.chest[1])); });
      s.actors.forEach((k, i) => { const st = w.p[i].st; if (live) sunk.set(st, [...(sunk.get(st) ?? []), Math.min(...lows(solid[k.ch].feel!, k.s!.palette))]); }); was = now; stop = w.stop;
    }
  }
  expect(reach.length).toBeGreaterThan(40); expect(mean(reach)).toBeLessThan(2); expect(Math.max(...reach)).toBeLessThan(24); expect(Math.max(...leap)).toBeLessThan(68); expect(Math.max(...slip)).toBeLessThan(48); expect(Math.max(...sway)).toBeLessThan(5); expect(spin.length).toBeGreaterThan(300); expect(Math.max(...spin)).toBeLessThan(32); expect(Math.max(...jerk)).toBeLessThan(40); expect(stood).toBeGreaterThan(3); expect(fold.length).toBeGreaterThan(20); expect(mean(fold)).toBeGreaterThan(12); expect(lead.length).toBeGreaterThan(40); expect(Math.min(...lead)).toBeGreaterThan(10); expect(Math.min(...hauled)).toBeGreaterThan(6);
  for (const [st, v] of sunk) expect([st, Math.min(...v)][1]).toBeGreaterThan(st === S.AIRHIT ? -12 : st === S.RISE ? -6 : -4);
}, 60000);
test("鎖と投げた銛は、使い手のやられ判定を伸ばさない", () => {
  let seen = 0; CAST.forEach((c, ch) => Object.values(c.moves).forEach((m) => { if (!m || (!m.rope && !m.thrown)) return; seen++; const p = open(ch, (ch + 1) % 4, 500), f = p.w.p[0]; p.go(press(p.w, m.slot, true)); p.go(press(p.w, m.slot, true)); for (let t = 0; t < 50 && moveOf(f)?.slot === m.slot && f.st === S.ATK; t++) { expect(hurtBoxes(f)).toHaveLength(1); p.go(); } })); expect(seen).toBeGreaterThan(5);
});
test("打撃の判定は、体の前から始まる", () => {
  for (const c of CAST) for (const m of Object.values(c.moves)) if (m && m.dmg > 0 && m.level !== "throw" && !m.slot.startsWith("j") && !m.dive && m.special === undefined) expect([m.name, m.box[0] >= 12]).toEqual([m.name, true]);
});
