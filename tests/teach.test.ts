import { expect, test } from "vitest";
import { Drill, LESSONS } from "../src/app/teach.ts";
import { IN, PHASE, S, type Fighter, type World } from "../src/sim/types.ts";
import { createWorld, step, superReady } from "../src/sim/world.ts";
type Hand = (n: number, f: Fighter, o: Fighter, w: World, late: number) => number;
let free = 0;
const HANDS: Hand[] = [
  (n) => (n % 40 < 3 ? IN.E : 0),
  (n, f) => (f.st === 15 || (f.st === S.ATK && f.mv === 13 && f.t > 12) ? (n % 4 < 2 ? IN.B : 0) : n % 80 < 3 ? IN.E : 0),
  (_, f, o, _w, late) => { const back = f.face > 0 ? IN.L : IN.R; return f.st === S.BLOCK ? (f.t >= late ? back | IN.E : back) : o.st === S.ATK ? back : 0; },
  (n, f, o, _w, late) => { free = f.st === S.FREE && o.st === S.AIRHIT ? free + 1 : 0; return free > late ? (n % 4 < 2 ? IN.E : 0) : f.st === S.FREE && o.st === S.FREE ? (n % 120 < 3 ? IN.B : 0) : f.st === S.ATK && f.mv === 2 && f.contact === 2 ? (n % 4 < 2 ? IN.C : 0) : 0; },
  (n, f, _o, w) => (superReady(w, f) ? (n % 30 < 3 ? IN.C | IN.E : 0) : f.st === S.FREE && n % 60 < 3 ? IN.L | IN.E : IN.L),
];
test.each(LESSONS.flatMap((l, i) => [0, 6].map((late) => [l.title, late, i] as const)))("手ほどきの「%s」は、示したとおりの操作が%iフレーム遅れても終わる", (_t, late, i) => {
  const l = LESSONS[i], w = createWorld(l.who ?? 0, 3); w.phase = PHASE.FIGHT; const d = new Drill(l, w); let n = 0; while (!d.done && n++ < 1200) { step(w, HANDS[i](n, w.p[0], w.p[1], w, late), d.foe(w)); d.tick(w); } expect(d.pips).toBe(l.need); expect(n).toBeLessThan(1200);
});
