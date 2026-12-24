import { CAST, slotIndex } from "../sim/cast.ts";
import { IN, PHASE, type Slot, type World } from "../sim/types.ts";
import { attempt, isHeld, press, rootOf, type Route } from "../sim/route.ts";
import { createWorld, step } from "../sim/world.ts";
import { Geo, Gpu } from "../view3/gpu.ts";
import { stock } from "../view3/herd.ts";
import { body, dress } from "../view3/load.ts";
import { Scene } from "../view3/scene3.ts";
import { STAGE, U } from "../tuning.ts";
const gpu = new Gpu(document.querySelector("canvas")!), g = globalThis as unknown as Record<string, unknown>;
const skins = (await Promise.all([0, 1, 2, 3].map((i) => body(`/body/${i}.bin`)))).map((b) => dress(gpu, b)), s = new Scene(gpu, skins, await stock("/body/"), 0);
let w: World;
g.setup = (a: number, b: number, stage = 0, gap = 300, rope = 620, skins: [number, number] = [0, 1]) => { w = createWorld(a, b); w.phase = PHASE.FIGHT; w.p[0].x = STAGE.center - (gap / 2) * U; w.p[1].x = STAGE.center + (gap / 2) * U; w.rope = rope * U; s.setStage(stage); s.reset(w, skins); for (let i = 0; i < 40; i++) s.advance(w); };
g.run = (n: number, a = 0, b = 0) => { for (let i = 0; i < n; i++) { step(w, a, b); s.events(w, w.ev); s.advance(w); } };
g.shot = (W: number, H: number, cam?: { x: number; y: number; w: number; orbit?: number; up?: number }) => { if (cam) Object.assign(s.cam, cam); s.render(w, W, H); };
g.start = (slot: Slot, who = 0) => { const f = w.p[who]; f.st = 5; f.t = 0; f.mv = slotIndex[slot]; f.struck = 0; f.contact = 0; f.low = CAST[f.ch].moves[f.mv].low ? 1 : 0; if (slot.startsWith("j")) { f.st = 4; f.y = 120 * U; f.vy = 300; } };
const label = (x: CanvasRenderingContext2D, t: string, px: number, py: number) => { x.font = "bold 17px sans-serif"; const n = x.measureText(t).width; x.fillStyle = "#0c0a0a"; x.fillRect(px, py, n + 14, 25); x.fillStyle = "#dcd3c2"; x.fillText(t, px + 7, py + 18); };
g.sheet = (ch: number, slots: Slot[], cw: number, chh: number, foe: number) => {
  const c2 = document.createElement("canvas"), src = document.querySelector("canvas")!; c2.width = cw * 5; c2.height = chh * slots.length; const x = c2.getContext("2d")!;
  slots.forEach((q, r) => { const m = CAST[ch].moves[slotIndex[q]], whirl = q === "4T", grab = m.level === "throw" && !whirl && q !== "SP", ts = grab ? [m.s - 2, m.s + 8, m.s + 18, m.s + 27, m.s + 40] : [Math.max(1, Math.floor(m.s * 0.55)), m.s - 1, m.s + 1, m.s + m.a + Math.floor(m.r * 0.3), m.s + m.a + Math.floor(m.r * 0.72)];
    ts.forEach((t, k) => { (g.setup as (...a: unknown[]) => void)(ch, foe, ch, whirl ? 130 : grab ? 96 : 420, 620, [0, 0]); if (q === "SP") w.hot = 60; (g.start as (s: Slot) => void)(q); for (let i = 0; i < t; i++) { w.freeze = 0; (g.run as (n: number) => void)(1); } const f = w.p[0], at = s.actors.slice(0, whirl || grab ? 2 : 1).flatMap((a) => Object.entries(a.s!.at).filter(([k]) => k !== "butt" && k !== "tip").map(([, p]) => p[1])), low = f.y / U * 0.8 - 59, tall = Math.max(whirl ? 480 : grab ? 360 : 303, Math.max(...at) + 24 - low); (g.shot as (...a: unknown[]) => void)(cw * 2, chh * 2, { x: f.x / U + (whirl ? 0 : grab ? 60 : 80), y: low + tall / 2, w: (tall * cw) / chh }); x.drawImage(src, k * cw, r * chh, cw, chh); label(x, k === 0 ? `${m.name}  ${t}` : String(t), k * cw + 6, r * chh + 6); }); });
  return c2.toDataURL("image/png");
};
g.states = (ch: number, cw: number, chh: number) => {
  const c2 = document.createElement("canvas"), src = document.querySelector("canvas")!, foe = (ch + 1) % 4; type Step = [string, (f: World["p"][0]) => void, number, number]; const L: Step[] = [["構え", () => {}, 1, 0], ["歩き", () => {}, 9, IN.R], ["歩き", () => {}, 17, IN.R], ["後ろ歩き", () => {}, 14, IN.L], ["ダッシュ", (f) => { f.st = 1; f.t = 0; }, 6, 0], ["後ろ跳び", (f) => { f.st = 2; f.t = 0; }, 7, 0], ["跳び始め", () => {}, 3, IN.U], ["上り", () => {}, 14, IN.U], ["下り", () => {}, 34, IN.U], ["しゃがみ", () => {}, 12, IN.D], ["立ちガード", (f) => { f.st = 6; f.t = 0; f.stun = 30; }, 5, 0], ["しゃがみガード", (f) => { f.st = 6; f.t = 0; f.stun = 30; f.crouch = 1; }, 5, 0], ["のけぞり", (f) => { f.st = 7; f.t = 0; f.stun = 24; }, 4, 0], ["足元を打たれた", (f) => { f.st = 7; f.t = 0; f.stun = 24; f.crouch = 1; }, 4, 0], ["吹き飛び", (f) => { f.st = 8; f.t = 0; f.y = 6000; f.vy = 600; f.vx = -300; }, 8, 0], ["倒れる", (f) => { f.st = 9; f.t = 0; }, 12, 0], ["起き上がり", (f) => { f.st = 10; f.t = 0; }, 8, 0], ["勝ち", (f) => { f.hp = 500; w.p[1].hp = 0; w.phase = 2; w.phaseT = 80; }, 64, 0]];
  c2.width = cw * 6; c2.height = chh * 3; const x = c2.getContext("2d")!; L.forEach(([n, set, t, inp], i) => { (g.setup as (...a: unknown[]) => void)(ch, foe, ch, 420, 620, [0, 0]); set(w.p[0]); (g.run as (n: number, a: number) => void)(t, inp); (g.shot as (...a: unknown[]) => void)(cw * 2, chh * 2, { x: w.p[0].x / U, y: 98 + w.p[0].y / U * 0.6, w: 480 }); x.drawImage(src, (i % 6) * cw, Math.floor(i / 6) * chh, cw, chh); label(x, n, (i % 6) * cw + 6, Math.floor(i / 6) * chh + 6); }); return c2.toDataURL("image/png");
};
g.chain = (steps: string[]): number[] => { let r: Route = rootOf(w); for (const s of steps) { const next = attempt(r, s.slice(-2) as Slot, s.slice(0, -2), () => 0, (x) => r.path.length === 0 || isHeld(x.p[1])); if (!next) { console.log("stops before", s); break; } r = next; } return r.keys; };
g.press = (slot: Slot) => press(w, slot, true); g.plain = () => { s.set = { ...s.set, props: new Geo(), herds: [], beams() {} }; }; g.CASTS = CAST; g.world = () => w; g.scene = s; g.IN = IN; g.ready = true;
