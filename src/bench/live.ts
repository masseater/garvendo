import { createCpu, STYLES } from "../sim/cpu.ts";
import { IN, PHASE, type World } from "../sim/types.ts";
import { createWorld, step } from "../sim/world.ts";
import { ROPE, U } from "../tuning.ts";
import { Gpu } from "../view3/gpu.ts";
import { body } from "../view3/load.ts";
import { Scene } from "../view3/scene3.ts";
const Q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(Q.get(k) ?? d), W = num("W", 1280), H = num("H", 720), gpu = new Gpu(document.getElementById("c") as HTMLCanvasElement), skins = (await Promise.all([0, 1, 2, 3].map((i) => body(`/body/${i}.bin`)))).map((b) => gpu.skin(b)), scene = new Scene(gpu, skins, num("stage", 0));
let w: World = createWorld(num("a", 0), num("b", 1)), cpus = [createCpu(0, num("seed", 5), STYLES[num("sa", 0)]), createCpu(1, num("seed", 5) + 1, STYLES[num("sb", 0)])];
const api = { get w() { return w; }, scene, IN, U, ROPE, make(a: number, b: number, stage: number, seed = 5) { w = createWorld(a, b); cpus = [createCpu(0, seed, STYLES[0]), createCpu(1, seed + 1, STYLES[1])]; scene.setStage(stage); scene.reset(w, [num("ka", 0), num("kb", 0)]); w.phase = PHASE.FIGHT; w.phaseT = 60; },
  tick(n: number, i0?: number, i1?: number) { for (let k = 0; k < n; k++) { if (w.phase === PHASE.END) { const c = w.p.map((f) => f.ch); w = createWorld(c[0], c[1]); w.phase = PHASE.FIGHT; w.phaseT = 60; } step(w, i0 ?? cpus[0].next(w), i1 ?? cpus[1].next(w)); scene.events(w, w.ev); scene.advance(w); } }, draw() { scene.render(w, W, H); }, until(f: string, max = 4000) { const g = new Function("w", "return " + f) as (q: typeof w) => boolean; for (let k = 0; k < max; k++) { api.tick(1); if (g(w)) return k; } return -1; } };
(globalThis as unknown as { live: typeof api; done: boolean }).live = api; api.make(num("a", 0), num("b", 1), num("stage", 0), num("seed", 5)); (globalThis as unknown as { done: boolean }).done = true;
