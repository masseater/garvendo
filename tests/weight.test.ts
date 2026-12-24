import { describe, expect, test } from "vitest";
import { CAST } from "../src/sim/cast.ts";
import { press } from "../src/sim/route.ts";
import { IN, S, type Slot } from "../src/sim/types.ts";
import { moveOf } from "../src/sim/world.ts";
import { HOISTS, ROPE, U } from "../src/tuning.ts";
import { FALLS } from "../src/view/fall.ts";
import { limbOf } from "../src/view/limb.ts";
import { X } from "../src/view/pose.ts";
import { less, NAMES, open, type P3, type Play, solid } from "./dry.ts";
const lean = (p: Play, i: 0 | 1) => { const at = p.s.actors[i].s!.at, d = less(at.neck, at.pelvis); return (Math.atan2(d[0] * p.w.p[i].face, d[1]) * 180) / Math.PI; };
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, far = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
const drive = (p: Play, slot: Slot, frames: number, each: (t: number) => void) => { for (let t = 0; t < frames; t++) { p.go(t < 2 ? press(p.w, slot, true) : 0); each(t); } };
describe.each(NAMES)("%s の重さ", (_, ch) => {
  test("鎖が張ると、立っているだけでも鎖と反対へ体を預ける", () => {
    const loose = open(ch, 1, 300), tight = open(ch, 1, ROPE.rest / U - 2), a: number[] = [], b: number[] = []; for (let t = 0; t < 60; t++) { loose.go(); tight.go(IN.L); if (t > 20) { a.push(lean(loose, 0)); b.push(lean(tight, 0)); } }
    expect(mean(a) - mean(b)).toBeGreaterThan(8); expect(mean(b)).toBeLessThan(0);
  });
  test("手繰りで引かれる相手は、前へつんのめってから踏みとどまる", () => {
    if (ch === 0) return; const p = open(ch, (ch + 1) % 4, 300), seen: number[] = []; drive(p, "4E", 44, () => seen.push(lean(p, 1))); expect(Math.max(...seen)).toBeGreaterThan(14); expect(Math.min(...seen.slice(seen.indexOf(Math.max(...seen))))).toBeLessThan(-14);
  });
  test("技の途中で、体が8枚を超えて固まらない", () => {
    for (const m of CAST[ch].moves) {
      if (!["5A", "2A", "5B", "2B", "6B", "5C", "2C"].includes(m.slot)) continue; const p = open(ch, (ch + 1) % 4, Math.max(76, Math.min(230, m.box[1] * 0.7))); let was: P3[] = [], run = 0, top = 0;
      drive(p, m.slot, m.s + m.a + m.r + 30, () => { const f = p.w.p[0], at = p.s.actors[0].s!.at, now = [at.pelvis, at.chest, at.head, at.haN, at.haF].map((q): P3 => [(q[0] - f.x / U) * f.face, q[1], 0]); const still = was.length > 0 && now.every((q, i) => far(q, was[i]) < (i > 2 ? 5 : 3)); if (f.st === S.ATK && !p.w.stop) { run = still ? run + 1 : 0; top = Math.max(top, run); } was = now; }); expect([m.slot, top <= 8]).toEqual([m.slot, true]);
    }
  });
});
test.each([[0, 1], [2, 3], [3, 0], [2, 0]])("超必殺技（%i番が%i番へ）は、1発ごとに相手の頭が大きく動く", (a, b) => {
  const p = open(a, b, 200), moved: number[] = []; let old: number[] | null = null, hits = 0; p.w.hot = 60; drive(p, "SP", 150, () => { const f = p.w.p[0], o = p.w.p[1], at = p.s.actors[1].s!.at; if (f.st !== S.ATK || f.struck === hits) { old ??= [(at.head[0] - o.x / U) * o.face, at.head[1]]; return; } hits = f.struck; const now = [(at.head[0] - o.x / U) * o.face, at.head[1]]; if (old) moved.push(far(now, old)); old = now; });
  expect(moved.length).toBeGreaterThan(2); expect(Math.min(...moved)).toBeGreaterThan(18);
});
test("ゴズは、後ろへ大きく踏んで下がる", () => {
  const p = open(1, 2, 260), gap: number[] = []; for (let t = 0; t < 90; t++) { p.go(IN.L); const at = p.s.actors[0].s!.at; if (t > 14) gap.push(Math.abs(at.anN[0] - at.anF[0])); } expect(Math.max(...gap)).toBeGreaterThan(110); expect(mean(gap)).toBeGreaterThan(64);
});
test("波打ちは、山が相手の足首に着いた瞬間に当たる", () => {
  for (const [, ch] of NAMES) { const p = open(ch, (ch + 1) % 4, 330); let hit = false; drive(p, "2E", 60, () => { if (hit || !p.w.ev.some((e) => e.k === "hit" && e.who === 0)) return; hit = true; const c = p.s.crests[0]!, at = p.s.actors[1].s!.at; expect(c.foot).toBe(true); expect(Math.min(Math.abs(c.x - at.anN[0]), Math.abs(c.x - at.anF[0]))).toBeLessThan(40); }); expect(hit).toBe(true); }
});
test("跳びの弱は、4人とも違う所で打つ", () => {
  const limbs = NAMES.map(([, ch]) => { const p = open(ch, (ch + 1) % 4, 400); for (let t = 0; t < 14; t++) p.go(t < 3 ? IN.U : 0); let l = ""; for (let t = 0; t < 20 && !l; t++) { p.go(t < 2 ? IN.A : 0); const m = moveOf(p.w.p[0]); if (m?.slot === "jA" && p.w.p[0].t === m.s) l = limbOf(ch, "jA", p.s.actors[0].j!); } return l; });
  expect(limbs.every(Boolean)).toBe(true); expect(new Set(limbs).size).toBe(4);
});
test("鎖で宙を引かれる形は、4人とも違う", () => {
  const cs = [X.lean, X.nhx, X.nhy, X.fhx, X.fhy, X.nfx, X.nfy, X.ffx, X.ffy]; NAMES.forEach(([, a]) => NAMES.forEach(([, b]) => { if (a < b) expect(far(cs.map((c) => FALLS[a].yank[c]), cs.map((c) => FALLS[b].yank[c]))).toBeGreaterThan(60); }));
});
test("投げを決めた後は、4人が別々の形で終わる", () => {
  const ends = NAMES.map(([, ch]) => { const p = open(ch, (ch + 1) % 4, 84), k = p.s.actors[0].s!.at.head[1]; let end: number[] = []; drive(p, "T", 90, () => { const a = p.s.actors[0]; if (p.w.p[0].contact && a.after && a.after.t === 20) { const at = a.s!.at, x = p.w.p[0].x / U, f = p.w.p[0].face; end = [at.head, at.haN, at.haF, at.knN, at.knF].flatMap((q) => [((q[0] - x) * f * 100) / k, (q[1] * 100) / k]); } }); return end; });
  ends.forEach((e) => expect(e.length).toBe(10)); ends.forEach((a, i) => ends.forEach((b, j) => { if (i < j) expect(far(a, b)).toBeGreaterThan(34); }));
});
test.each([[0, 2], [1, 2], [0, 1]])("振り回して叩きつけた相手は、床を引きずられてから、腕の振りで浮き上がる（%i番が%i番を）", (a, b) => {
  const p = open(a, b, 110, solid), hips: number[] = [], hands: number[] = []; let on = false; drive(p, "4T", 180, () => { p.w.rope = Math.min(p.w.rope, 330 * U); if (p.w.ev.some((e) => e.k === "snap")) on = true; if (!on || p.w.stop || hips.length > 18) return; hips.push(p.s.actors[1].s!.at.pelvis[1]); hands.push(p.s.actors[0].s!.at.haN[1]); });
  expect(hips.length).toBeGreaterThan(18); expect(Math.max(...hips.slice(0, 4))).toBeLessThan(24); expect(Math.max(...hips)).toBeGreaterThan(55); expect(Math.max(...hands) - hands[0]).toBeGreaterThan(70);
});
test("首を吊られた相手は、両手を互い違いに動かし、最後に腕を落とす", () => {
  const p = open(3, 1, 84), n: number[] = [], f: number[] = []; drive(p, "T", 60, () => { const o = p.w.p[1], at = p.s.actors[1].s!.at; if (o.st !== S.THROWN || p.w.stop) return; n.push(at.haN[1] - at.neck[1]); f.push(at.haF[1] - at.neck[1]); }); const top = HOISTS[1].peak, early = n.slice(6, top - 9), late = n.slice(top - 3, top + 1);
  expect(Math.max(...early) - Math.min(...early)).toBeGreaterThan(16); const sway = early.map((v, i) => v - f[i + 6]); expect(Math.max(...sway)).toBeGreaterThan(5); expect(Math.min(...sway)).toBeLessThan(-5); expect(Math.max(...late)).toBeLessThan(-50); expect(f[top]).toBeLessThan(-50);
});
test("投げた銛は、手元へ戻ってから持ち直す", () => {
  for (const gap of [280, 520]) { const p = open(0, 1, gap), butt: number[] = []; let was: P3 | null = null, jump = 0; drive(p, "5C", 80, () => { const f = p.w.p[0], m = moveOf(f), at = p.s.actors[0].s!.at; if (f.st !== S.ATK || !m || p.w.stop || f.t < m.s + m.a) { was = null; return; } if (was) jump = Math.max(jump, far(at.tip, was)); was = [...at.tip] as P3; butt.push(far(at.butt, at.haN)); }); expect(butt.length).toBeGreaterThan(20); expect(Math.min(...butt)).toBeLessThan(60); expect(jump).toBeLessThan(90); }
});
