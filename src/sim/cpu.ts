import { CAST, slotIndex } from "./cast.ts";
import { ROPE, RULE, STAGE, U } from "../tuning.ts";
import { IN, PHASE, S, type Fighter, type Slot, type World } from "./types.ts";
import { compose, isHeld, type Route } from "./route.ts";
import { castOf, cloneWorld, fallOf, moveOf, planted, step, superReady, tied, totalOf } from "./world.ts";

export type Rand = () => number;
export const random = (seed: number): Rand => {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
};
type Beat = { dir: number; btn: number; n: number; link: boolean; sure?: boolean; until?: boolean; fly?: boolean; snare?: boolean; reach?: number; feet?: readonly number[] };
const BTN: Record<string, number> = { A: IN.A, B: IN.B, C: IN.C, E: IN.E, T: IN.A | IN.B, S: IN.C | IN.E };
export const parse = (s: string): Beat[] => s.split(" ").map((tok) => {
  if (tok === "~") return { dir: 1, btn: 0, n: 30, link: false, until: true };
  if (tok === "^") return { dir: 5, btn: 0, n: 15, link: false, fly: true };
  if (tok === "=") return { dir: 1, btn: IN.E, n: 30, link: false, until: true };
  const sure = tok.startsWith("!"), link = sure || tok.startsWith(">"), m = /^[>!]?(\d)([ABCETS]?)(?:\*(\d+))?$/.exec(tok);
  if (!m) throw new Error(tok);
  return { dir: Number(m[1]), btn: m[2] ? BTN[m[2]] : 0, n: Number(m[3] ?? 2), link, sure };
});
const LIFT = "!9 5*4 5A !5A !5B 5*16", SUPER = parse("5S 5*8");
export const PICK = [
  ["5A 5*3 !5B 5*3 !5C ^", "5A 5*3 !5B 5*3 !5E ^", `2C ${LIFT}`, `5B 5*3 !2C ${LIFT}`, "5B 5*3 !5E ^", "5A 5*3 !5B 5*3 !6C 1*4"],
  ["5B 5*3 !5C ^", "5B 5*3 !5E ^", "5B 5*3 !4C ^", "5C ^", "2B 1*4"],
  ["5A 5*3 !5B 5*3 !5C ^", "5A 5*3 !5B 5*3 !5E ^", `2C ${LIFT}`, "5B 5*3 !5E ^", `5B 5*3 !2C ${LIFT}`, "9*4 5*4 5A !5B 5*10"],
  [`2C ${LIFT}`, "5A 5*3 !5B 5*3 !5E ^", "5B 5*3 !4C ^", "5B 5*3 !5E ^", "5A 5*3 !5B 5*3 !4C ^"],
].map((q) => q.map(parse));
const MELEE = CAST.map((c) => Object.fromEntries(c.moves.filter((m) => /^[256][AB]$|^T$/.test(m.slot)).map((m) => [m.slot === "T" ? "5T" : m.slot, (m.box[1] + 64 + (m.go ? m.go.reduce((s, g) => s + ((g[1] - g[0]) * g[2]) / U, 0) : 0)) * U])));
const meleeOf = (ch: number, b: Beat): number => (b.link ? 1e9 : (MELEE[ch][`${b.dir === 1 || b.dir === 3 ? 2 : b.dir === 4 ? 5 : b.dir}${b.btn === BTN.T ? "T" : b.btn === IN.A ? "A" : b.btn === IN.B ? "B" : ""}`] ?? 1e9));
const NEAR = [196, CAST[1].moves[2].box[1] + 70, 154, 176];
const AIR = "!9 5*4 5A !5A !5B 5*16", AIM = [["5A 5*3 >2A 5*3 >5B 5*3", "2A 5*3 >5B 5*3", `!2C ${AIR}`], ["5A 5*3 >2A 5*3 >5B 5*3", "2A 5*3 >5B 5*3", "!6B 5*3 !5C 1*4"], ["5A 5*3 >5B 5*3", "2A 5*3 >5B 5*3", `!6B 5*3 !2C ${AIR}`], ["5A 5*3 >2A 5*3 >5B 5*3", "2A 5*3 >5B 5*3", `!2C ${AIR}`]];
const common = (ch: number): Record<string, string> => { const [FULL, LOW, END] = AIM[ch]; return {
  wait: "5*8", guard: "4*14", low: "1*14", fwd: "6*10", back: "4*9", dash: "6*2 5*2 6*2 5*8", backdash: "4*2 5*2 4*2 5*14", prowl: "6*18 4*8", stalk: "6*26", drift: "4*17 6*7", edge: "4*8 6*13",
  dashA: `6*2 5*2 6*2 5*5 ${FULL} ${END}`, dashT: "6*2 5*2 6*2 5*6 5T 5*6", jumpB: "9*4 5*22 5B 5*12", jumpBlate: "9*4 5*28 5B 5*8", jumpA: "9*4 5*16 5A 5*10", hop: "7*4 5*20", rise: "8*4 5*18 5B 5*8",
  jab: `${FULL} >6C 1*4`, jabThrow: "5A 5*11 5T 5*4", poke: "5B 5*3 >5C 1*4", pokeUp: `5B 5*3 ${ch === 1 ? END : `!6B 5*3 !2C ${AIR}`}`, lowUp: `${LOW} ${END}`, jumpLong: `9*4 5*22 5B 5*9 ${FULL} ${END}`, jabUp: `${FULL} ${END}`, jabPull: `${FULL} !6B 5*3 !4C 1*4`, pokePull: "5B 5*3 >4C 1*4", poke2: "5B 1*6", sweep: "2B 1*8", lowjab: "2A 5*3 >2B 1*6", overLong: `6B 5*3 ${ch === 1 ? "!5C 1*4" : `!2C ${AIR}`}`, over: "6B 1*8", throw: "5T 1*6",
  backJab: `1*12 ${FULL} ${END}`, backThrow: "1*13 5T 5*4", afterJab: `~ ${FULL} ${END}`, afterPoke: "~ 5B 5*3 !5C 1*4", afterRise: ch === 1 ? "~ 2C 1*4" : `~ 2C ${AIR}`, afterWave: "~ 2E 1*3", yieldGuard: "= 1*4", yieldJab: `= ${FULL} ${END}`, yieldPoke: "= 5B 5*3 !5C 1*4", jabOver: "5A 5*3 >6B 1*8", pokeTug: `5B 5*3 >5E ^ ${FULL} ${END}`, jabTug: `${FULL} >5E ^ ${FULL} ${END}`, pokeReel: "5B 5*3 >4E 1*4", pokeWave: `5B 5*3 >2E 5*18 5E ^ ${FULL} ${END}`, sweepTug: `2B 5*8 5E ^ ${FULL} ${END}`,
  pokeSnap: ch === 3 ? `5B 5*3 >4C 5*24 5E ^ ${FULL} ${END}` : `5B 5*3 !5C 5*${[28, 27, 25][ch]} 5E ^ ${FULL} ${END}`, jabSnap: ch === 3 ? `${FULL} !6B 5*3 !4C 5*24 5E ^ ${FULL} ${END}` : `${FULL} !5C 5*${[28, 27, 25][ch]} 5E ^ ${FULL} ${END}`, snapLift: ch === 1 ? `5B 5*3 !5C 5*27 5A 5*3 >5B 5*3 !5C 1*4` : `5B 5*3 !5C 5*24 2C ${AIR}`,
  c5: "5C 1*6", c6: "6C 1*6", c2: ch === 1 ? "2C 1*6" : `2C ${AIR}`, c4: "4C 1*6", sup: "5S 5*8", strB: ">5B 5*3 >5C 1*6", strC: ">6C 1*8", strT: "1*2 5T 1*6", tug: `5E ^ ${FULL} ${END}`, tugThrow: "5E 5*17 5T 1*4", tugGuard: "5E 1*24", lateTug: `1*10 5E ^ ${FULL} ${END}`, lash: "6E 1*6", lashTug: `6E 5*3 !5E ^ ${FULL} ${END}`, dashLash: "6*2 5*2 6*8 6E 1*6", backLash: "4*2 5*2 4*2 5*20 6E 1*6", airTug: `9*4 5*12 5E 5*9 5B 5*9 ${FULL} ${END}`, airTugLate: "8*4 5*20 5E 5*8 5A 5*6", whirl: "4T 5*8", jabWhirl: `${FULL} !4T 5*66 5E ^`, pokeWhirl: "5B 5*3 !4T 5*66 5E ^", lashDash: `6E 5*10 6*2 5*2 6*2 5*6 ${FULL} ${END}`, dashWhirl: "6*2 5*2 6*2 5*6 4T 5*40", wave: "2E 1*10", waveTug: `2E 5*26 5E ^ ${FULL} ${END}`, reel: "4E 1*8", reelJab: `4E 5*15 ${FULL} ${END}`, strain: "4*30 5S 5*6", strHaul: "5E 5*24 6*2 5*2 6*2 5*12",
}; };
const FULL = "5A 5*3 >2A 5*3 >5B 5*3", SIGNATURE: Record<string, string>[] = [
  { ropeTug: `4C 5*3 >5E ^ ${FULL} !2C ${AIR}`, ropeWave: "4C 1*20 2E 1*4" },
  { pinGrab: "2C 5*28 6*4 6C 1*4", pinSlam: "2C 5*31 5B 5*3 !5E ^ 5A 5*3 >5B 5*3 !6B 5*3 !5C 1*4", pinCharge: "2C 5*26 4C 1*4" },
  { rideJab: `4C 5*22 5A 5*3 >5B 5*3 !6B 5*3 !2C ${AIR}`, rideThrow: "4C 5*26 5T 1*4", tugDive: "5E 5*18 5B 5*16 5A 5*3 >5B 5*3 >6C 1*4" },
  { zipJab: `6C 5*13 ${FULL} !2C ${AIR}`, zipThrow: "6C 5*14 5T 1*4", pegTug: `5C 5*16 5E ^ ${FULL} !2C ${AIR}`, pegGuard: "5C 1*10" },
];
export const OWNER: Record<string, number> = Object.fromEntries(SIGNATURE.flatMap((s, ch) => Object.keys(s).map((n) => [n, ch])));
const BOOK = CAST.map((_, ch) => Object.fromEntries(Object.entries(Object.assign({}, common(ch), ...SIGNATURE) as Record<string, string>).map(([k, v]) => [k, parse(v)])) as Record<string, Beat[]>);
export const PLANS = BOOK[0], planOf = (ch: number, n: string) => BOOK[ch][n];
export const PLAN_NAMES = Object.keys(PLANS).filter((n) => !n.startsWith("str"));
const SYSTEM = new Set(["lash", "lashTug", "dashLash", "backLash", "airTug", "airTugLate", "whirl", "dashWhirl", "jabWhirl", "pokeWhirl", "lashDash", "afterWave", "yieldGuard", "yieldJab", "yieldPoke", "pokeTug", "jabTug", "pokeReel", "pokeWave", "sweepTug", "tug", "tugThrow", "tugGuard", "lateTug", "wave", "waveTug", "reel", "reelJab", "strain", "sup", "pokeSnap", "jabSnap", "ropeTug", "ropeWave", "tugDive", "pegTug", "pegGuard"]);
const FOES = ["low", "low", "guard", "jab", "sweep", "poke", "c5", "fwd", "throw", "jumpB", "wait", "c2", "back", "c4", "dashA", "tug", "wave", "tug", "lash", "lash", "airTug", "yieldPoke", "yieldPoke"];
const STEP = 10, DANCES: readonly (readonly number[])[] = [[4, 6, 4], [4, 4, 6], [6, 4, 1], [4, 1, 4], [1, 4, 6]], dancing = (plan: Beat[], n: number): Beat[] => (plan[0]?.until ? [{ ...plan[0], feet: DANCES[n % DANCES.length] }, ...plan.slice(1)] : plan);
const encode = (f: Fighter, dir: number, btn: number) => {
  const col = (dir - 1) % 3, row = Math.floor((dir - 1) / 3), r = f.face > 0;
  return (col === 2 ? (r ? IN.R : IN.L) : col === 0 ? (r ? IN.L : IN.R) : 0) | (row === 0 ? IN.D : row === 2 ? IN.U : 0) | btn;
};
const exposed = (o: Fighter): boolean => { const m = moveOf(o); return o.y > 0 || (!planted(o) && o.t >= 6 && (!m || o.contact > 0 || o.t < m.s - 12 || o.t >= m.s + m.a)); };
export type Runner = { plan: Beat[]; i: number; t: number; wait: number; done: boolean };
export const runner = (plan: Beat[]): Runner => ({ plan, i: 0, t: 0, wait: 0, done: false });
export const play = (r: Runner, f: Fighter, held = false, o?: Fighter, ready = false): number => {
  if (held) return encode(f, r.i < r.plan.length ? r.plan[r.i].dir : 1, 0);
  for (;;) {
    if (r.i >= r.plan.length) { r.done = true; return encode(f, 1, 0); }
    const b = r.plan[r.i];
    if (b.link && r.t === 0) {
      if (f.st !== S.ATK && f.st !== S.AIR) { r.done = true; return encode(f, 1, 0); }
      if (!f.contact) { if (++r.wait > 14) r.done = true; return encode(f, 5, 0); }
      if (b.sure && f.contact !== 2) { r.done = true; return encode(f, 1, 0); }
      r.wait = 0;
    }
    if (b.fly && o && o.st === S.AIRHIT && r.t > 2) {
      const d = Math.abs(o.x - f.x), back = o.drag === 0 && (o.x - f.x) * o.vx < 0;
      if (r.wait++ > 90) { r.done = true; return encode(f, 1, 0); }
      if (!back || d > NEAR[f.ch] * U || o.y + o.vy * 6 > (f.ch !== 1 ? 230 : 190) * U) return encode(f, back && d > 260 * U ? 6 : 5, 0);
      r.plan = ready && f.ch !== 1 ? SUPER : PICK[f.ch][(o.hp + f.hp * 3 + f.combo) % PICK[f.ch].length]; r.i = 0; r.t = 0; r.wait = 0; continue;
    }
    if (b.snare && o && exposed(o)) { r.i++; r.t = 0; continue; }
    if (b.reach && o && Math.abs(o.x - f.x) <= b.reach) { r.i++; r.t = 0; continue; }
    if (b.until && r.t > 0) { if (f.st === S.BLOCK) r.wait = 1; else if (r.wait) { r.wait = 0; r.i++; r.t = 0; continue; } }
    if (r.t === 0 && b.btn && !b.until && o && f.y === 0 && Math.abs(o.x - f.x) > meleeOf(f.ch, b) + (o.st === S.AIRHIT ? 60 * U : 0)) { r.done = true; return encode(f, 1, 0); }
    if (r.t < b.n) { r.t++; return encode(f, b.feet && f.st === S.FREE ? b.feet[Math.min(b.feet.length - 1, Math.floor((r.t - 1) / STEP))] : b.dir, b.until ? (f.st === S.BLOCK && f.struck === 0 && f.t > 1 ? b.btn : 0) : r.t <= 2 ? b.btn : 0); }
    r.i++; r.t = 0; if (b.fly && o && Math.abs(o.x - f.x) > (NEAR[f.ch] + 50) * U) { r.done = true; return encode(f, 1, 0); }
  }
};
export type Habit = { situation: "blocked" | "wake" | "far" | "near" | "air" | "lead" | "tight"; plan: string; rate: number };
export type Style = { name: string; note: string; delay: number; noise: number; depth: number; samples: number; think: number; guardMiss: number; habits: Habit[]; blind?: boolean; only?: string[]; ban?: string[]; learn?: boolean; wide?: number; recheck?: number; links?: number; combo?: number; slip?: number; reflex?: number; patience?: number; fear?: number; roam?: number; press?: number; linger?: number };
export const STYLES: Style[] = [
  { name: "新入り", note: "跳びたがる。落とせば勝てる", delay: 26, noise: 120, depth: 24, samples: 1, think: 27, guardMiss: 62, habits: [{ situation: "far", plan: "jumpB", rate: 34 }, { situation: "near", plan: "jab", rate: 30 }], roam: 40, linger: 45, ban: ["sup", "c2"], links: 1, combo: 2, reflex: 8 },
  { name: "ごろつき", note: "ガードの後に必ず手を出す。攻めを一拍止めると当たる", delay: 23, noise: 24, depth: 30, samples: 2, think: 14, guardMiss: 26, habits: [{ situation: "blocked", plan: "jab", rate: 70 }, { situation: "near", plan: "throw", rate: 18 }], roam: 45, press: 35, linger: 30, links: 3, combo: 4, slip: 16, reflex: 30, patience: 4 },
  { name: "用心棒", note: "鎖が張ると、すぐに引く。足を止めて待てば自分から飛んでくる", delay: 20, noise: 20, depth: 34, samples: 2, think: 13, guardMiss: 14, habits: [{ situation: "tight", plan: "tug", rate: 60 }, { situation: "far", plan: "wave", rate: 16 }], roam: 50, press: 55, linger: 24, combo: 6, slip: 9, reflex: 50, patience: 10, fear: 0.4 },
  { name: "死刑囚", note: "起き上がりに昇り技を出す。起き攻めで待てば隙だらけ", delay: 17, noise: 8, depth: 40, samples: 4, wide: 20, think: 11, guardMiss: 7, habits: [{ situation: "wake", plan: "c2", rate: 58 }, { situation: "air", plan: "c2", rate: 40 }], roam: 55, press: 78, linger: 18, combo: 9, slip: 5, reflex: 70, patience: 18, fear: 0.55 },
  { name: "胴元", note: "よく出す手を覚えて返す。同じ手を続けない", delay: 15, noise: 3, depth: 60, samples: 5, wide: 99, recheck: 20, think: 7, guardMiss: 2, habits: [{ situation: "lead", plan: "backdash", rate: 14 }], roam: 60, press: 92, linger: 14, learn: true, slip: 1, reflex: 92, patience: 25, fear: 0.65 },
];
const IDEAL = [430, 180, 300, 360], FOOT = new Set(["prowl", "stalk", "drift", "edge"]), IDLE = new Set(["wait", "guard", "low", "fwd", "back", ...FOOT]), PATIENT = ["yieldJab", "yieldPoke", "yieldGuard", "backJab", "low", "low"], SHY = new Set(["wait", "guard", "low", "back", "drift", "edge", "prowl", "backdash", "hop", ...PATIENT, ...Object.keys(PLANS).filter((n) => PLANS[n][0].until)]), CALM = 45, ITCH = 0.3;
const value = (w: World, me: number, h0: number, g0: number, blind: boolean): number => {
  const f = w.p[me], o = w.p[1 - me], d = Math.abs(f.x - o.x) / U;
  let v = (g0 - o.hp) - (h0 - f.hp);
  if (w.phase === PHASE.KO) v += o.hp === 0 ? 300 : f.hp === 0 ? -300 : 0;
  if (o.st === S.DOWN || o.st === S.AIRHIT) v += 14; if (f.st === S.DOWN || f.st === S.AIRHIT) v -= 14;
  if (f.st === S.ATK) { const m = moveOf(f)!; if (!f.contact && f.t >= m.s) v -= 9; }
  if (o.st === S.THROWN) v += castOf(f).moves[f.mv]?.dmg ?? 90; if (f.st === S.THROWN) v -= castOf(o).moves[o.mv]?.dmg ?? 90;
  const wall = Math.min(f.x - STAGE.left, STAGE.right - f.x) / U; if (wall < 90) v -= (90 - wall) / 7;
  v -= Math.max(0, Math.abs(d - IDEAL[f.ch]) - 60) * 0.06;
  if (!blind) { if (superReady(w, f)) v += o.st === S.HIT || o.st === S.AIRHIT ? 18 : 7; if (f.setT > 0) v += 9; if (o.setT > 0) v -= 9; }
  return v;
};
type Foe = Beat[] & { lead?: { mv: number; t: number } };
export const MUSE = 6, TOIL = 4000, HOPELESS = 60;
let toil = 0;
export const toiled = () => toil;
export const evaluate = (belief: World, me: number, plan: Beat[], foes: Foe[], depth: number, blind: boolean, fear = 0.28, floor = -1e9): number => {
  let total = 0, worst = 1e9, met = 0;
  for (const foe of foes) {
    const w = cloneWorld(belief);
    w.stop = 0; w.freeze = 0;
    const h0 = w.p[me].hp, g0 = w.p[1 - me].hp, a = runner(plan), b = runner(foe), q = w.p[1 - me]; let burnt = 0;
    if (foe.lead && q.st === S.FREE) { q.st = S.ATK; q.mv = foe.lead.mv; q.t = foe.lead.t; q.struck = 0; q.contact = 0; b.i = 1; }
    const beaten = (i: number) => w.p[1 - i].combo > 0 && (w.p[i].st === S.HIT || w.p[i].st === S.AIRHIT); for (let k = 0; k < depth || (k < depth * 3 && ((!a.done && beaten(1 - me)) || (!b.done && beaten(me)))); k++) { const mine = play(a, w.p[me], w.stop > 0 || w.freeze > 0, w.p[1 - me], superReady(w, w.p[me])), other = play(b, w.p[1 - me], w.stop > 0 || w.freeze > 0, w.p[me], superReady(w, w.p[1 - me])); if (me === 0) step(w, mine, other); else step(w, other, mine); toil++; const m = moveOf(w.p[me]); if (m?.slot === "SP" && burnt !== 2) burnt = w.p[me].contact === 2 || w.p[me].grab ? 2 : 1; }
    const v = value(w, me, h0, g0, blind) - (burnt === 1 ? 45 : 0); total += v; worst = Math.min(worst, v); met++;
    if (met === 2 && (total / 2) * (1 - fear) + worst * fear < floor) break;
  }
  return (total / met) * (1 - fear) + worst * fear;
};
export const situationOf = (w: World, me: number): Habit["situation"] | "mid" => {
  const f = w.p[me], o = w.p[1 - me], d = Math.abs(f.x - o.x) / U;
  if (f.st === S.BLOCK) return "blocked"; if (f.st === S.RISE || f.st === S.DOWN) return "wake"; if (o.y > 0 && d < 260) return "air";
  if (tied(w) && w.hot > 14 && d > 240) return "tight";
  if (f.hp - o.hp > 300) return "lead"; if (d > 400) return "far"; if (d < 130) return "near"; return "mid";
};
const expect = (o: Fighter, n: number): Fighter => {
  const f = { ...o, prev: 0, bA: 99, bB: 99, bC: 99, bE: 99 }, m = moveOf(f);
  if (f.y > 0) { const g = fallOf(f), fall = f.y + f.vy * n - (g * n * (n + 1)) / 2; f.x += f.vx * n; if (fall <= 0) { f.y = 0; f.vy = 0; f.vx = 0; f.mv = -1; f.st = f.st === S.AIRHIT ? S.DOWN : S.FREE; f.t = 0; } else { f.y = Math.round(fall); f.vy -= g * n; f.t += n; } }
  else if (m && f.st === S.ATK) { f.t += n; f.vx = 0; if (f.t > totalOf(m)) { f.st = S.FREE; f.mv = -1; f.t = 0; f.low = 0; f.contact = 0; } }
  else if (f.st === S.HIT || f.st === S.BLOCK) { f.t += n; f.vx = 0; if (f.t >= f.stun) { f.st = S.FREE; f.t = 0; } }
  else if (f.st === S.DOWN || f.st === S.RISE) { f.t += n; const end = f.st === S.DOWN ? RULE.down : RULE.rise; if (f.t >= end) { f.t -= end; f.st = f.st === S.DOWN ? S.RISE : S.FREE; f.inv = 0; } }
  else if (f.st === S.DASH || f.st === S.BACKDASH || f.st === S.FREE) f.x += f.vx * Math.min(n, 8);
  f.x = Math.max(STAGE.left, Math.min(STAGE.right, f.x)); return f;
};
const ahead = (o: Fighter, n: number): Fighter => { const f = expect(o, n); if (n > 0 && f.y === 0 && (f.st === S.LAND || f.st === S.DASH || f.st === S.BACKDASH || f.st === S.REEL)) { f.st = S.FREE; f.t = 0; f.vx = 0; } return f; };
const slack = (o: Fighter, n: number) => { const m = moveOf(o); return o.y > 0 ? 0 : o.st === S.FREE ? o.t + n : m && o.st === S.ATK ? o.t + n - totalOf(m) : o.st === S.HIT || o.st === S.BLOCK ? o.t + n - o.stun : 0; };
const short = (ch: number, n: string) => { const plan = planOf(ch, n), at = plan.findIndex((x) => meleeOf(ch, x) < 1e9); return at < 0 || plan.slice(0, at).some((x) => x.dir > 5 || x.fly || x.until || x.btn) ? 1e9 : meleeOf(ch, plan[at]) / U; };
const reachOf = (o: Fighter) => { const m = o.st === S.ATK ? moveOf(o) : null; return m && m.dmg > 0 ? m.box[1] + 60 + Math.max(0, m.go ? m.go.reduce((s, g) => s + ((g[1] - g[0]) * g[2]) / U, 0) : 0) : 0; };
const later = (r: Rand, plan: Beat[], n = [0, 0, 0, 5, 10, 16][r() % 6]): Beat[] => { return n ? [{ dir: [5, 6, 1, 6][r() % 4], btn: 0, n, link: false }, ...plan] : plan; };
const LEAD: Record<string, string> = { jab: "5A", lowjab: "2A", poke: "5B", sweep: "2B", over: "6B", throw: "T", c5: "5C", c6: "6C", c4: "4C", lash: "6E", whirl: "4T" };
const SNARE = CAST.map((_, ch): Beat[] => [{ dir: 1, btn: 0, n: 90, link: false, snare: true }, ...planOf(ch, "tug")]);
const CHAIN: Slot[] = ["SP", "5E", "6E", "4E", "2E", "jE", "4T"];
const MEATY: Record<string, Slot> = { lowUp: "2A", jabUp: "5A", lowjab: "2A", pokeTug: "5B", sweep: "2B", over: "6B", overLong: "6B", throw: "T", lash: "6E", c5: "5C", wave: "2E" }, WAKE = ["low", "guard", "guard", "yieldPoke", "yieldPoke", "yieldGuard", "jab", "c2", "throw", "hop", "backdash", "tug"];
const soon = (f: Fighter): number => { const m = moveOf(f), c = CAST[f.ch]; if (f.y > 0) return f.st === S.AIR || f.st === S.ATK ? falling(f) + RULE.landing : 99; switch (f.st) { case S.FREE: return 0; case S.ATK: return m ? totalOf(m) - f.t : 0; case S.HIT: case S.BLOCK: case S.REEL: return f.stun - f.t; case S.RISE: return RULE.rise - f.t; case S.DASH: return c.dashT - f.t; case S.BACKDASH: return c.backT - f.t; case S.LAND: return RULE.landing - f.t; default: return 99; } };
const pause = (dir: number, n: number): Beat[] => (n > 0 ? [{ dir, btn: 0, n, link: false }] : []);
const falling = (o: Fighter) => { let y = o.y, v = o.vy, n = 0; for (const g = fallOf(o); y > 0 && n < 60; n++) { y += v; v -= g; } return n; };
const rising = (o: Fighter) => (o.st === S.AIRHIT ? falling(o) + RULE.down + RULE.rise : o.st === S.DOWN ? Math.max(0, RULE.down - o.t) + RULE.rise : o.st === S.RISE ? Math.max(0, RULE.rise - o.t) : 0);
const CLOSE = ["lowUp", "jabUp", "lowjab", "sweep", "over", "throw"], TOW = parse("5E 5*3"), TOWED = CAST.map((c) => { const m = c.moves[slotIndex["5E"]]; return m.s + m.a + m.r + 2; });
const closing = (ch: number, gap: number, lead: number): Beat[] | null => {
  const { walkF, dash, dashT } = CAST[ch], walk = Math.ceil(Math.max(0, gap) / walkF); if (walk <= lead) return [...pause(6, walk), ...pause(5, lead - walk)];
  const took = dashT + 5, rest = Math.ceil(Math.max(0, gap - dash * (dashT - 2)) / walkF); return took + rest <= lead ? [...parse("6*2 5*2 6*2"), ...pause(5, dashT - 1), ...pause(6, rest), ...pause(5, lead - took - rest)] : null;
};
const greeting = (f: Fighter, o: Fighter, n: string, left: number, slip: number, taut: boolean): Beat[] | null => {
  const m = CAST[f.ch].moves[slotIndex[MEATY[n]]], far = Math.abs(o.x - f.x), lead = left - m.s + slip, body = CAST[o.ch].width; if (m.rope && !taut) return null;
  if (n === "wave") { const wait = lead - Math.round(far / ROPE.wave); return taut && wait >= 0 && far > 200 * U ? [...pause(5, wait), ...planOf(f.ch, n)] : null; }
  const run = m.go ? m.go.reduce((s, g) => s + (g[1] - g[0]) * g[2], 0) : 0, way = lead < 0 || far < (m.box[0] - body) * U ? null : closing(f.ch, far - run - (m.box[1] + body - 10) * U, lead); return way && [...way, ...planOf(f.ch, n)];
};
type Script = { keys: number[]; i: number };
const juggler = (me: number, roll: Rand, style: Style) => {
  let script: Script | null = null, hunt: Generator<undefined, Route> | null = null, wait = 0, counted = 0; const cap = style.only ? 0 : (style.combo ?? 16), guard = (w: World) => (w.p[me].x > w.p[1 - me].x ? IN.L : IN.R) | IN.D;
  const settle = (r: Route) => { let end = r.keys.length; for (const m of r.marks) if (roll() % 100 < (style.slip ?? 0)) { end = m; break; } script = r.marks.length ? { keys: r.keys.slice(0, end), i: 0 } : null; hunt = null; };
  return (w: World): number | null => {
    const f = w.p[me], o = w.p[1 - me];
    if (f.combo === 0 || !isHeld(o) || f.st === S.HIT || f.st === S.AIRHIT || w.phase !== PHASE.FIGHT) { script = null; hunt = null; counted = 0; wait = 0; return null; }
    if (wait > 0) { for (let i = wait > 1 ? 120 : 1e9; i > 0 && hunt; i--) { const got = hunt.next(); if (got.done) settle(got.value); } wait--; return 0; }
    if (script) { counted = f.combo; if (script.i < script.keys.length) return script.keys[script.i++]; script = null; return null; }
    if (f.combo >= cap || f.combo <= counted || w.stop < 3) return null;
    counted = f.combo; wait = Math.min(w.stop - 1, 7); const b = cloneWorld(w); for (let i = 0; i < wait; i++) if (me === 0) step(b, 0, guard(b)); else step(b, guard(b), 0);
    hunt = compose(b, me, roll, cap, style.blind ? CHAIN : style.ban?.includes("sup") ? ["SP"] : []); wait--; return 0;
  };
};
export type Cpu = { next: (w: World) => number; last: () => string };
export const createCpu = (me: number, seed: number, style: Style): Cpu => {
  const r = random(seed), pct = () => r() % 100, seen: World[] = [], juggle = juggler(me, r, style), lag = (from = 0) => seen.reduce((n, q, i) => n + (i > from && !q.freeze ? 1 : 0), 0);
  let run = runner(PLANS.wait), name = "wait", think = 0, foeSeen: { plan: string; wait: number }[] = [], lastFoe = -1, idle = 0, mark = 0, tried = "", warned = -1, custom: Beat[] | null = null, lazy = false, squat = 0, dull = 0, upright = false, muse: { gen: Generator<undefined, string>; left: number; free: number; name: string | null } | null = null; const lead = style.only ? 0 : MUSE, memory: Record<string, number> = {}, parries: number[] = [];
  const all = (style.only ?? PLAN_NAMES).filter((n) => !(style.blind && SYSTEM.has(n)) && !style.ban?.includes(n) && planOf(OWNER[n] ?? 0, n).filter((b) => b.link).length <= (style.links ?? 99));
  const press = function* (w: World, belief: World): Generator<undefined, string> {
    const f = belief.p[me], o = belief.p[1 - me], left = rising(o), taut = tied(w) && !style.blind, d = Math.abs(f.x - o.x), rest = left - TOWED[f.ch], tow = taut && d > 220 * U && rest > 8; if (pct() < (style.press ?? 0)) {
      const foes: Foe[] = Array.from({ length: style.samples + 2 }, (_, k) => [...pause(5, left - 2), ...(k % 3 === 0 ? SNARE[o.ch] : planOf(o.ch, WAKE[r() % WAKE.length]))]), slip = (r() % 4) - Math.round((100 - (style.press ?? 0)) / 12), ways = Object.keys(MEATY).filter((n) => all.includes(n)).map((n) => ({ n, plan: greeting(f, o, n, left, slip, taut) })), stand = closing(f.ch, d - (castOf(f).width + castOf(o).width + RULE.lying + 34) * U, left - 4); if (stand) ways.push({ n: "guard", plan: [...stand, ...pause(1, 16)] });
      const near = { ...o, x: o.x + Math.sign(f.x - o.x) * Math.max(0, Math.trunc((d - ROPE.stand) / (castOf(o).heavy ? 3 : 2))) }; if (tow) for (const n of CLOSE) if (all.includes(n)) { const plan = greeting(f, near, n, rest, slip, taut); if (plan) ways.push({ n, plan: [...TOW, ...pause(5, TOWED[f.ch] - 5), ...plan] }); }
      let best: { n: string; plan: Beat[]; v: number } | null = null; for (const { n, plan } of ways) { if (!plan) continue; const v = evaluate(belief, me, plan, foes, left + 44, style.blind ?? false, style.fear) + (pct() / 100) * (style.noise + 12) + (style.learn ? (memory[n] ?? 0) * 0.55 : 0); if (!best || v > best.v) best = { n, plan, v }; yield; } if (best && best.v > 0) { custom = best.plan; return best.n; } if (stand) { custom = [...stand, ...pause(4, 8 + (r() % 8))]; return "guard"; }
    }
    return tow ? "strHaul" : d > 330 * U ? "dash" : d > 180 * U ? "fwd" : "guard";
  };
  const wake = function* (w: World, belief: World): Generator<undefined, string> {
    const f = belief.p[me], o = belief.p[1 - me], left = rising(f), kinds = Object.keys(MEATY), foes: Foe[] = Array.from({ length: style.samples + 3 }, () => { for (let k = 0; k < 4; k++) { const g = greeting(o, f, kinds[r() % kinds.length], left, r() % 3, tied(w)); if (g) return g; } return PLANS.low; });
    let best = { n: "guard", plan: planOf(f.ch, "guard"), v: -1e9 }; for (const n of new Set(WAKE)) { if (!all.includes(n)) continue; const plan = [...pause(1, left - 1), ...planOf(f.ch, n)], v = evaluate(belief, me, plan, foes, left + 36, style.blind ?? false, style.fear) + (pct() / 100) * (style.noise + 12); if (v > best.v) best = { n, plan, v }; yield; } custom = best.plan; return best.n;
  };
  const choose = function* (w: World): Generator<undefined, string> {
    const names = all.filter((n) => (OWNER[n] ?? w.p[me].ch) === w.p[me].ch), fresh = Math.min(lead, seen.length - 1), old = seen[fresh], late = lag(fresh) + lead, belief = cloneWorld(w); belief.p[me] = ahead(w.p[me], lead); belief.p[1 - me] = expect(old.p[1 - me], late);
    belief.p[1 - me].hp = w.p[1 - me].hp;
    const itch = style.only ? 0 : Math.max(0, dull - CALM), chafe = (n: string) => (SHY.has(n) ? itch * ITCH : 0), mid = belief.p[me], ob = belief.p[1 - me], side = Math.sign(old.p[1 - me].x - old.p[me].x) || mid.face, room = (castOf(mid).width + castOf(ob).width + RULE.room) * U;
    if (mid.y === 0 && ob.y === 0 && (ob.x - mid.x) * side < room) { ob.x = Math.max(STAGE.left, Math.min(STAGE.right, mid.x + side * room)); ob.face = -side; mid.face = side; }
    const sit = situationOf(belief, me);
    if (!style.only && (w.p[1 - me].st !== S.AIRHIT || w.p[1 - me].launched >= RULE.juggleMax) && rising(belief.p[1 - me]) > 7) return yield* press(w, belief);
    if (!style.only && (sit === "mid" || sit === "near" || sit === "blocked") && pct() < (itch ? 0 : style.patience ?? 0) * (PATIENT.includes(tried) ? 0.2 : slack(old.p[1 - me], late) > 0 ? 1.6 : 0.3)) { const n = PATIENT[r() % PATIENT.length]; if (all.includes(n) && !(short(mid.ch, n) < Math.abs(mid.x - ob.x) / U)) return n; }
    if (!style.only) for (const h of style.habits) if (h.situation === sit && pct() < h.rate) return h.plan;
    if (!style.only && mid.st === S.RISE && pct() < (style.press ?? 0)) return yield* wake(w, belief);
    if (!style.only && (sit === "mid" || sit === "far") && mid.st === S.FREE && old.p[1 - me].y === 0 && !w.p[1 - me].root && pct() < (style.roam ?? 0) - (Math.abs(mid.x - ob.x) / U - IDEAL[mid.ch] > 90 ? 0 : itch) && reachOf(old.p[1 - me]) < Math.abs(mid.x - ob.x) / U) { const over = Math.abs(mid.x - ob.x) / U - IDEAL[mid.ch]; return over > 90 ? (pct() < 60 ? "stalk" : pct() < 40 ? "dash" : "prowl") : over < -50 ? (pct() < 70 ? "drift" : "edge") : pct() < 50 ? "prowl" : "drift"; }
    const foeCh = w.p[1 - me].ch, mine = w.p[me].ch, free = slack(old.p[1 - me], late), foes: Foe[] = [], stale = foeSeen.slice(-12).filter((x) => x.plan === foeSeen.at(-1)!.plan), stuck = stale.length >= 8, recall = (n: string): Foe => { if (!style.learn || foeSeen.length < 3 || pct() > (stuck ? 95 : 70)) return later(r, planOf(foeCh, n)); const pool = stuck ? stale : foeSeen, q = pool[r() % pool.length]; if (q.plan === "tug") return SNARE[foeCh]; if (stuck || foeSeen.filter((x) => x.plan === q.plan).length * 3 > foeSeen.length) { const m = CAST[foeCh].moves.find((x) => x.slot === LEAD[q.plan]); if (m && free > q.wait) return Object.assign([...planOf(foeCh, q.plan)], { lead: { mv: CAST[foeCh].moves.indexOf(m), t: (free - q.wait) % totalOf(m) } }); if (m) return [{ dir: 5, btn: 0, n: 60, link: false, reach: (m.box[1] + 24) * U }, ...planOf(foeCh, q.plan)]; } return later(r, planOf(foeCh, q.plan), Math.max(0, q.wait + (r() % 3) - 1)); };
    const om = moveOf(old.p[1 - me]), chasing = !!om?.chain && old.p[1 - me].st === S.ATK && old.p[1 - me].contact > 0;
    const string = stuck && om ? planOf(foeCh, stale[0].plan) : [], at = string.findIndex((b) => b.btn && String(b.dir) === om!.slot[0] && b.btn === BTN[om!.slot[1]]), rest = at < 0 ? [] : string.slice(at + 1);
    const guess = (i: number): Foe => chasing && rest.some((b) => b.btn) && i % 5 < 4 ? rest : chasing && i % 2 === 0 ? PLANS[["strB", "strC", "strT"][(i >> 1) % 3]] : recall(FOES[r() % FOES.length]);
    for (let i = 0; i < style.samples; i++) foes.push(guess(i));
    const pool = style.only ? names : [...new Set(["low", "guard", ...(style.wide ?? 13) >= names.length ? names : Array.from({ length: style.wide ?? 13 }, () => names[r() % names.length])])];
    const scored: { n: string; v: number }[] = []; let top = -1e9;
    for (const n of pool) {
      if (n === "sup" && (!superReady(w, w.p[me]) || (!style.only && (old.p[1 - me].st === S.DOWN || old.p[1 - me].st === S.RISE)))) continue;
      if (!style.only && short(mine, n) < Math.abs(mid.x - ob.x) / U) continue;
      const raw = evaluate(belief, me, planOf(mine, n), foes, style.depth, style.blind ?? false, style.fear, top - HOPELESS); top = Math.max(top, raw);
      scored.push({ n, v: raw - chafe(n) + (pct() / 100) * style.noise + (style.learn ? (memory[n] ?? 0) * 0.55 : 0) }); yield;
    }
    scored.sort((a, b) => b.v - a.v);
    if (style.recheck && scored.length > 1) {
      const more = Array.from({ length: style.recheck }, (_, i) => guess(i)), few = scored.slice(0, 7);
      for (const c of few) { let v = 0; for (let k = 0; k < more.length; k += 5) { const part = more.slice(k, k + 5); v += evaluate(belief, me, planOf(mine, c.n), part, style.depth, style.blind ?? false, style.fear) * part.length; yield; } c.v = (c.v * style.samples + (v / more.length - chafe(c.n)) * style.recheck * 1.6) / (style.samples + style.recheck * 1.6); }
      scored.splice(0, few.length, ...few.sort((a, b) => b.v - a.v));
    }
    let best = scored[0]?.n ?? names[0];
    if ((best === "guard" || best === "low") && pct() < style.guardMiss) best = best === "low" ? "guard" : "wait";
    return best;
  };
  return {
    last: () => name,
    next: (w) => {
      dull = w.stop > 0 || w.freeze > 0 ? 0 : dull + 1; if (w.phase !== PHASE.FIGHT) { dull = 0; seen.length = 0; tried = ""; muse = null; custom = null; return 0; }
      if (w.stop === 0) { seen.push(cloneWorld(w)); if (seen.length > style.delay) seen.shift(); } else if (seen.length === 0) seen.push(cloneWorld(w));
      const f = w.p[me], om = moveOf(seen[0].p[1 - me]);
      for (const e of w.ev) if (e.k === "tug" && e.who === 1 - me && (e.note === "guard" || e.note === "guardmiss")) parries.push(w.f + style.delay);
      if (parries.length && w.f >= parries[0]) { parries.shift(); if (style.learn) foeSeen.push({ plan: "yieldPoke", wait: 0 }); }
      if (style.learn && om && lastFoe < 0) { const map: Record<string, string> = { "5A": "jab", "2A": "lowjab", "5B": "poke", "2B": "sweep", "6B": "over", T: "throw", jB: "jumpB", jA: "jumpA", "5C": "c5", "6C": "c6", "2C": "c2", "4C": "c4", SP: "sup", "5E": "tug", "6E": "lash", "4E": "reel", "2E": "wave", jE: "airTug", "4T": "whirl" }; foeSeen.push({ plan: map[om.slot], wait: Math.min(18, idle) }); if (foeSeen.length > 24) foeSeen = foeSeen.slice(-24); }
      lastFoe = seen[0].p[1 - me].mv; if (seen[0].p[1 - me].st === S.FREE) idle = seen[0].p[1 - me].t;
      think--; if (f.st === S.DOWN) { if (f.t < 2) lazy = pct() < (style.linger ?? 0); run.done = true; muse = null; custom = null; return lazy ? IN.D : 0; }
      const flow = juggle(w); if (flow !== null) { run.done = true; muse = null; custom = null; return flow; }
      const ready = f.st === S.FREE || f.st === S.BLOCK || f.st === S.RISE, foe = seen[0].p[1 - me], born = seen[0].f - foe.t;
      if (ready && !style.only && om && foe.st === S.ATK && om.dmg > 0 && om.level !== "throw" && Math.abs(born - warned) > 2 && (IDLE.has(name) || run.done || run.plan[run.i]?.until)) {
        const left = om.s - foe.t - lag(), dash = om.go ? om.go.reduce((s, g) => s + ((g[1] - g[0]) * g[2]) / U, 0) : 0;
        if (left > -om.a && ((om.line === "any" && tied(w)) || Math.abs(w.p[0].x - w.p[1].x) / U < om.box[1] + 70 + Math.max(0, dash))) { warned = born; if (pct() < (style.reflex ?? 0)) { muse = null; custom = null; const at = run.i; if (!run.done && run.plan[at]?.until) run.plan = run.plan.map((b, k) => (k === at ? { ...b, feet: undefined, dir: om.level === "over" ? 4 : 1 } : b)); else { name = om.level === "over" ? "guard" : "low"; tried = ""; run = runner(planOf(f.ch, name)); think = Math.max(6, left + om.a + 5); } } }
      }
      const free = w.f + soon(f), still = w.stop > 0 || w.freeze > 0, worth = f.hp - w.p[1 - me].hp;
      if (muse && !still) { muse.left--; if (free > Math.max(muse.free, w.f) + 4 || muse.left < -9) { muse = null; custom = null; } }
      if (!muse && !still && (run.done ? ready || free <= w.f + lead : ready && think <= lead && IDLE.has(name))) { if (style.learn && tried) for (const k of Object.keys(memory)) if (k !== tried) memory[k] *= 0.985; if (style.learn && tried) memory[tried] = (memory[tried] ?? 0) * 0.72 + Math.max(-90, Math.min(90, worth - mark || (IDLE.has(tried) ? 0 : -26))) * 0.28; mark = worth; muse = { gen: choose(w), left: lead, free, name: null }; }
      if (muse) for (const from = toil; muse.name === null && (muse.left <= 0 || toil - from < TOIL); ) { const got = muse.gen.next(); if (got.done) muse.name = got.value; }
      if (muse?.name && muse.left <= 0 && ready && !still) { name = muse.name; mark = worth; tried = name; run = runner(custom ?? (style.only ? planOf(f.ch, name) : dancing(planOf(f.ch, name), r()))); custom = null; muse = null; think = FOOT.has(name) ? 13 + (r() % 9) : style.think + (r() % 5); }
      const played = play(run, f, still, w.p[1 - me], !style.blind && !style.ban?.includes("sup") && superReady(w, f)), keys = lead && run.done && f.st === S.FREE ? encode(f, IDLE.has(name) ? run.plan.at(-1)!.dir : f.crouch ? 1 : Math.abs(foe.x - f.x) < 240 * U ? 4 : 5, 0) : played, calm = foe.st === S.FREE && Math.abs(foe.x - f.x) > 240 * U; squat = f.st === S.FREE && f.crouch ? squat + 1 : 0;
      upright = calm && (keys & IN.D) > 0 && (upright || squat > 12); return upright ? keys & ~IN.D : keys;
    },
  };
};
export const maxHp = (f: Fighter) => castOf(f).hp;
export const lowHp = (f: Fighter) => f.hp * 100 < castOf(f).hp * 35;
export const RULES = RULE;
