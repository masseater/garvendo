import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { CAST } from "../src/sim/cast.ts";
import { PHASE, S, type World } from "../src/sim/types.ts";
import { isHeld } from "../src/sim/route.ts";
import { moveOf } from "../src/sim/world.ts";
import { U } from "../src/tuning.ts";
import { playMatch } from "./match.ts";
type Job = { a: number; b: number; seed: number };
type Tally = { opened: number; guarded: number; pulls: Record<string, number>; range: number[]; begun: number[]; combos: number; answered: number; hits: number; frames: number };
const blank = (): Tally => ({ opened: 0, guarded: 0, pulls: {}, range: [0, 0, 0], begun: [0, 0, 0], combos: 0, answered: 0, hits: 0, frames: 0 });
const run = (j: Job) => {
  const t = [blank(), blank()], top = [0, 0], from = [0, 0], held = [false, false]; let after = { who: -1, at: 0 }, hp = [0, 0];
  playMatch(j.a, j.b, j.seed, undefined, undefined, (w: World) => {
    if (w.phase !== PHASE.FIGHT) { hp = [w.p[0].hp, w.p[1].hp]; after = { who: -1, at: 0 }; top[0] = top[1] = 0; return; }
    const far = Math.abs(w.p[0].x - w.p[1].x) / U, band = (d: number) => (d < 200 ? 0 : d < 400 ? 1 : 2); for (const e of w.ev) if (["swing", "super", "tug"].includes(e.k) && e.who >= 0 && !held[1 - e.who]) from[e.who] = far;
    for (const i of [0, 1]) { held[i] = isHeld(w.p[i]); t[i].frames++; const lost = hp[1 - i] - w.p[1 - i].hp; if (lost > 0) { t[i].range[band(far)] += lost; t[i].begun[band(from[i])] += lost; } }
    for (const e of w.ev) { if (e.who < 0) continue; const me = t[e.who], f = w.p[e.who]; if (e.k === "block") me.guarded++; if (e.k === "tug") me.pulls[e.note] = (me.pulls[e.note] ?? 0) + 1; if (e.k === "hit") { me.hits++; if (f.combo <= 1 && moveOf(f)?.level !== "throw") { me.opened++; if (after.who === 1 - e.who && w.f - after.at < 90) t[after.who].answered++; } if (f.combo >= 3) top[e.who] = f.combo; after = { who: -1, at: 0 }; } }
    for (const i of [0, 1]) if (top[i] && (w.p[i].combo === 0 || [S.FREE, S.DOWN, S.RISE].includes(w.p[1 - i].st as 0))) { t[i].combos++; after = { who: i, at: w.f }; top[i] = 0; }
    hp = [w.p[0].hp, w.p[1].hp];
  }); return { j, t };
};
if (!isMainThread) for (const j of workerData as Job[]) parentPort!.postMessage(run(j));
else {
  const n = Number(process.argv[2] ?? 8), jobs: Job[] = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) for (let s = 0; s < n; s++) jobs.push({ a, b, seed: s * 7 + 3 });
  const c = availableParallelism(), rows: ReturnType<typeof run>[] = []; await Promise.all(Array.from({ length: c }, (_, k) => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % c === k) }); w.on("message", (m) => rows.push(m)); w.on("error", no); w.on("exit", () => ok()); })));
  const out = CAST.map((k, ch) => { const all = rows.flatMap((r) => [...(r.j.a === ch ? [r.t[0]] : []), ...(r.j.b === ch ? [r.t[1]] : [])]), sum = (g: (t: Tally) => number) => all.reduce((s, t) => s + g(t), 0), pulls: Record<string, number> = {}; for (const t of all) for (const [q, v] of Object.entries(t.pulls)) pulls[q] = (pulls[q] ?? 0) + v; const total = Object.values(pulls).reduce((s, v) => s + v, 0), dmg = sum((t) => t.range[0] + t.range[1] + t.range[2]);
    return { name: k.name, guardShare: +(sum((t) => t.guarded) / (sum((t) => t.guarded) + sum((t) => t.opened))).toFixed(3), damageByRange: [0, 1, 2].map((q) => +(sum((t) => t.range[q]) / dmg).toFixed(3)), damageByOpeningRange: [0, 1, 2].map((q) => +(sum((t) => t.begun[q]) / dmg).toFixed(3)), pulls: total, pullShare: Object.fromEntries(Object.entries(pulls).sort((p, q) => q[1] - p[1]).map(([q, v]) => [q, +(v / total).toFixed(3)])), hitBackAfterCombo: +(sum((t) => t.answered) / sum((t) => t.combos)).toFixed(3) }; });
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); for (const o of out) console.log(JSON.stringify(o));
}
