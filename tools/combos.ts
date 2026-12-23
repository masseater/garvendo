import { writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { CAST, SLOTS } from "../src/sim/cast.ts";
import { IN, S, type World } from "../src/sim/types.ts";
import { STAGE, U } from "../src/tuning.ts";
import { attempt, rootOf, type Route } from "../src/sim/route.ts";
import { arena } from "../tests/lab.ts";
type Job = { a: number; b: number; len: number; wall: boolean; width: number };
const held = new Set<number>([S.HIT, S.AIRHIT, S.THROWN, S.DOWN, S.KO]);
const away = (w: World) => { const q = w.p[1], p = w.p[0]; return p.x > q.x ? IN.L : IN.R; };
const key = (r: Route) => { const [p, q] = r.w.p; return [r.hits, p.mv, p.t, p.st, q.st, Math.round((q.x - p.x) / 1500), Math.round(q.y / 2500), Math.round((r.w.rope) / 6000), q.launched, Math.min(9, r.w.cut)].join(); };
const MOVES = SLOTS.filter((s) => !["5E", "4E", "2E", "jE"].includes(s));
const extend = (r: Route, foe: (w: World) => number, alive: (w: World) => boolean) => MOVES.flatMap((slot) => (slot[0] === "j" ? (r.hits ? ["j", "J"] : ["j"]) : r.hits ? ["", "w", "d", "c", "C", "2E+", "5E+", "4E+"] : ["", "w", "d"]).flatMap((lead) => attempt(r, slot, lead, foe, alive) ?? []));
const search = (j: Job) => {
  const w = arena(j.a, j.b, 80, j.len); if (j.wall) { w.p[1].x = STAGE.right; w.p[0].x = STAGE.right - 80 * U; } for (const p of w.p) p.hp = 900000;
  let beam: Route[] = [rootOf(w)], best: Route | null = null, longest: Route | null = null, depth = 0, seen = 0;
  for (; depth < 22 && beam.length; depth++) {
    const next = new Map<string, Route>();
    for (const r of beam) for (const e of extend(r, depth === 0 ? () => 0 : away, (x) => depth === 0 || held.has(x.p[1].st))) { if (depth > 0 && e.hits <= r.hits) continue; seen++; const k = key(e), o = next.get(k); if (!o || o.dmg < e.dmg) next.set(k, e); if (!best || e.dmg > best.dmg) best = e; if (!longest || e.hits > longest.hits) longest = e; }
    const all = [...next.values()].sort((x, y) => y.dmg - x.dmg), half = j.width >> 1; beam = [...all.slice(0, half), ...all.slice(half).sort((x, y) => (x.w.p[1].stun - x.w.p[1].t < y.w.p[1].stun - y.w.p[1].t ? 1 : -1)).slice(0, half)];
  }
  return { attacker: CAST[j.a].name, defender: CAST[j.b].name, len: j.len, wall: j.wall, routes: seen, ended: beam.length === 0, depth, maxHits: longest?.hits ?? 0, maxDamage: best?.dmg ?? 0, share: +((best?.dmg ?? 0) / CAST[j.b].hp).toFixed(3), route: best?.path.join(" → ") ?? "" };
};
if (!isMainThread) parentPort!.postMessage((workerData as Job[]).map(search));
else {
  const width = Number(process.argv[2] ?? 60), jobs: Job[] = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (const len of [230, 620, 900]) for (const wall of [false, true]) jobs.push({ a, b, len, wall, width });
  const parts: Job[][] = [[], [], [], []]; jobs.forEach((j, i) => parts[(i + (i >> 2)) % 4].push(j));
  const res = (await Promise.all(parts.map((p) => new Promise<ReturnType<typeof search>[]>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: p }); w.on("message", ok); w.on("error", no); })))).flat().sort((x, y) => y.share - x.share);
  const sum = { conditions: res.length, routes: res.reduce((s, r) => s + r.routes, 0), infinite: res.filter((r) => !r.ended).length, maxHits: Math.max(...res.map((r) => r.maxHits)), maxShare: res[0].share, top: res.slice(0, 8), all: res };
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(sum, null, 1)); console.log(JSON.stringify({ ...sum, all: undefined }, null, 1));
}
