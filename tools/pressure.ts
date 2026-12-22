import { CAST, SLOTS } from "../src/sim/cast.ts";
import { random } from "../src/sim/cpu.ts";
import { IN, S } from "../src/sim/types.ts";
import { cloneWorld, step } from "../src/sim/world.ts";
import { STAGE, U } from "../src/tuning.ts";
import { arena, press } from "../tests/lab.ts";
const use = SLOTS.filter((s) => !["jA", "jB", "T", "5E", "6E", "4E"].includes(s)), r = random(5); let top = { n: 0, who: "", path: "" };
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let trial = 0; trial < 400; trial++) {
  let w = arena(a, b, 70, -300); w.p[1].x = STAGE.right; w.p[0].x = STAGE.right - 70 * U; w.lampX = w.p[0].x - 300 * U; const path: string[] = []; let run = 0, best = 0;
  for (let i = 0; i < 30; i++) {
    let pick: { w: typeof w; run: number; name: string; alive: boolean } | null = null; for (let c = 0; c < 4; c++) { const slot = use[r() % use.length], x = cloneWorld(w); let q = run, alive = true, began = false, idle = 0; for (let k = 0; k < 70; k++) { const mv = x.p[0].mv; step(x, began ? 0 : press(x, slot, k % 2 === 0), IN.R | IN.D); if (x.p[0].mv !== mv && x.p[0].mv >= 0) began = true; x.p[1].hp = 9000; if (x.p[1].st === S.BLOCK) { idle = 0; if (!x.stop) q++; } else if (i > 0 && ++idle > 1 && x.p[1].st === S.FREE) { alive = false; } if (x.p[1].st === S.HIT || x.p[1].st === S.AIRHIT) alive = false; if (!alive || (began && x.p[0].contact && !x.stop)) break; } if (!pick || (alive && (!pick.alive || q > pick.run))) pick = { w: x, run: q, name: slot, alive }; }
    if (!pick!.alive) { best = Math.max(best, pick!.run); break; } w = pick!.w; run = pick!.run; best = run; path.push(pick!.name);
  }
  if (best > top.n) top = { n: best, who: `${CAST[a].name} 対 ${CAST[b].name}`, path: path.join(" → ") };
}
console.log(JSON.stringify({ longestGuardFrames: top.n, seconds: +(top.n / 60).toFixed(2), ...top }));
