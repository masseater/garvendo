import { CAST, SLOTS } from "../src/sim/cast.ts";
import { press } from "../src/sim/route.ts";
import { PHASE, S, type Slot, type World } from "../src/sim/types.ts";
import { createWorld, moveOf, step } from "../src/sim/world.ts";
import { ROPE, STAGE, U } from "../src/tuning.ts";
export { press };
export const arena = (a: number, b: number, gap: number, len = 400, rules = 0): World => { const w = createWorld(a, b, rules); w.phase = PHASE.FIGHT; w.p[0].x = STAGE.center - 100 * U; w.p[1].x = w.p[0].x + gap * U; w.rope = len * U; if (len !== 400) w.pin = 9999; for (const p of w.p) p.hp = 30000; return w; };
export type Seen = { start: number; active: number; total: number; adv: number | null; blocked: boolean };
export const observe = (a: number, b: number, slot: Slot, gap: number, foe: (w: World) => number, rules = 1): Seen => {
  const w = arena(a, b, gap, 400, rules), i = SLOTS.indexOf(slot), out: Seen = { start: 0, active: 0, total: 0, adv: null, blocked: false }; let mine = 0, his = 0, t = 0, touched = 0;
  if (slot[0] === "j") { w.p[0].st = S.AIR; w.p[0].y = 150 * U; w.p[0].vy = 0; }
  if (slot === "SP") w.hot = ROPE.hotMax;
  step(w, press(w, slot, true), foe(w)); for (let k = 0; k < 200; k++) {
    const p = w.p[0], q = w.p[1], m = moveOf(p);
    if (p.mv === i && m && (p.st === S.ATK || p.st === S.AIR)) { if (w.stop === 0 || p.t !== t) { if (p.t !== t) { t = p.t; if (t >= m.s && t < m.s + m.a) { if (!out.start) out.start = t; out.active++; } out.total = t; } } }
    for (const e of w.ev) if (e.who === 0 && (e.k === "hit" || e.k === "block")) { touched = 1; out.blocked = e.k === "block"; }
    if (w.stop === 0 && w.freeze === 0 && touched) { touched++; if (!mine && p.st === S.FREE) mine = touched; if (!his && q.st === S.FREE) his = touched; if (mine && his) break; }
    if (!touched && p.st === S.FREE && k > 3) break; step(w, 0, foe(w));
  }
  if (mine && his) out.adv = his - mine; return out;
};
export const NAMES = CAST.map((c) => c.name);
