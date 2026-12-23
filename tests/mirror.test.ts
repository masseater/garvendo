import { describe, expect, it } from "vitest";
import { random } from "../src/sim/cpu.ts";
import type { Fighter, World } from "../src/sim/types.ts";
import { createWorld, moveOf, step } from "../src/sim/world.ts";
import { STAGE } from "../src/tuning.ts";
import { NAMES } from "./dry.ts";

const TURNED = ["vx", "face", "waveV", "dragV"], PLACES = ["x", "setX", "waveX"], EDGES = STAGE.left + STAGE.right;
const swapSides = (bits: number) => (bits & ~3) | ((bits & 1) << 1) | ((bits & 2) >> 1);
const asIs = (f: Fighter) => Object.fromEntries(Object.entries(f).map(([k, n]) => [k, n + 0]));
const turned = (f: Fighter) => Object.fromEntries(Object.entries(f).map(([k, n]) => [k, k === "prev" ? swapSides(n) : n === 0 ? 0 : TURNED.includes(k) ? -n : PLACES.includes(k) ? EDGES - n : n]));
const table = (w: World) => [w.rope, w.hot, w.cut, w.pin, w.stop, w.freeze, w.timer, w.phase, w.round];
const masher = (seed: number) => {
  const r = random(seed); let held = 0, left = 0;
  return () => { if (left-- <= 0) { held = r() % 16; left = 2 + (r() % 26); } return held | (r() % 7 === 0 ? 16 << r() % 4 : 0) | (r() % 23 === 0 ? 48 : 0) | (r() % 29 === 0 ? 192 : 0); };
};

describe("左右を入れ替えても同じ試合になる", () => {
  for (let a = 0; a < 4; a++) for (let b = a; b < 4; b++) it(`${NAMES[a][0]} 対 ${NAMES[b][0]}`, () => {
    for (let seed = 1; seed <= 3; seed++) {
      const w = createWorld(a, b), v = createWorld(b, a), left = masher(seed * 31 + a), right = masher(seed * 57 + b + 7);
      for (let t = 0; t < 5000; t++) {
        const p = left(), q = right(), was = w.p.map((f) => [f.st, moveOf(f)?.slot, f.t]); step(w, p, q); step(v, swapSides(q), swapSides(p));
        for (const i of [0, 1]) { const f = w.p[i], g = v.p[1 - i]; if (f.x + g.x !== EDGES || f.hp !== g.hp || f.st !== g.st || f.t !== g.t || t % 50 === 0) expect({ was, ...turned(g) }, `種${seed} ${t}フレーム目 ${i}番`).toEqual({ was, ...asIs(f) }); }
        if (t % 50 === 0) expect([...table(v), v.wins[1], v.wins[0]]).toEqual([...table(w), w.wins[0], w.wins[1]]);
      }
    }
  });
});
