import { describe, expect, it } from "vitest";
import { CAST, SLOTS } from "../src/sim/cast.ts";
import { IN } from "../src/sim/types.ts";
import { totalOf } from "../src/sim/world.ts";
import { observe } from "./lab.ts";
describe("技のデータと実際の動きが一致する", () => {
  for (const [c, cast] of CAST.entries()) for (const [i, slot] of SLOTS.entries()) {
    const m = cast.moves[i], bound = slot === "SP" || !!m.rope || slot === "4T"; if (slot === "jE") continue;
    it(`${cast.name} ${m.name} の発生・持続・全体`, () => {
      const far = observe(c, 1, slot, m.rope ? 80 : bound && slot !== "SP" ? 390 : 640, () => (slot === "SP" ? IN.U : 0), bound ? 0 : 1);
      expect(far.start).toBe(m.s); if (slot[0] === "j") { expect(far.active).toBeGreaterThan(0); return; } expect(far.active).toBe(m.a); expect(far.total).toBe(totalOf(m));
    });
    if (m.dmg === 0 || m.level === "throw" || slot[0] === "j") continue;
    const near = c === 2 && slot === "6C" ? 190 : m.rope ? m.box[0] + 120 : m.box[1] < 80 ? 62 : 78, rules = bound ? 0 : 1, guard = IN.R | (m.level === "low" ? IN.D : 0);
    it(`${cast.name} ${m.name} のガード時の有利`, () => { const g = observe(c, 1, slot, near, () => guard, rules); expect(g.blocked).toBe(true); expect(g.adv).toBe(m.onBlock); });
    if (!m.launch && !m.down && !m.blow) it(`${cast.name} ${m.name} のヒット時の有利`, () => { const g = observe(c, 1, slot, near, () => 0, rules); expect(g.blocked).toBe(false); expect(g.adv).toBe(m.onHit); });
  }
});
