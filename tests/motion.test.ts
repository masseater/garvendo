import { describe, expect, test } from "vitest";
import { CAST } from "../src/sim/cast.ts";
import { createCpu, STYLES } from "../src/sim/cpu.ts";
import { press } from "../src/sim/route.ts";
import { IN, PHASE, S, type Slot, type World } from "../src/sim/types.ts";
import { createWorld, moveOf, step } from "../src/sim/world.ts";
import { STAGE, U } from "../src/tuning.ts";
import { limbOf, pointOf } from "../src/view/limb.ts";
import { FALLS } from "../src/view/fall.ts";
import { BOOKS, GRAND, LEAPS, SWAYS } from "../src/view/pose.ts";
import { THROWS as HOISTS } from "../src/view/toss.ts";
import type { Node } from "../src/sculpt/drape.ts";
import type { Links } from "../src/view3/chain.ts";
import type { Cast3 } from "../src/view3/load.ts";
import type { Gpu } from "../src/view3/gpu.ts";
import type { Shelf } from "../src/view3/herd.ts";
import { Scene } from "../src/view3/scene3.ts";
import type { Set3 } from "../src/view3/stage3.ts";
class Dry extends Scene {
  override setStage(i: number) { this.set = { herds: [] } as unknown as Set3; this.stageId = i; }
}
const gpu = { linkMesh() {}, drop() {}, scatter() {} } as unknown as Gpu, bodies = CAST.map(() => ({ skin: {}, nodes: [] }) as unknown as Cast3);
const open = (a: number, b: number, gap: number): { w: World; s: Scene; go: (x?: number, y?: number) => void } => {
  const w = createWorld(a, b), s = new Dry(gpu, bodies, {} as Shelf); w.phase = PHASE.FIGHT; w.p[0].x = STAGE.center - (gap * U) / 2; w.p[1].x = STAGE.center + (gap * U) / 2; w.rope = 620 * U; s.reset(w, [0, 0]); const go = (x = 0, y = 0) => { step(w, x, y); s.events(w, w.ev); s.advance(w); }; for (let i = 0; i < 40; i++) go(); return { w, s, go };
};
const turn = (a: number[], b: number[]) => (Math.acos(Math.max(-1, Math.min(1, a.reduce((m, v, i) => m + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1)))) * 180) / Math.PI, less = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v - b[i]);
const NAMES = CAST.map((c, i) => [c.name, i] as const), BLOWS: Slot[] = ["5A", "2A", "5B", "2B", "6B"];
describe.each(NAMES)("%s の動き", (_, ch) => {
  test.each([["前", IN.R], ["後ろ", IN.L]])("%s歩きで、床に着いた足が滑らない", (_n, key) => {
    const { s, go } = open(ch, (ch + 1) % 4, key === IN.R ? 700 : 260), feet = s.actors[0].flesh.feet.s; let was = feet.map((q) => ({ x: q.x, mode: q.mode })), steps = 0;
    for (let t = 0; t < 110; t++) { go(key); feet.forEach((q, i) => { if (q.mode === 0 && was[i].mode === 0) expect(Math.abs(q.x - was[i].x)).toBeLessThan(0.01); if (q.mode === 1 && was[i].mode === 0) steps++; const an = i ? s.actors[0].s!.at.anF : s.actors[0].s!.at.anN; if (q.mode === 0) expect(Math.abs(an[0] - q.x)).toBeLessThan(18); }); was = feet.map((q) => ({ x: q.x, mode: q.mode })); }
    expect(steps).toBeGreaterThan(3);
  });
  test("歩幅に合わせて肩が左右へ振れる", () => {
    const { s, go } = open(ch, (ch + 1) % 4, 760), sho: number[] = []; for (let t = 0; t < 90; t++) { go(IN.R); if (t > 24) sho.push(s.actors[0].j!.sho); } expect(Math.max(...sho) - Math.min(...sho)).toBeGreaterThan(24); expect(Math.max(...sho)).toBeGreaterThan(6); expect(Math.min(...sho)).toBeLessThan(-6);
  });
  test.each([0, 2, 3])("超必殺技（%i番）の連打を受けても、腰が床まで潰れない", (foe) => {
    const { w, s, go } = open(foe, ch, 200); let low = 999, hits = 0; w.hot = 60; for (let t = 0; t < 140; t++) { go(t < 2 ? press(w, "SP", true) : 0); hits = Math.max(hits, w.p[0].struck); if (w.p[1].st === S.HIT) low = Math.min(low, s.actors[1].s!.at.pelvis[1]); } expect(hits).toBeGreaterThan(1); expect(low).toBeGreaterThan(44);
  });
  test("構えで体が止まらない", () => {
    const { s, go } = open(ch, (ch + 1) % 4, 500); let was = s.actors[0].s!.at, still = 0; const ys: number[] = []; for (let t = 0; t < 180; t++) { go(); const at = s.actors[0].s!.at, d = (["head", "chest", "haN", "haF", "pelvis"] as const).reduce((m, k) => m + Math.hypot(at[k][0] - was[k][0], at[k][1] - was[k][1]), 0); if (d < 0.12) still++; ys.push(at.chest[1]); was = at; }
    expect(still).toBeLessThan(18); expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(2);
  });
  test.each(BLOWS)("%s は溜めてから加速し、当たる瞬間に手足が判定の中にある", (slot) => {
    const { w, s, go } = open(ch, (ch + 1) % 4, 640), pts: [number, number, number][] = []; let m = null as ReturnType<typeof moveOf>; for (let t = 0; t < 60; t++) { go(t < 2 ? press(w, slot, true) : 0); const f = w.p[0]; if (f.st !== S.ATK) { if (pts.length) break; continue; } m = moveOf(f); const a = s.actors[0], l = a.aim!.limb!, p = pointOf(l, a.j!); pts.push([f.t, p[0], p[1]]); expect(limbOf(ch, slot, a.j!)).toBeDefined(); }
    const at = pts.findIndex((p) => p[0] === m!.s), run = pts.slice(0, at + 1).map((p, i, q) => (i ? Math.hypot(p[1] - q[i - 1][1], p[2] - q[i - 1][2]) : 0)), whole = run.slice(-6).reduce((x, y) => x + y, 0), [x0, x1, y0, y1] = m!.box, hit = pts[at];
    if (m!.s >= 9) expect(run.at(-1)! / whole).toBeLessThan(0.62); expect(hit[1]).toBeGreaterThan(x0 - 6); expect(hit[1]).toBeLessThan(x1 + 16); expect(hit[2]).toBeGreaterThan(y0 - 14); expect(hit[2]).toBeLessThan(y1 + 14);
  });
});
type P3 = [number, number, number];
const between = (a: P3, b: P3, c: P3, d: P3): number => { let best = Infinity; for (let i = 0; i <= 12; i++) { const p = a.map((v, k) => v + ((b[k] - v) * i) / 12), e = d.map((v, k) => v - c[k]), l = e.reduce((q, v) => q + v * v, 1e-9), t = Math.max(0, Math.min(1, p.reduce((q, v, k) => q + (v - c[k]) * e[k], 0) / l)); best = Math.min(best, Math.hypot(...p.map((v, k) => v - c[k] - e[k] * t))); } return best; };
const BULK = [1, 1.42, 0.86, 0.86], TRUNK = [["pelvis", "mid", 13], ["mid", "chest", 14], ["chest", "neck", 10.4], ["neck", "head", 9.7]] as const, ARMS = [["shN", "elN"], ["elN", "haN"], ["shF", "elF"], ["elF", "haF"]] as const;
const THROWS: [string, number, Slot][] = [...NAMES.map(([n, i]): [string, number, Slot] => [`${n}の投げ`, i, "T"]), ["ゴズの解体", 1, "6C"]];
describe.each(THROWS)("%s", (_, ch, slot) => {
  test.each(NAMES)("%s を持ち上げて叩きつけるまで、胴と腕が相手の胴に入らず、当たる瞬間に落ちている", (_n, foe) => {
    const { w, s, go } = open(ch, foe, 84), trunk: number[] = [], arm: number[] = [], low: number[] = [], high: number[] = [];
    for (let t = 0; t < 70; t++) { go(t < 2 ? press(w, slot, true) : 0); const struck = w.p[1].st === S.AIRHIT && w.stop > 0; if (w.p[1].st !== S.THROWN && !struck) continue; const A = s.actors[0].s!.at, B = s.actors[1].s!.at; let tt = 0, at = 0; for (const [x, y, r] of TRUNK) { for (const [p, q, o] of TRUNK) tt = Math.max(tt, r * BULK[foe] + o * BULK[ch] - between(A[p], A[q], B[x], B[y])); for (const [p, q] of ARMS) at = Math.max(at, r * BULK[foe] - between(A[p], A[q], B[x], B[y])); } trunk.push(tt); arm.push(at); const ys = [B.pelvis[1], B.mid[1], B.chest[1], B.neck[1]]; low.push(Math.min(...ys)); high.push(Math.max(...ys)); }
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length; expect(trunk.length).toBeGreaterThan(20); expect(mean(trunk)).toBeLessThan(3); expect(Math.max(...trunk)).toBeLessThan(17); expect(mean(arm)).toBeLessThan(4); expect(Math.max(...arm)).toBeLessThan(14);
    expect(Math.max(...high)).toBeGreaterThan(150); expect(low.at(-1)).toBeLessThan(slot === "T" ? 24 : 72);
  });
});
test("試合を通して、首が折れず、画面が止まるあいだに足が滑らず、型の表が書き換わらない", () => {
  const book = JSON.stringify([BOOKS, FALLS, GRAND, HOISTS, LEAPS, SWAYS]); let bent = 0, all = 0, slid = 0, held = 0;
  for (const [a, b, seed] of [[0, 1, 3], [2, 3, 5]]) {
    const w = createWorld(a, b), s = new Dry(gpu, bodies, {} as Shelf), cpu = [createCpu(0, seed, STYLES[4]), createCpu(1, seed + 100, STYLES[4])]; s.reset(w, [0, 0]);
    for (let t = 0; t < 3600; t++) {
      const was = s.actors.map((k) => k.flesh.feet.s.map((q) => (q.mode === 0 ? q.x : null))), stop = w.stop > 1; step(w, cpu[0].next(w), cpu[1].next(w)); s.events(w, w.ev); s.advance(w); if (w.phase !== PHASE.FIGHT) continue;
      s.actors.forEach((k, i) => { const q = k.s!.at; all++; if (turn(less(q.chest, q.mid), less(q.head, q.neck)) > 72) bent++; if (stop && w.stop > 0) k.flesh.feet.s.forEach((v, j) => { const x = was[i][j]; if (x === null || v.mode !== 0) return; held++; if (Math.abs(v.x - x) > 0.01) slid++; }); });
    }
  }
  expect(all).toBeGreaterThan(8000); expect(bent / all).toBeLessThan(0.01); expect(held).toBeGreaterThan(400); expect(slid).toBe(0); expect(JSON.stringify([BOOKS, FALLS, GRAND, HOISTS, LEAPS, SWAYS])).toBe(book);
}, 60000);
test("燕尾は腰より前へ出ず、着地すると垂れる", () => {
  const nu = 4, nv = 8, rest = Array.from({ length: nu * nv }, (_, i) => [-13, 108 - Math.floor(i / nu) * 10, 3 + (i % nu) * 4]).flat(), tail: Node = { nu, nv, ring: false, rest, hold: Array.from({ length: nu }, () => [[0, 1]]), heft: 0.95, wide: 1.35 };
  const w = createWorld(3, 0), s = new Dry(gpu, CAST.map((_, i) => ({ skin: {}, nodes: i === 3 ? [tail] : [] }) as unknown as Cast3), {} as Shelf), rise: number[] = []; let ahead = 0, grounded = 0; w.phase = PHASE.FIGHT; w.p[0].x = STAGE.center - 300 * U; w.p[1].x = STAGE.center + 300 * U; w.rope = 620 * U; s.reset(w, [0, 0]);
  for (let t = 0; t < 110; t++) {
    step(w, t > 40 && t < 43 ? IN.U : 0, 0); s.events(w, w.ev); s.advance(w); const a = s.actors[0], P = a.s!.palette, l = Math.hypot(P[0], P[8]), p = a.wear.sheets[0].p; if (l > 0.8) for (let i = nu; i < nu * nv; i++) ahead = Math.max(ahead, ((p[i * 3] - p[(i % nu) * 3]) * P[0] + (p[i * 3 + 2] - p[(i % nu) * 3 + 2]) * P[8]) / l);
    const drop = p[1] - p[(nv - 1) * nu * 3 + 1]; if (w.p[0].st === S.AIR && w.p[0].vy < 0) rise.push(drop); if (w.p[0].st === S.FREE && t > 60 && ++grounded === 14) expect(drop).toBeGreaterThan(30);
  }
  expect(ahead).toBeLessThan(9); expect(Math.min(...rise)).toBeLessThan(22); expect(grounded).toBeGreaterThan(14);
});
test("鎖が体の中を通らない", () => {
  let inside = 0, all = 0; for (const [a, b, seed] of [[0, 1, 3], [2, 3, 5]]) {
    const w = createWorld(a, b), s = new Dry(gpu, bodies, {} as Shelf), cpu = [createCpu(0, seed, STYLES[4]), createCpu(1, seed + 100, STYLES[4])]; let line: P3[] = []; s.links = { reset() {}, coil() {}, run(p: P3[]) { if (p.length > 30) line = p; return 0; } } as unknown as Links; s.reset(w, [0, 0]);
    for (let t = 0; t < 900; t++) { step(w, cpu[0].next(w), cpu[1].next(w)); s.events(w, w.ev); s.advance(w); if (w.phase !== PHASE.FIGHT) continue; line = []; (s as unknown as { cable(w: World): void }).cable(w); line.slice(4, -4).forEach((p) => { all++; if (s.actors.some((k) => TRUNK.some(([x, y, r]) => r * BULK[k.ch] - between(k.s!.at[x], k.s!.at[y], p, p) > 3))) inside++; }); }
  }
  expect(all).toBeGreaterThan(20000); expect(inside / all).toBeLessThan(0.002);
}, 60000);
