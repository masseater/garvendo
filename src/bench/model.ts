import { RIG } from "../sculpt/rest.ts";
import { HANDS, type Shape } from "../view/hand.ts";
import { FRAMES, solve } from "../view/rig.ts";
import { BOOKS, ENTER, recoil, type Pose, type Zone } from "../view/pose.ts";
import { Geo, Gpu, Spray, type Look } from "../view3/gpu.ts";
import { stock } from "../view3/herd.ts";
import { body, dress, type Cast3 } from "../view3/load.ts";
import { EYES, Visage } from "../view3/face.ts";
import { Wear } from "../view3/cloth.ts";
import { DYES } from "../view3/scene3.ts";
import { linkMesh } from "../view3/shape.ts";
import { skeleton } from "../view3/skel.ts";
import { makeSet, type Set3 } from "../view3/stage3.ts";
import { v3, type V3 } from "../view3/vec.ts";
const gpu = new Gpu(document.querySelector("canvas")!), g = globalThis as unknown as Record<string, unknown>; gpu.linkMesh(linkMesh());
const cast: Record<string, Cast3> = {}, sets: Record<number, Set3> = {}, floor = new Geo(); { const n: V3 = [0, 1, 0], i = [[-900, 900], [900, 900], [900, -900], [-900, -900]].map(([x, z]) => floor.v([x, 0, z], n, [0.3, 0.29, 0.28], 1, 28)); floor.t(i[0], i[1], i[2], i[0], i[2], i[3]); }
const unit = new Float32Array(256 * 12); for (let i = 0; i < 256; i++) unit[i * 12] = unit[i * 12 + 5] = unit[i * 12 + 10] = 1;
g.load = async (name: string) => { cast[name] = dress(gpu, await body(`/body/${name}.bin?${Date.now()}`)); };
g.stage = async (i: number) => { sets[i] = makeSet(i, await stock("/body/")); };
const poseOf = (ch: number, s: string): Pose => { const b = BOOKS[ch] as unknown as Record<string, unknown>, [a, k] = s.split(":"); if (a === "hurt") return recoil(ch, k as Zone, 2); if (a === "enter") return ENTER[ch][Number(k ?? 1)]; if (b[a]) { const v = b[a] as Pose | Pose[]; return Array.isArray(v[0]) ? (v as Pose[])[Number(k ?? 0)] : (v as Pose); } return (BOOKS[ch].acts[a] as unknown as Record<string, Pose>)[k ?? "K"]; };
g.view = (name: string, q: { az: number; el?: number; at: V3; w: number; W: number; H: number; soft?: boolean; pose?: string; mood?: number; stage?: number; yaw?: number; dye?: number; aim?: [number, number]; near?: Shape; far?: Shape }) => {
  const X0 = q.stage === undefined ? 0 : 1300, ch = Number(name) || 0; q.at = [q.at[0] + X0, q.at[1], q.at[2]]; const az = (q.az * Math.PI) / 180, el = ((q.el ?? 4) * Math.PI) / 180, dist = Math.max(110, q.w * 1.9), eye = v3.add(q.at, [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], dist), side: V3 = [Math.cos(az), 0, -Math.sin(az)], deep: V3 = [-Math.sin(az), 0, -Math.cos(az)], P = (r: number, b: number, y: number): V3 => v3.add(v3.add([q.at[0], y, q.at[2]], side, r), deep, b), key = v3.unit(v3.add(v3.add([0, 0.95, 0], side, -0.5), deep, -0.85));
  const face = new Visage(ch), e = EYES[ch], c = cast[name]; let palette: Float32Array = unit; for (let i = 0; i < 60; i++) face.step(q.mood ?? 0, q.mood === 9, q.aim ?? [0, 0]);
  if (q.pose && q.pose !== "rest") { const p = poseOf(ch, q.pose), j = solve(FRAMES[ch], p, true), s = skeleton(ch, j, { x: X0, y: 0, z: 0, face: 1, spin: 0, yaw: q.yaw ?? 34, tool: ch === 0, grip: 1, mien: face.mien(), hands: [HANDS[q.near ?? "light"], HANDS[q.far ?? "light"]] }), wear = new Wear(ch, c.nodes); s.palette = s.palette.length < (RIG + c.nodes.reduce((n, k) => n + k.nu * k.nv, 0)) * 12 ? skeleton(ch, j, { x: X0, y: 0, z: 0, face: 1, spin: 0, yaw: q.yaw ?? 34, tool: ch === 0, grip: 1, mien: face.mien(), hands: [HANDS[q.near ?? "light"], HANDS[q.far ?? "light"]] }).palette : s.palette; for (let i = 0; i < 50; i++) wear.step(s, 0, 0, i / 60); palette = s.palette; }
  const S = q.stage === undefined ? null : sets[q.stage], M = S?.mood, look: Look = { eye, at: q.at, w: q.w, h: (q.w * q.H) / q.W, dist, roll: 0, key: M ? M.key : { d: key, c: q.soft ? [1.5, 1.42, 1.34] : [1.9, 1.68, 1.4] }, lights: M ? M.lights.map((l, i) => ({ ...l, p: [q.at[0] + (i === 0 ? 330 : i === 1 ? -330 : 0) + l.p[0], l.p[1], l.p[2]] as V3 })) : [{ p: P(330, 230, 250), r: 300, c: [0.9, 1.8, 2.6] }, { p: P(-330, 230, 280), r: 300, c: [2.6, 1.3, 0.6] }, { p: P(0, 90, -420), r: 330, c: q.soft ? [0.9, 0.85, 0.8] : [0.44, 0.4, 0.36] }], top: M?.top ?? [0.1, 0.105, 0.115], side: M?.side ?? [0.09, 0.08, 0.07], ground: M?.ground ?? [0.05, 0.04, 0.034], fog: M?.fog ?? [0.06, 0.06, 0.062], rim: M?.rim ?? [0.3, 0.3, 0.3], call: [0, 0, 0], fogD: M?.fogD ?? 0.0002, wet: M?.wet ?? 0, dark: 0, kick: 0, inv: 0, center: [0.5, 0.5], lift: M?.lift ?? [0, 0.01, 0.016], gain: M?.gain ?? [1.02, 1, 0.97], time: 1, focusX: q.at[0], span: 320, tint: 0, sway: 0, cheer: 0 };
  gpu.render({ solid: S ? [S.floor, S.props] : [floor], skins: [{ skin: c.skin, palette, tint: [0, 0, 0], k: 0, dye: DYES[ch][q.dye ?? 0], eye: e.at, gaze: face.gaze(), iris: e.iris, hand: 1, sweat: 0.5, mark: 0 }], links: { data: new Float32Array(16), n: 0 }, herds: S ? S.herds : [], spray: new Spray(), beams: new Spray() }, look, q.W, q.H);
};
g.ready = true;
