import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { CAST } from "../src/sim/cast.ts";
import { PHASE, type World } from "../src/sim/types.ts";
import { isHeld } from "../src/sim/route.ts";
import { moveOf } from "../src/sim/world.ts";
import { U } from "../src/tuning.ts";
import { playMatch } from "./match.ts";
type Job = { a: number; b: number; seed: number };
type String3 = { who: number; hits: number; frames: number; dmg: number; reins: number; sup: number };
const run = (j: Job) => {
  const strings: String3[] = [], live: (String3 | null)[] = [null, null], bands = [0, 0, 0], spread = [0, 0, 0], near: number[] = [], first: number[] = [], supers: { ch: number; dmg: number }[] = [], hot = [0, 0]; let fight = 0, begun = 0, closed = false, struck = false, was = [0, 0], blocks = 0, tech = 0;
  const w = playMatch(j.a, j.b, j.seed, undefined, undefined, (w: World) => {
    if (w.phase !== PHASE.FIGHT) { for (const i of [0, 1]) { if (live[i]) { strings.push(live[i]!); live[i] = null; } was[i] = w.p[i].hp; } begun = 0; closed = struck = false; return; }
    fight++; begun++; const far = Math.abs(w.p[0].x - w.p[1].x) / U, band = far < 200 ? 0 : far < 350 ? 1 : 2; spread[band]++; if (!closed && far < 200) { closed = true; near.push(begun); }
    for (const e of w.ev) { if (e.k === "block") blocks++; if (e.k === "tech") tech++; if (e.k === "hit" && e.who >= 0) { bands[band]++; if (!struck) { struck = true; first.push(begun); } if (live[e.who]) live[e.who]!.hits = Math.max(live[e.who]!.hits, w.p[e.who].combo); else live[e.who] = { who: e.who, hits: w.p[e.who].combo, frames: 0, dmg: 0, reins: 0, sup: 0 }; } if (e.k === "snap" && live[1 - e.who]) live[1 - e.who]!.reins++; if (e.k === "tug" && e.note === "haul" && live[e.who]) live[e.who]!.reins++; if (e.k === "super") { hot[e.who]++; } }
    for (const i of [0, 1]) { const lost = was[1 - i] - w.p[1 - i].hp; was[1 - i] = w.p[1 - i].hp; const s = live[i]; if (!s) continue; s.frames++; s.dmg += Math.max(0, lost); if (moveOf(w.p[i])?.slot === "SP") s.sup += Math.max(0, lost); if (!isHeld(w.p[1 - i])) { strings.push(s); if (s.sup) supers.push({ ch: w.p[i].ch, dmg: s.sup }); live[i] = null; } }
  });
  return { j, strings, bands, spread, near, first, fight, frames: w.f, supers, hot, blocks, tech, rounds: w.round };
};
if (!isMainThread) for (const j of workerData as Job[]) parentPort!.postMessage(run(j));
else {
  const n = Number(process.argv[2] ?? 4), jobs: Job[] = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) for (let s = 0; s < n; s++) jobs.push({ a, b, seed: s * 7 + 3 });
  const c = availableParallelism(), rows: ReturnType<typeof run>[] = []; await Promise.all(Array.from({ length: c }, (_, k) => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % c === k) }); w.on("message", (m) => rows.push(m)); w.on("error", no); w.on("exit", () => ok()); })));
  const all = rows.flatMap((r) => r.strings), sum = (l: number[]) => l.reduce((s, v) => s + v, 0), mean = (l: number[]) => (l.length ? sum(l) / l.length : 0), mid = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0, r1 = (v: number) => +v.toFixed(1), r3 = (v: number) => +v.toFixed(3), fight = sum(rows.map((r) => r.fight)), long = all.filter((s) => s.hits >= 3), top = all.filter((s) => s.hits >= 7), share = (k: "bands" | "spread") => { const t = [0, 1, 2].map((q) => sum(rows.map((r) => r[k][q]))); return t.map((v) => r3(v / sum(t))); };
  const out = { matches: rows.length, matchSeconds: r1(mean(rows.map((r) => r.frames)) / 60), roundSeconds: r1(fight / sum(rows.map((r) => r.rounds)) / 60), comboShare: r3(sum(long.map((s) => s.frames)) / fight), combo3: { n: long.length, seconds: r1(mean(long.map((s) => s.frames)) / 60), hits: r1(mean(long.map((s) => s.hits))), dmg: r1(mean(long.map((s) => s.dmg))) }, combo7: { n: top.length, seconds: r1(mean(top.map((s) => s.frames)) / 60), longest: r1(Math.max(0, ...top.map((s) => s.frames)) / 60), dmg: r1(mean(top.map((s) => s.dmg))), reins: r1(mean(top.map((s) => s.reins))) }, maxHits: Math.max(...all.map((s) => s.hits)), firstHitSeconds: r1(mid(rows.flatMap((r) => r.first)) / 60), nearSeconds: r1(mid(rows.flatMap((r) => r.near)) / 60), hitsByRange: share("bands"), timeByRange: share("spread"), blocksPerRound: r1(sum(rows.map((r) => r.blocks)) / sum(rows.map((r) => r.rounds))), techsPerMatch: r1(mean(rows.map((r) => r.tech))), supers: CAST.map((k, ch) => ({ name: k.name, perMatch: r1(sum(rows.map((r) => (r.j.a === ch ? r.hot[0] : 0) + (r.j.b === ch ? r.hot[1] : 0))) / rows.filter((r) => r.j.a === ch || r.j.b === ch).length), dmg: r1(mean(rows.flatMap((r) => r.supers.filter((s) => s.ch === ch).map((s) => s.dmg)))) })) };
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
}
