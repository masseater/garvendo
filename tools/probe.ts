import { playMatch } from "./match.ts";
import { CAST } from "../src/sim/cast.ts";
const t0 = performance.now(); let fr = 0; const N = 8;
const via: Record<string, number> = {}, note: Record<string, number> = {}, sw: Record<string, number> = {}; let maxc = 0, maxd = 0, sup = 0, rounds = 0;
for (let i = 0; i < N; i++) { const a = i % 4, b = (i + 1 + (i >> 2)) % 4;
  const w = playMatch(a, b, i, undefined, undefined, (w) => { for (const e of w.ev) { if (e.k === "hit") { via[e.via] = (via[e.via] ?? 0) + 1; note[e.note] = (note[e.note] ?? 0) + 1; } if (e.k === "swing") sw[e.note] = (sw[e.note] ?? 0) + 1; if (e.k === "super") sup++; if (e.k === "ko") rounds++; } for (const p of w.p) { maxc = Math.max(maxc, p.combo); maxd = Math.max(maxd, p.comboDmg); } });
  fr += w.f; console.log(CAST[a].id, CAST[b].id, w.wins.join("-"), w.f); }
console.log({ ms: performance.now() - t0, fr, secPerRound: fr / rounds / 60, via, note, sw, sup, rounds, maxc, maxd });
