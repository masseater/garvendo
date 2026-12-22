import { init, step, type Mode } from "./core.ts";
import { makeAI, pick, rng, scores, situation } from "./ai.ts";
const N = Number(process.argv[2] ?? 40);
for (const mode of ["none", "shadow", "pass", "echo"] as Mode[]) {
  let aware = 0, dec = 0, frames = 0, lead = 0, cb = 0, down = 0, sys = 0, hits = 0, to = 0;
  const diff: Record<string, [number, number]> = { neutral: [0, 0], offense: [0, 0], defense: [0, 0], comeback: [0, 0] };
  const used: Record<string, number> = {};
  for (let g = 0; g < N; g++) {
    { const w = init(mode), me = (g % 2) as 0 | 1, A = [makeAI(0, g * 2 + 1, me === 0 ? mode : "none"), makeAI(1, g * 2 + 2, me === 1 ? mode : "none")];
      while (w.win < 0) step(w, A[0](w), A[1](w));
      if (w.win < 2) { dec++; if (w.win === me) aware++; } }
    { const w = init(mode), A = [makeAI(0, g * 2 + 501, mode), makeAI(1, g * 2 + 502, mode)]; let sign = 0; const worst = [0, 0];
      while (w.win < 0) {
        const a0 = A[0](w), a1 = A[1](w);
        if (w.f % 15 === 0) for (const me of [0, 1] as const) if (w.p[me].st === "free" || w.p[me].st === "block") {
          const s = situation(w, me), on = pick(scores(w, me, rng(w.f * 7 + g), mode)), off = pick(scores(w, me, rng(w.f * 7 + g), "none"));
          diff[s][1]++; if (on.a !== off.a) diff[s][0]++; used[on.a] = (used[on.a] ?? 0) + 1;
        }
        step(w, a0, a1);
        const d = w.p[0].hp - w.p[1].hp; if (Math.abs(d) > 60 && Math.sign(d) !== sign) { if (sign) lead++; sign = Math.sign(d); }
        worst[0] = Math.max(worst[0], -d); worst[1] = Math.max(worst[1], d);
      }
      frames += w.f; hits += w.ev.hits; sys += w.ev.shadow + w.ev.echo; if (w.f >= 3600) to++;
      for (const i of [0, 1]) if (worst[i] > 300) { down++; if (w.win === i) cb++; } }
  }
  const tot = Object.values(used).reduce((a, b) => a + b, 0), ent = -Object.values(used).reduce((s, v) => s + (v / tot) * Math.log2(v / tot), 0);
  console.log(JSON.stringify({ mode, awareWin: +(aware / dec).toFixed(2), sec: +(frames / N / 60).toFixed(1), timeouts: to, leadChanges: +(lead / N).toFixed(2), comeback: +(cb / Math.max(1, down)).toFixed(2), sysHitShare: +(sys / hits).toFixed(2), entropy: +ent.toFixed(2), decisionChange: Object.fromEntries(Object.entries(diff).map(([k, [a, b]]) => [k, +(a / Math.max(1, b)).toFixed(2)])) }));
}
