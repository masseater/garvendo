import { Geo, Gpu, Spray, type Draw, type Look } from "../view3/gpu.ts";
import { skeleton } from "../view3/skel.ts";
import { FRAMES, solve } from "../view/rig.ts";
import { BOOKS, X, type Pose } from "../view/pose.ts";
import { body } from "../view3/load.ts";
import type { V3 } from "../view3/vec.ts";
const Q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(Q.get(k) ?? d), W = num("W", 1600), H = num("H", 900);
const gpu = new Gpu(document.getElementById("c") as HTMLCanvasElement);
const bins = await Promise.all([0, 1, 2, 3].map((i) => body(`/body/${i}.bin`))), skins = bins.map((b) => gpu.skin(b));
const floor = new Geo(); { const N = 1, s = 1500; void N; const a = floor.v([-s, 0, 500], [0, 1, 0], [0.42, 0.4, 0.38], 1, 20), b = floor.v([s, 0, 500], [0, 1, 0], [0.42, 0.4, 0.38], 1, 20), c = floor.v([s, 0, -600], [0, 1, 0], [0.42, 0.4, 0.38], 1, 20), d = floor.v([-s, 0, -600], [0, 1, 0], [0.42, 0.4, 0.38], 1, 20); floor.t(a, b, c, a, c, d); }
const names = (Q.get("pose") ?? "idle").split(","), chs = (Q.get("ch") ?? "0,1,2,3").split(",").map(Number), items: { ch: number; p: Pose }[] = [];
for (const ch of chs) for (const n of names) { const b = BOOKS[ch] as unknown as Record<string, Pose | Pose[]>, m = n.match(/^(.*)\.(W|K|K2|F)$/), p = m ? (BOOKS[ch].acts[m[1]] as unknown as Record<string, Pose>)[m[2]] : Array.isArray(b[n][0]) ? (b[n] as Pose[])[0] : (b[n] as Pose); if (p) items.push({ ch, p }); }
const gap = num("gap", 170), draw: Draw = { solid: [floor], skins: items.map(({ ch, p }, i) => { const j = solve(FRAMES[ch], p, true), s = skeleton(ch, j, p[X.tw], { x: (i - (items.length - 1) / 2) * gap, y: 0, z: 0, face: Q.get("flip") ? -1 : 1, spin: (num("spin", 0) * Math.PI) / 180, tool: ch === 0, grip: 1, yaw: num("yaw", 30) }); return { skin: skins[ch], palette: s.palette, tint: [1, 1, 1] as const, k: 0, dye: [1, 1, 1] as const, rim: [0, 0, 0, 0] as const }; }), links: { data: new Float32Array(16), n: 0 }, spray: new Spray(), beams: new Spray() };
const link = new Geo(); link.v([0, 0, 0], [0, 1, 0], [0, 0, 0], 1, 10); link.t(0, 0, 0); gpu.linkMesh(link);
const w = num("w", 760), h = (w * H) / W, cx = num("x", 0), cy = num("y", 95), dist = 1000, look: Look = { eye: [cx, cy + num("up", 40), dist], at: [cx, cy, 0], w, h, dist, roll: 0, key: { d: [-0.45, 0.78, 0.44] as V3, c: [4.6, 4.1, 3.4] }, lights: [{ p: [420, 260, -260], r: 260, c: [9, 3.2, 1] }, { p: [-460, 240, -240], r: 260, c: [1.2, 3.6, 7] }, { p: [0, 120, 500], r: 260, c: [0.7, 0.65, 0.6] }], top: [0.1, 0.12, 0.15], side: [0.1, 0.08, 0.07], ground: [0.05, 0.035, 0.03], fog: [0.02, 0.024, 0.03], fogD: 0.0012, wet: 0.1, dark: num("dark", 0), kick: 0, inv: 0, center: [0.5, 0.5], lift: [0.01, 0.015, 0.025], gain: [1.04, 1, 0.95], time: 0, focusX: cx, span: 520, tint: 0 };
const t = performance.now(); gpu.render(draw, look, W, H); gpu.gl.finish(); console.log("ms", performance.now() - t, gpu.gl.getError()); (globalThis as unknown as { done: boolean }).done = true;
