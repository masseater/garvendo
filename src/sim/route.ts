import { CAST, SLOTS } from "./cast.ts";
import { IN, S, type Fighter, type Slot, type World } from "./types.ts";
import { cloneWorld, moveOf, step } from "./world.ts";
import { RULE, U } from "../tuning.ts";
export const KEYS: Record<Slot, [number, number]> = { "5A": [0, IN.A], "2A": [IN.D, IN.A], "5B": [0, IN.B], "2B": [IN.D, IN.B], "6B": [IN.R, IN.B], jA: [0, IN.A], jB: [0, IN.B], T: [0, IN.A | IN.B], "5C": [0, IN.C], "6C": [IN.R, IN.C], "2C": [IN.D, IN.C], "4C": [IN.L, IN.C], SP: [0, IN.C | IN.E], "5E": [0, IN.E], "6E": [IN.R, IN.E], "4E": [IN.L, IN.E], "2E": [IN.D, IN.E], jE: [0, IN.E], "4T": [IN.L, IN.A | IN.B] };
export const mirror = (v: number) => (v & ~3) | (v & 1 ? 2 : 0) | (v & 2 ? 1 : 0);
export const press = (w: World, slot: Slot, on: boolean, me = 0) => { const [d, b] = KEYS[slot], v = d | (on ? b : 0); return w.p[me].face > 0 ? v : mirror(v); };
export type Route = { w: World; path: string[]; keys: number[]; marks: number[]; hits: number; dmg: number; frames: number };
export const isHeld = (f: Fighter) => f.st === S.HIT || f.st === S.AIRHIT || f.st === S.THROWN;
export const rootOf = (w: World, me = 0): Route => ({ w, path: [], keys: [], marks: [], hits: w.p[me].combo, dmg: w.p[me].comboDmg, frames: 0 });
export const attempt = (r: Route, slot: Slot, lead: string, foe: (w: World) => number, alive: (w: World) => boolean, me = 0): Route | null => {
  const w = cloneWorld(r.w), keys: number[] = [], at = w.p[me].combo, reach = CAST[w.p[me].ch].moves[SLOTS.indexOf(slot)].box[1] + (lead === "c" ? 70 : 20), aid = lead.endsWith("+") ? (lead.slice(0, 2) as Slot) : null, last = lead === "c" || lead === "C" ? 130 : 90;
  let began = false, n = 0, k = 0, aided = false;
  for (; k < last; k++) {
    const p = w.p[me], q = w.p[1 - me], idle = p.st === S.FREE, on = k % 2 === 0, fwd = p.face > 0 ? IN.R : IN.L; let v: number;
    if (aid && moveOf(p)?.slot === aid) aided = true;
    if (began) v = 0;
    else if (aid && !aided) v = press(w, aid, on, me);
    else if (lead === "J" || lead === "j") v = p.y > 0 ? press(w, slot, on, me) : IN.U | (lead === "j" ? fwd : 0);
    else if (lead === "c" || lead === "C") v = idle && q.drag === 0 && Math.abs(q.x - p.x) < reach * U && (q.x - p.x) * q.vx <= 0 && q.y < 200 * U ? press(w, slot, on, me) : 0;
    else if (lead === "d" && (idle || n > 0)) { v = n === 0 || n === 2 ? fwd : n > 6 ? press(w, slot, on, me) : 0; n++; }
    else if (lead === "w" && idle && n < 6) { v = fwd; n++; }
    else v = press(w, slot, on, me);
    const mv = p.mv, t = p.t, other = foe(w); keys.push(v); if (me === 0) step(w, v, other); else step(w, other, v);
    const f = w.p[me]; if (!began && moveOf(f)?.slot === slot && (mv !== f.mv || f.t < t)) began = true;
    if (!alive(w)) return null; if (began && f.combo !== at && f.struck > 0 && w.stop === 0) break; if (began && f.st === S.FREE) { if (f.combo === at) return null; break; }
  }
  const f = w.p[me]; if (!began || f.combo <= at) return null;
  return { w, path: [...r.path, lead + slot], keys: [...r.keys, ...keys], marks: [...r.marks, r.keys.length + keys.length], hits: f.combo, dmg: f.comboDmg, frames: r.frames + k };
};
const DECK = "5E+2C 4T jjA 6E 2C 5C 5E+5A 5B jjB 5A 5E+6B 5E+5B 4E+5B c6E 6B 4E+5C 4C 4E+2B 5E+2A 2A 4E+6E 4E+2C 4E+6B 6C 2B 2E+5B 2E+2C 5E+6E c2C c5B 5E+5C JjA JjB SP".split(" ").map((s): [string, Slot] => [s.slice(0, -2), s.slice(-2) as Slot]);
export function* compose(w: World, me: number, roll: () => number, cap: number, ban: Slot[] = []): Generator<undefined, Route> {
  const deck = DECK.filter(([lead, s]) => !ban.includes(s) && !ban.includes(lead.slice(0, 2) as Slot) && roll() % 100 < 62), foe = (x: World) => (x.p[me].x > x.p[1 - me].x ? IN.L : IN.R) | IN.D, alive = (x: World) => isHeld(x.p[1 - me]), worth = (r: Route) => r.dmg + r.hits * 6 + new Set(r.path).size * 5;
  let beam = [rootOf(w, me)], best = beam[0];
  while (beam.length) {
    const next = new Map<string, Route>();
    for (const r of beam) for (const [lead, slot] of deck) {
      if (lead.endsWith("+") && slot !== "2C" && r.w.p[me].tugs + r.w.p[me].snaps > RULE.reins) continue;
      const e = attempt(r, slot, lead, foe, alive, me); yield undefined; if (!e || e.hits <= r.hits || e.hits > cap) continue;
      if (e.w.p[1 - me].hp === 0) return e;
      const p = e.w.p[me], q = e.w.p[1 - me], k = [e.hits, p.mv, q.st, Math.round((q.x - p.x) / 3000), Math.round(q.y / 4000), q.launched].join(), o = next.get(k); if (!o || worth(o) < worth(e)) next.set(k, e);
    }
    beam = [...next.values()].sort((a, b) => worth(b) - worth(a)).slice(0, 4); if (beam[0] && worth(beam[0]) > worth(best)) best = beam[0];
  }
  return best;
}
