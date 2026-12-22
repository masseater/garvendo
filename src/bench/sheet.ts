import { CAST, slotIndex } from "../sim/cast.ts";
import { IN, PHASE, type Slot, type World } from "../sim/types.ts";
import { createWorld, step } from "../sim/world.ts";
import { Gpu } from "../view/gl.ts";
import { Scene } from "../view/scene.ts";
import { U } from "../tuning.ts";
const gpu = new Gpu(document.querySelector("canvas")!), g = globalThis as unknown as Record<string, unknown>;
let w: World, s = new Scene(gpu, 0);
g.setup = (a: number, b: number, stage = 0, gap = 340, lamp = 850, skins: [number, number] = [0, 1]) => { w = createWorld(a, b); w.phase = PHASE.FIGHT; w.p[0].x = (850 - gap / 2) * U; w.p[1].x = (850 + gap / 2) * U; w.lampX = lamp * U; s.setStage(stage); s.reset(w, skins); for (let i = 0; i < 40; i++) s.advance(w); };
g.run = (n: number, a = 0, b = 0) => { for (let i = 0; i < n; i++) { step(w, a, b); s.events(w, w.ev); s.advance(w); } };
g.shot = (W: number, H: number, cam?: { x: number; y: number; w: number }) => { if (cam) Object.assign(s.cam, cam); s.render(w, W, H); };
g.start = (slot: Slot, who = 0) => { const f = w.p[who]; f.st = 5; f.t = 0; f.mv = slotIndex[slot]; f.struck = 0; f.contact = 0; f.low = CAST[f.ch].moves[f.mv].low ? 1 : 0; if (slot.startsWith("j")) { f.st = 4; f.y = 120 * U; f.vy = 300; } };
g.grid = async (ch: number, slots: Slot[], cols: number, cw: number, chh: number, foe = 1) => {
  const c2 = document.createElement("canvas"), list: [Slot, number][] = []; for (const q of slots) { const m = CAST[ch].moves[slotIndex[q]]; list.push([q, Math.max(1, Math.floor(m.s * 0.6))], [q, m.s + 1], [q, m.s + m.a + Math.floor(m.r * 0.35)]); }
  c2.width = cols * cw; c2.height = Math.ceil(list.length / cols) * chh; const x = c2.getContext("2d")!;
  for (let i = 0; i < list.length; i++) { const [q, t] = list[i]; (g.setup as (...a: unknown[]) => void)(ch, foe, 0, 700, 420, [0, 0]); (g.start as (s: Slot) => void)(q); (g.run as (n: number) => void)(t); w.freeze = 0; const f = w.p[0]; (g.shot as (...a: unknown[]) => void)(cw, chh, { x: f.x / U + 60, y: 125, w: 430 }); x.drawImage(document.querySelector("canvas")!, (i % cols) * cw, Math.floor(i / cols) * chh); x.fillStyle = "#000"; x.font = "bold 18px sans-serif"; x.fillText(q + " f" + t, (i % cols) * cw + 8, Math.floor(i / cols) * chh + 20); }
  return c2.toDataURL("image/png");
};
g.world = () => w; g.scene = s; g.IN = IN; g.ready = true;
