import { PHASE, S, type World } from "../sim/types.ts";
import { flung, moveOf } from "../sim/world.ts";
import { H, HANDS, SPAN, type Hand, type Shape } from "./hand.ts";
import { holding } from "./motion.ts";
type Pair = readonly [Shape, Shape];
type Plan = readonly [readonly Shape[], readonly Shape[]];
const plan = (s: string): Plan => { const [near, far = near] = s.split(" | ").map((q) => { const w = q.split(" ") as Shape[]; return w.length === 1 ? [w[0], w[0], w[0]] : w; }); return [near, far]; };
const HAUL = { "5E": "fist | grip", "2E": "fist | grip", "4E": "fist | grip", "4T": "grip", jE: "fist | grip", "6E": "reach fist fist | grip" };
const MOVES: Record<string, Plan>[] = [
  { "5C": "grip | grip splay reach", "6C": "grip | grip reach grip", "2C": "grip | grip splay reach", "2B": "grip | grip grip reach", T: "grip | reach grip grip", "6B": "grip | reach grip grip", jB: "grip | reach grip grip" },
  { "5A": "fist | claw palm paw", "2A": "claw claw paw | paw", "5B": "fist | reach claw paw", "2B": "claw splay paw | fist", "6B": "fist fist paw", jA: "fist", jB: "splay splay paw", T: "reach grip grip", "5C": "claw palm paw", "6C": "reach grip grip", "2C": "fist", "4C": "fist", SP: "reach grip fist" },
  { "5A": "light fist light | fist", "2A": "fist | splay", "5B": "fist splay light | fist", "2B": "splay | plant", "6B": "fist splay light | splay", jA: "splay claw light", jB: "claw claw light | splay", T: "reach grip grip", "5C": "fist splay splay | fist", "6C": "splay reach reach", "2C": "fist splay splay | fist", "4C": "grip", SP: "claw fist fist" },
  { "5A": "flick point calm | calm", "2A": "blade blade calm | calm", "5B": "blade blade calm | fist", "2B": "claw claw calm | splay", "6B": "fist fist calm", jA: "blade | calm", jB: "reach", T: "reach grip grip", "5C": "fist fist calm | reach", "6C": "reach", "2C": "reach grip grip", "4C": "splay grip grip | grip", SP: "splay grip grip" },
].map((q) => Object.fromEntries(Object.entries({ ...HAUL, ...q }).map(([k, v]) => [k, plan(v)])));
const CALM: Pair[] = [["grip", "paw"], ["paw", "paw"], ["light", "light"], ["calm", "calm"]], WARD: Pair[] = [["grip", "palm"], ["fist", "fist"], ["fist", "fist"], ["blade", "blade"]], RUN: Pair[] = [["grip", "fist"], ["fist", "claw"], ["blade", "blade"], ["calm", "calm"]], ALOFT: Pair[] = [["grip", "reach"], ["paw", "paw"], ["splay", "splay"], ["calm", "splay"]], PROUD: Pair[] = [["grip", "fist"], ["fist", "fist"], ["light", "point"], ["calm", "blade"]], CHARGE: Pair[] = [["grip", "claw"], ["claw", "claw"], ["claw", "claw"], ["splay", "splay"]];
const shapes = (w: World, i: number, on: boolean, chained: boolean): Pair => {
  const f = w.p[i], o = w.p[1 - i], ch = f.ch, far = (p: Pair): Pair => [ch === 0 ? "grip" : p[0], ch === 0 && on ? "grip" : chained ? "grip" : p[1]];
  if ((w.phase === PHASE.KO && w.phaseT > 75) || w.phase === PHASE.END) return far(f.hp > 0 ? (o.hp <= 0 || f.hp >= o.hp ? PROUD[ch] : ["slack", "slack"]) : ["slack", "slack"]);
  switch (f.st) {
    case S.DASH: return far(RUN[ch]); case S.REEL: return [ch === 0 ? "grip" : "fist", "grip"]; case S.BACKDASH: return far(["reach", "reach"]); case S.PREJUMP: case S.LAND: return far(["fist", "fist"]); case S.BLOCK: return far(WARD[ch]);
    case S.HIT: return far(f.t < 8 ? ["splay", "splay"] : f.stun - f.t > 8 ? ["slack", "slack"] : CALM[ch]); case S.AIRHIT: return far(flung(f) || f.drag > 0 ? ["claw", "splay"] : f.t < 9 ? ["splay", "splay"] : ["slack", "slack"]); case S.THROWN: return far(["claw", "claw"]);
    case S.DOWN: return far(["slack", "slack"]); case S.KO: return far(["slack", "slack"]); case S.RISE: return far(f.t < 18 ? ["plant", "plant"] : ["fist", "fist"]); default: break;
  }
  const m = moveOf(f); if (m && (f.st === S.ATK || f.st === S.AIR)) { if (holding(w, i) || f.grab) return far(["grip", "grip"]); if (m.slot === "SP" && f.t < m.s) return far(CHARGE[ch]); const p = MOVES[ch][m.slot], n = f.t < m.s - Math.min(5, m.s * 0.5) ? 0 : f.t < m.s + m.a + 3 ? 1 : 2; if (p) return far([p[0][n], p[1][n]]); }
  if (f.st === S.AIR) return far(ALOFT[ch]); if (f.guard && !f.crouch) return far(WARD[ch]); return far(CALM[ch]);
};
const PACE = [0.86, 0.86, 0.86, 0.94, 0.94, 0.94, 1.04, 1.04, 1.04, 1.16, 1.16, 1.16, 0.8, 0.8, 0.86, 0.9, 0.8, 0.72, 0.72, 0.62], FIDGET = [{ every: 260, len: 50, by: 22 }, { every: 210, len: 80, by: 46 }, { every: 96, len: 40, by: 26 }, { every: 340, len: 90, by: 14 }];
export type Lag = readonly [number, number, number, number];
export class Grasp {
  x: [number[], number[]]; v: [number[], number[]] = [Array.from({ length: SPAN }, () => 0), Array.from({ length: SPAN }, () => 0)]; ch: number; lag: number[] = [0, 0, 0, 0];
  constructor(ch: number) { this.ch = ch; this.x = [[...HANDS[CALM[ch][0]]], [...HANDS[CALM[ch][1]]]]; }
  jolt(wt: number) { const k = [0.3, 0.5, 0.75, 0.9][wt]; for (const n of [0, 1] as const) { if (this.ch === 0 && n === 0) continue; for (let c = 0; c < SPAN; c++) { this.x[n][c] += (HANDS.splay[c] - this.x[n][c]) * k; this.v[n][c] = 0; } } }
  step(w: World, i: number, o: { on: boolean; chained: boolean; clock: number; hold: boolean; bite: number; lag: Lag; easy: boolean }) {
    if (o.hold) return; const want = shapes(w, i, o.on, o.chained), f = w.p[i], m = moveOf(f), quick = m && f.st === S.ATK ? (f.t < m.s + m.a ? 1.4 : 0.95) : f.st === S.DOWN || f.st === S.AIRHIT ? 0.55 : 0.72, F = FIDGET[this.ch], u = ((o.clock + i * 71) % F.every) / F.len, tic = o.easy && u < 1 ? Math.sin(Math.PI * u) * F.by : 0;
    for (const n of [0, 1] as const) { const t = HANDS[want[n]], held = want[n] === "grip"; for (let c = 0; c < SPAN; c++) { let to: number = t[c]; if (tic && !held && c < 12 && (this.ch !== 2 || n === 1)) to += tic * (this.ch === 2 ? Math.max(0, Math.sin(u * 9 - (c / 3 | 0) * 0.9)) : 1) * (c % 3 === 0 ? 0.7 : 1); const y = PACE[c] * quick * 0.8, e = this.x[n][c] - to, j = this.v[n][c] + e * y, q = Math.exp(-y); this.x[n][c] = to + (e + j) * q; this.v[n][c] = (this.v[n][c] - j * y) * q; } }
    const loose = 1 - o.bite, gain = f.st === S.AIRHIT || f.st === S.DOWN || f.st === S.THROWN || f.st === S.HIT ? 3.4 : m ? 2.2 : 1.6; for (let c = 0; c < 4; c++) { const to = Math.max(-46, Math.min(46, o.lag[c] * gain * loose)); this.lag[c] += (to - this.lag[c]) * 0.5; }
  }
  hands(): readonly [Hand, Hand] { return [0, 1].map((n) => { const q = this.x[n].slice(); q[H.wrist] = Math.max(-78, Math.min(72, q[H.wrist] + this.lag[n * 2])); q[H.cock] += Math.max(-24, Math.min(24, this.lag[n * 2 + 1] * 0.6)); return q; }) as unknown as readonly [Hand, Hand]; }
}
