import { CAST } from "./cast.ts";
import { RULE, STAGE, U } from "../tuning.ts";
import { IN, PHASE, S, type Fighter, type World } from "./types.ts";
import { castOf, cloneWorld, lit, moveOf, project, step, superReady } from "./world.ts";

export type Rand = () => number;
export const random = (seed: number): Rand => {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
};
type Beat = { dir: number; btn: number; n: number; link: boolean };
const BTN: Record<string, number> = { A: IN.A, B: IN.B, C: IN.C, E: IN.E, T: IN.A | IN.B, S: IN.C | IN.E };
const parse = (s: string): Beat[] => s.split(" ").map((tok) => {
  const link = tok.startsWith(">"), m = /^>?(\d)([ABCETS]?)(?:\*(\d+))?$/.exec(tok);
  if (!m) throw new Error(tok);
  return { dir: Number(m[1]), btn: m[2] ? BTN[m[2]] : 0, n: Number(m[3] ?? 2), link };
});
const COMMON: Record<string, string> = {
  wait: "5*8", guard: "4*14", low: "1*14", fwd: "6*10", back: "4*9", dash: "6*2 5*2 6*2 5*8", backdash: "4*2 5*2 4*2 5*14",
  dashA: "6*2 5*2 6*2 5*5 5A 5*3 >5B 5*3 >5C 1*4", dashT: "6*2 5*2 6*2 5*6 5T 5*6", jumpB: "9*4 5*22 5B 5*12", jumpBlate: "9*4 5*28 5B 5*8", jumpA: "9*4 5*16 5A 5*10", hop: "7*4 5*20", rise: "8*4 5*18 5B 5*8",
  jab: "5A 5*3 >5B 5*3 >6C 1*4", jabThrow: "5A 5*11 5T 5*4", poke: "5B 5*3 >5C 1*4", poke2: "5B 1*6", sweep: "2B 1*8", lowjab: "2A 5*3 >2B 1*6", over: "6B 1*8", throw: "5T 1*6",
  c5: "5C 1*6", c6: "6C 1*6", c2: "2C 1*6", c4: "4C 1*6", sup: "5S 5*8", strB: ">5B 5*3 >5C 1*6", strC: ">6C 1*8", strT: "1*2 5T 1*6", gustL: "5E 1*8", gustF: "6E 1*8", gustB: "4E 1*8",
};
export const PLANS = Object.fromEntries(Object.entries(COMMON).map(([k, v]) => [k, parse(v)])) as Record<string, Beat[]>;
export const PLAN_NAMES = Object.keys(COMMON).filter((n) => !n.startsWith("str"));
const SYSTEM = new Set(["gustF", "gustB", "gustL"]);
const FOES = ["low", "low", "guard", "jab", "sweep", "poke", "c5", "fwd", "throw", "jumpB", "wait", "c2", "back", "c4", "dashA"];
const encode = (f: Fighter, dir: number, btn: number) => {
  const col = (dir - 1) % 3, row = Math.floor((dir - 1) / 3), r = f.face > 0;
  return (col === 2 ? (r ? IN.R : IN.L) : col === 0 ? (r ? IN.L : IN.R) : 0) | (row === 0 ? IN.D : row === 2 ? IN.U : 0) | btn;
};
export type Runner = { plan: Beat[]; i: number; t: number; wait: number; done: boolean };
export const runner = (plan: Beat[]): Runner => ({ plan, i: 0, t: 0, wait: 0, done: false });
export const play = (r: Runner, f: Fighter): number => {
  for (;;) {
    if (r.i >= r.plan.length) { r.done = true; return encode(f, 1, 0); }
    const b = r.plan[r.i];
    if (b.link && r.t === 0) {
      if (f.st !== S.ATK && f.st !== S.AIR) { r.done = true; return encode(f, 1, 0); }
      if (!f.contact) { if (++r.wait > 14) r.done = true; return encode(f, 5, 0); }
      r.wait = 0;
    }
    if (r.t < b.n) { r.t++; return encode(f, b.dir, r.t <= 2 ? b.btn : 0); }
    r.i++; r.t = 0;
  }
};
export type Habit = { situation: "blocked" | "wake" | "far" | "near" | "air" | "lead" | "lampBehind"; plan: string; rate: number };
export type Style = { name: string; note: string; delay: number; noise: number; depth: number; samples: number; think: number; guardMiss: number; habits: Habit[]; blind?: boolean; only?: string[]; ban?: string[]; learn?: boolean; wide?: number };
export const STYLES: Style[] = [
  { name: "見習い", note: "跳びたがる。落とせば勝てる", delay: 26, noise: 60, depth: 24, samples: 1, think: 20, guardMiss: 45, habits: [{ situation: "far", plan: "jumpB", rate: 34 }, { situation: "near", plan: "jab", rate: 30 }], ban: ["sup", "c2"] },
  { name: "荷揚げ", note: "ガードの後に必ず手を出す。攻めを一拍止めると当たる", delay: 23, noise: 34, depth: 30, samples: 1, think: 16, guardMiss: 26, habits: [{ situation: "blocked", plan: "jab", rate: 70 }, { situation: "near", plan: "throw", rate: 18 }] },
  { name: "夜番", note: "灯りを背負うと長い技を振る。影の先を下段で踏む", delay: 20, noise: 20, depth: 34, samples: 2, think: 13, guardMiss: 14, habits: [{ situation: "lampBehind", plan: "poke2", rate: 42 }, { situation: "far", plan: "gustB", rate: 16 }] },
  { name: "船頭", note: "起き上がりに昇り技を出す。起き攻めで待てば隙だらけ", delay: 17, noise: 8, depth: 40, samples: 4, wide: 20, think: 11, guardMiss: 7, habits: [{ situation: "wake", plan: "c2", rate: 58 }, { situation: "air", plan: "c2", rate: 40 }] },
  { name: "灯主", note: "よく出す手を覚えて返す。同じ手を続けない", delay: 15, noise: 3, depth: 46, samples: 7, wide: 99, think: 9, guardMiss: 2, habits: [{ situation: "lead", plan: "backdash", rate: 14 }], learn: true },
];
const threat = (w: World, me: Fighter, you: Fighter) => {
  if (!lit(w)) return 0;
  const m = CAST[me.ch].moves[2], dir = you.x >= me.x ? 1 : -1, y = (m.box[2] + m.box[3]) * 50;
  return Math.max(0, (project(w, me.x + dir * m.box[1] * U, y) - me.x) * dir) / U;
};
const value = (w: World, me: number, h0: number, g0: number, blind: boolean): number => {
  const f = w.p[me], o = w.p[1 - me], d = Math.abs(f.x - o.x) / U;
  let v = (g0 - o.hp) - (h0 - f.hp);
  if (w.phase === PHASE.KO) v += o.hp === 0 ? 300 : f.hp === 0 ? -300 : 0;
  if (o.st === S.DOWN || o.st === S.AIRHIT) v += 14; if (f.st === S.DOWN || f.st === S.AIRHIT) v -= 14;
  if (f.st === S.ATK) { const m = moveOf(f)!; if (!f.contact && f.t >= m.s) v -= 9; }
  const wall = Math.min(f.x - STAGE.left, STAGE.right - f.x) / U; if (wall < 90) v -= (90 - wall) / 7;
  const ideal = CAST[f.ch].moves[2].box[1] + 30; v -= Math.abs(d - ideal) * 0.02;
  if (!blind) { v += Math.max(-22, Math.min(22, (threat(w, f, o) - threat(w, o, f)) * 0.075)); if (superReady(w, f)) v += 4; if (superReady(w, o)) v -= 4; if (f.setT > 0) v += 15; }
  return v;
};
export const evaluate = (belief: World, me: number, plan: Beat[], foes: Beat[][], depth: number, blind: boolean): number => {
  let total = 0, worst = 1e9;
  for (const foe of foes) {
    const w = cloneWorld(belief); if (blind) w.rules |= 1;
    w.stop = 0; w.freeze = 0;
    const h0 = w.p[me].hp, g0 = w.p[1 - me].hp, a = runner(plan), b = runner(foe);
    for (let k = 0; k < depth; k++) { const mine = play(a, w.p[me]), other = play(b, w.p[1 - me]); if (me === 0) step(w, mine, other); else step(w, other, mine); }
    const v = value(w, me, h0, g0, blind); total += v; worst = Math.min(worst, v);
  }
  return (total / foes.length) * 0.85 + worst * 0.15;
};
export const situationOf = (w: World, me: number): Habit["situation"] | "mid" => {
  const f = w.p[me], o = w.p[1 - me], d = Math.abs(f.x - o.x) / U;
  if (f.st === S.BLOCK) return "blocked"; if (f.st === S.RISE || f.st === S.DOWN) return "wake"; if (o.y > 0 && d < 260) return "air";
  if (lit(w) && (w.lampX - f.x) * (o.x - f.x) < 0 && Math.abs(w.lampX - f.x) > 160 * U && d < 420) return "lampBehind";
  if (f.hp - o.hp > 300) return "lead"; if (d > 330) return "far"; if (d < 130) return "near"; return "mid";
};
export type Cpu = { next: (w: World) => number; last: () => string };
export const createCpu = (me: number, seed: number, style: Style): Cpu => {
  const r = random(seed), pct = () => r() % 100, seen: World[] = [];
  let run = runner(PLANS.wait), name = "wait", think = 0, foeSeen: string[] = [], lastFoe = -1, mark = 0, tried = ""; const memory: Record<string, number> = {};
  const names = (style.only ?? PLAN_NAMES).filter((n) => !(style.blind && SYSTEM.has(n)) && !style.ban?.includes(n));
  const choose = (w: World) => {
    const old = seen[0], belief = cloneWorld(w); belief.p[1 - me] = { ...old.p[1 - me] };
    belief.p[1 - me].hp = w.p[1 - me].hp;
    const sit = situationOf(belief, me);
    if (!style.only) for (const h of style.habits) if (h.situation === sit && pct() < h.rate) return h.plan;
    const foes: Beat[][] = [];
    const om = moveOf(old.p[1 - me]), chasing = !!om?.chain && old.p[1 - me].st === S.ATK && old.p[1 - me].contact > 0;
    for (let i = 0; i < style.samples; i++) foes.push(chasing && i % 2 === 0 ? PLANS[["strB", "strC", "strT"][(i >> 1) % 3]] : PLANS[style.learn && foeSeen.length > 6 && pct() < 65 ? foeSeen[r() % foeSeen.length] : FOES[r() % FOES.length]]);
    const pool = style.only ? names : [...new Set(["low", "guard", ...(style.wide ?? 13) >= names.length ? names : Array.from({ length: style.wide ?? 13 }, () => names[r() % names.length])])];
    let best = names[0], bv = -1e9;
    for (const n of pool) {
      if (n === "sup" && !superReady(w, w.p[me])) continue;
      const v = evaluate(belief, me, PLANS[n], foes, style.depth, style.blind ?? false) + (pct() / 100) * style.noise + (style.learn ? (memory[n] ?? 0) * 0.55 : 0);
      if (v > bv) { bv = v; best = n; }
    }
    if ((best === "guard" || best === "low") && pct() < style.guardMiss) best = best === "low" ? "guard" : "wait";
    return best;
  };
  return {
    last: () => name,
    next: (w) => {
      if (w.phase !== PHASE.FIGHT) { seen.length = 0; tried = ""; return 0; }
      if (w.stop === 0 && w.freeze === 0) { seen.push(cloneWorld(w)); if (seen.length > style.delay) seen.shift(); } else if (seen.length === 0) seen.push(cloneWorld(w));
      const f = w.p[me], om = moveOf(seen[0].p[1 - me]);
      if (style.learn && om && seen[0].p[1 - me].mv !== lastFoe) { const map: Record<string, string> = { "5A": "jab", "2A": "lowjab", "5B": "poke", "2B": "sweep", "6B": "over", T: "throw", jB: "jumpB", jA: "jumpA", "5C": "c5", "6C": "c6", "2C": "c2", "4C": "c4", SP: "sup", "5E": "gustL", "6E": "gustF", "4E": "gustB" }; foeSeen.push(map[om.slot]); if (foeSeen.length > 40) foeSeen = foeSeen.slice(-40); }
      lastFoe = seen[0].p[1 - me].mv;
      think--;
      const ready = f.st === S.FREE || f.st === S.BLOCK || f.st === S.RISE;
      if (ready && w.stop === 0 && (run.done || (think <= 0 && (name === "wait" || name === "guard" || name === "low" || name === "fwd" || name === "back")))) { const worth = w.p[me].hp - w.p[1 - me].hp; if (style.learn && tried) for (const k of Object.keys(memory)) if (k !== tried) memory[k] *= 0.985; if (style.learn && tried) memory[tried] = (memory[tried] ?? 0) * 0.72 + Math.max(-90, Math.min(90, worth - mark)) * 0.28; name = choose(w); mark = worth; tried = name; run = runner(PLANS[name]); think = style.think + (r() % 5); }
      return play(run, f);
    },
  };
};
export const maxHp = (f: Fighter) => castOf(f).hp;
export const lowHp = (f: Fighter) => f.hp * 100 < castOf(f).hp * 35;
export const RULES = RULE;
