import { CAST, SLOTS } from "../src/sim/cast.ts";
import { IN, PHASE, S, type Slot, type World } from "../src/sim/types.ts";
import { cloneWorld, createWorld, moveOf, step } from "../src/sim/world.ts";
import { ROPE, STAGE, U } from "../src/tuning.ts";
export const KEYS: Record<Slot, [number, number]> = { "5A": [0, IN.A], "2A": [IN.D, IN.A], "5B": [0, IN.B], "2B": [IN.D, IN.B], "6B": [IN.R, IN.B], jA: [0, IN.A], jB: [0, IN.B], T: [0, IN.A | IN.B], "5C": [0, IN.C], "6C": [IN.R, IN.C], "2C": [IN.D, IN.C], "4C": [IN.L, IN.C], SP: [0, IN.C | IN.E], "5E": [0, IN.E], "6E": [IN.R, IN.E], "4E": [IN.L, IN.E], "2E": [IN.D, IN.E], jE: [0, IN.E], "4T": [IN.L, IN.A | IN.B] };
export const arena = (a: number, b: number, gap: number, len = 400, rules = 0): World => { const w = createWorld(a, b, rules); w.phase = PHASE.FIGHT; w.p[0].x = STAGE.center - 100 * U; w.p[1].x = w.p[0].x + gap * U; w.rope = len * U; if (len !== 400) w.pin = 9999; for (const p of w.p) p.hp = 30000; return w; };
export const mirror = (v: number) => (v & ~3) | (v & 1 ? 2 : 0) | (v & 2 ? 1 : 0);
export const press = (w: World, slot: Slot, on: boolean) => { const [d, b] = KEYS[slot], v = d | (on ? b : 0); return w.p[0].face > 0 ? v : mirror(v); };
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
export type Route = { w: World; path: string[]; hits: number; dmg: number; frames: number };
const moves = SLOTS.filter((s) => !["5E", "4E", "2E", "jE"].includes(s));
export const extend = (r: Route, foeHold: (w: World) => number, alive: (w: World) => boolean): Route[] => {
  const out: Route[] = [];
  for (const slot of moves) for (const lead of slot[0] === "j" ? (r.hits ? ["j", "J"] : ["j"]) : r.hits ? ["", "w", "d", "c", "C", "2E+", "5E+", "4E+"] : ["", "w", "d"]) {
    const w = cloneWorld(r.w); let began = false, ok = true, n = 0, k = 0, tugged = false; const f0 = w.p[0], n0 = f0.combo, run = f0.blockRun; void run;
    for (; k < (lead === "c" || lead === "C" ? 130 : 90) && ok; k++) {
      const p = w.p[0], free = p.st === S.FREE, on = k % 2 === 0; let v = 0; if (lead.endsWith("+") && moveOf(p)?.slot === lead.slice(0, 2)) tugged = true;
      if (!began && lead.endsWith("+") && !tugged) v = press(w, lead.slice(0, 2) as Slot, on);
      else if (!began) { if (lead === "J") v = p.y > 0 ? press(w, slot, on) : IN.U; else if (lead === "j") v = p.y > 0 ? press(w, slot, on) : IN.U | (p.face > 0 ? IN.R : IN.L); else if (lead === "c" || lead === "C") { const q = w.p[1], reach = CAST[p.ch].moves[SLOTS.indexOf(slot)].box[1] + (lead === "c" ? 70 : 20), near = Math.abs(q.x - p.x) < reach * U && (q.x - p.x) * q.vx <= 0 && q.y < 200 * U; v = free && near && q.drag === 0 ? press(w, slot, on) : 0; } else if (lead === "d" && (free || n > 0)) { const f = p.face > 0 ? IN.R : IN.L; v = n === 0 ? f : n === 1 ? 0 : n === 2 ? f : n > 6 ? press(w, slot, on) : 0; n++; } else if (lead === "w" && free && n < 6) { v = p.face > 0 ? IN.R : IN.L; n++; } else v = press(w, slot, on); }
      const mv0 = p.mv, t0 = p.t; step(w, v, foeHold(w)); const m = moveOf(w.p[0]); if (!began && m?.slot === slot && (mv0 !== w.p[0].mv || w.p[0].t < t0)) began = true;
      if (!alive(w)) ok = false; if (began && w.p[0].struck > 0 && w.p[0].combo !== n0 && w.stop === 0) break; if (began && w.p[0].st === S.FREE) { ok = w.p[0].combo !== n0; break; }
    }
    if (ok && began && w.p[0].combo > n0) out.push({ w, path: [...r.path, lead + slot], hits: w.p[0].combo, dmg: w.p[0].comboDmg, frames: r.frames + k });
  }
  return out;
};
export const NAMES = CAST.map((c) => c.name);
