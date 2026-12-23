import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { CAST } from "../src/sim/cast.ts";
import { PHASE, type World } from "../src/sim/types.ts";
import { moveOf } from "../src/sim/world.ts";
import { playMatch } from "./match.ts";
type Job = { a: number; b: number; seed: number }; type Row = Job & { routes: string[][]; enders: string[][] };
const run = (j: Job): Row => {
  const routes: string[][] = [[], []], enders: string[][] = [[], []], cur: string[][] = [[], []];
  const close = (i: number) => { if (cur[i].length > 1) { routes[i].push(cur[i].join(" ")); enders[i].push(cur[i].at(-1)!); } cur[i] = []; };
  playMatch(j.a, j.b, j.seed, undefined, undefined, (w: World) => { for (const e of w.ev) if (e.k === "hit" && e.who >= 0) { const f = w.p[e.who], s = moveOf(f)?.slot ?? "5E"; if (f.combo <= 1) close(e.who); if (cur[e.who].at(-1) !== s) cur[e.who].push(s); } if (w.phase !== PHASE.FIGHT) { close(0); close(1); } });
  return { ...j, routes, enders };
};
if (!isMainThread) { for (const j of workerData as Job[]) parentPort!.postMessage(run(j)); }
else {
  const n = +(process.argv[2] ?? 8), jobs: Job[] = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) for (let s = 0; s < n; s++) jobs.push({ a, b, seed: s * 7 + 3 });
  const c = availableParallelism(), rows: Row[] = []; await Promise.all(Array.from({ length: c }, (_, k) => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % c === k) }); w.on("message", (m: Row) => rows.push(m)); w.on("error", no); w.on("exit", () => ok()); })));
  const out = CAST.map((k, ch) => { const all = rows.flatMap((r) => [r.a === ch ? r.routes[0] : [], r.b === ch ? r.routes[1] : []]).filter((x) => x.length), flat = all.flat(), ends = rows.flatMap((r) => [...(r.a === ch ? r.enders[0] : []), ...(r.b === ch ? r.enders[1] : [])]), tally = (l: string[]) => Object.entries(l.reduce<Record<string, number>>((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {})).sort((p, q) => q[1] - p[1]);
    const again = all.map((l) => l.filter((x, i) => i > 0 && l[i - 1] === x).length / Math.max(1, l.length - 1)); return { name: k.name, perMatch: +(flat.length / all.length).toFixed(1), distinct: +(all.reduce((s, l) => s + new Set(l).size / l.length, 0) / all.length).toFixed(3), twiceInARow: +(again.reduce((s, x) => s + x, 0) / again.length).toFixed(3), top: tally(flat).slice(0, 5).map(([r, q]) => `${r} ${(q / flat.length).toFixed(3)}`), enders: tally(ends).slice(0, 6).map(([r, q]) => `${r} ${(q / ends.length).toFixed(2)}`) }; });
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); for (const o of out) console.log(JSON.stringify(o));
}
