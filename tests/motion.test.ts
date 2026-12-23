import { describe, expect, test } from "vitest";
import { CAST } from "../src/sim/cast.ts";
import { press } from "../src/sim/route.ts";
import { IN, PHASE, S, type Slot, type World } from "../src/sim/types.ts";
import { createWorld, moveOf, step } from "../src/sim/world.ts";
import { STAGE, U } from "../src/tuning.ts";
import { limbOf, pointOf } from "../src/view/limb.ts";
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
const NAMES = CAST.map((c, i) => [c.name, i] as const), BLOWS: Slot[] = ["5A", "2A", "5B", "2B", "6B"];
describe.each(NAMES)("%s の動き", (_, ch) => {
  test.each([["前", IN.R], ["後ろ", IN.L]])("%s歩きで、床に着いた足が滑らない", (_n, key) => {
    const { s, go } = open(ch, (ch + 1) % 4, key === IN.R ? 700 : 260), feet = s.actors[0].flesh.feet.s; let was = feet.map((q) => ({ x: q.x, mode: q.mode })), steps = 0;
    for (let t = 0; t < 110; t++) { go(key); feet.forEach((q, i) => { if (q.mode === 0 && was[i].mode === 0) expect(Math.abs(q.x - was[i].x)).toBeLessThan(0.01); if (q.mode === 1 && was[i].mode === 0) steps++; const an = i ? s.actors[0].s!.at.anF : s.actors[0].s!.at.anN; if (q.mode === 0) expect(Math.abs(an[0] - q.x)).toBeLessThan(18); }); was = feet.map((q) => ({ x: q.x, mode: q.mode })); }
    expect(steps).toBeGreaterThan(3);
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
