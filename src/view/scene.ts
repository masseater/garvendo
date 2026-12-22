import { bodyHeight, castOf, flung, hitBox, hurtBoxes, moveOf, planted, ropeSpan, superReady, tied } from "../sim/world.ts";
import { PHASE, S, type Event, type Fighter, type World } from "../sim/types.ts";
import { ROPE, RULE, U } from "../tuning.ts";
import { MAT, Mesh, STRIDE, stroke, type V } from "./geo.ts";
import { Gpu, type Look } from "./gl.ts";
import { letters, measure } from "./type.ts";
import { draw, holding, sweep } from "./motion.ts";
import { crescent, limbOf, pointOf } from "./limb.ts";
import { Rope, type Pin } from "./rope.ts";
import { INK, LAMP_C, PAPER, RUST, DRESS, SEA, type Rgb } from "./palette.ts";
import { PAINT, Pen, stepWear, wear, type Wear } from "./paint.ts";
import { mix, ON, THROWS, X, type Pose, type Zone } from "./pose.ts";
import { Chain, FRAMES, solve, type Joints } from "./rig.ts";
import { makeStage } from "./stage.ts";
import type { View } from "../app/hud.ts";
type Fx = { k: "hit" | "block" | "dust" | "ring" | "gust" | "throw" | "word" | "dig" | "snap"; x: number; y: number; dir: number; w: number; t: number; life: number; seed: number; c: Rgb; s?: string ; at?: number };
const reeling = (f: Fighter) => f.st === S.HIT || f.st === S.AIRHIT;
const haulable = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i];
  if (!tied(w) || w.phase !== PHASE.FIGHT || planted(f) || f.inv > 0 || [S.DOWN, S.RISE, S.THROWN, S.KO].includes(f.st as never) || f.launched >= RULE.juggleMax) return false;
  if (reeling(f)) return !reeling(o) && o.tugs < RULE.tugs;
  return ![S.HIT, S.AIRHIT, S.DOWN, S.RISE, S.THROWN, S.KO].includes(o.st as never);
};
type Actor = { wear: Wear; pose: Pose | null; st: number; mv: number; j: Joints | null; arc: V[]; arcT: number; ch: number; flash: number; blow: { z: Zone; w: number }; off: V; fell: boolean; slot: number; f: Fighter | null; lift: number };
const actor = (ch: number): Actor => ({ wear: wear(ch), pose: null, st: -1, mv: -1, j: null, arc: [], arcT: 99, ch, flash: 0, blow: { z: "head", w: 1 }, off: [0, 0], fell: false, slot: -1, f: null, lift: 0 });
const r1 = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
export const BASE = 750, FLOOR = 108;
const LIGHT: V[] = [[620, 640], [1080, 660], [700, 640], [1000, 620]];
export class Scene {
  stage: Mesh; body = new Mesh(80000); shade = new Mesh(60000); temp = new Mesh(60000); fx: Fx[] = []; actors: Actor[] = []; cam = { x: 850, y: BASE * 0.28125 - FLOOR, w: BASE }; overlay: ((m: Mesh, v: View) => void) | null = null; shot: { x: number; y: number; w: number } | null = null; shake = 0; clock = 0; skins: [number, number] = [0, 0]; boxes = false; darkness = 0; rope = new Rope(); jolt = 0; spring = 0; tug: [number, number] = [0, 0]; lead: 0 | 1 = 0; still = false; base = BASE; portrait: { ch: number; t: number; who: number } | null = null; stageId = -1; reduce = false;
  constructor(public gpu: Gpu, stage = 0) { this.stage = makeStage(stage); this.stageId = stage; }
  setStage(i: number) { if (i === this.stageId) return; this.gpu.drop(this.stage); this.stage = makeStage(i); this.stageId = i; }
  reset(w: World, skins: [number, number]) { this.skins = skins; this.fx = []; this.rope = new Rope(); this.jolt = 0; this.actors = w.p.map((f) => actor(f.ch)); this.darkness = 0; this.shake = 0; this.cam = { x: 850, y: this.base * 0.28125 - FLOOR, w: this.base }; }
  events(w: World, ev: Event[]) {
    for (const e of ev) {
      const x = e.x / U, y = e.y / U, c = e.who >= 0 && e.who < 2 ? DRESS[w.p[e.who].ch][this.skins[e.who]].main : PAPER, push = (k: Fx["k"], life: number, wt = e.w, yy = y, dx = 0) => this.fx.push({ k, x: x + dx, y: yy, dir: e.dir || 1, w: wt, t: 0, life, seed: (w.f * 13 + x) % 997, c });
      const word = (t: string, at = x, yy = 0) => { const top = Math.max(...w.p.filter((f) => Math.abs(f.x / U - at) < 170).map((f) => (f.y + bodyHeight(f)) / U), 180) + 34; yy = Math.max(yy, top); this.fx = this.fx.filter((q) => q.k !== "word"); this.fx.push({ k: "word", x: at, y: yy, dir: 1, w: 0, t: 0, life: 26, seed: x, c, s: t }); };
      if (e.k === "hit") { const v = this.actors[1 - e.who], own = e.via === "rope"; push("hit", 11 + e.w * 2, e.w, v?.st === S.THROWN ? 26 : y, v?.off[0] ?? 0); this.shake = Math.max(this.shake, [1.5, 3, 6, 10][e.w]); if (v) { v.flash = 2; const k = y / castOf(w.p[1 - e.who]).height; v.blow = { z: own && w.p[1 - e.who].drag > 0 ? "yank" : v.st === S.THROWN ? "slam" : own && y < 40 ? "leg" : k > 0.66 ? "head" : k > 0.3 ? "gut" : "leg", w: e.w }; } this.lead = e.who as 0 | 1; }
      else if (e.k === "block") { push("block", 10); this.shake = Math.max(this.shake, [0.6, 1.2, 2.4, 4][e.w]); }
      else if (e.k === "tug") { const o = w.p[1 - e.who]; this.jolt = 9; this.tug = [e.who, 12]; if (e.note === "haul") word("グイッ", o.x / U + (o.x >= e.x ? 110 : -110), 236); else if (e.note === "clash") { word("ギリギリ", x); this.shake = 6; } else if (e.note === "self" || e.note === "guardmiss" || e.note === "drag") { if (e.note === "drag") word("ズルズル", o.x / U); else this.fx.push({ k: "word", x: o.x / U + Math.sign(o.x - w.p[e.who].x) * 130, y: 24, dir: 1, w: 1, t: 0, life: 26, seed: x, c, s: "ドッシリ" }); this.fx.push({ k: "dig", x: o.x / U, y: 0, dir: o.face, w: 1, t: 0, life: 22, seed: x, c }); } this.lead = e.who as 0 | 1; }
      else if (e.k === "snap") { push("snap", 20); this.jolt = 14; this.spring = 16; word("ビョン", x + e.dir * 330, 262); this.shake = Math.max(this.shake, 6); }
      else if (e.k === "reel") { this.jolt = 7; if (e.note === "hot") word("ギチギチ", x, 330); }
      else if (e.k === "peg") push("dust", 16, 2, 0); else if (e.k === "zip") push("dust", 14, 1, 0);
      else if (e.k === "land" || e.k === "dash" || e.k === "jump") push("dust", 14, e.k === "land" ? e.w : 0, 0);
      else if (e.k === "down") { push("dust", 20, 3, 0); this.shake = Math.max(this.shake, 5); }
      else if (e.k === "throw" || e.k === "tech") push("throw", 14, e.k === "tech" ? 2 : 1); else if (e.k === "super") { push("ring", 30, 3); this.portrait = { ch: w.p[e.who].ch, t: 0, who: e.who }; this.lead = e.who as 0 | 1; }
      else if (e.k === "ko") this.shake = 14;
    }
  }
  advance(w: World) {
    this.clock++; if (!this.actors.length) this.reset(w, this.skins);
    for (const f of this.fx) f.t++; this.fx = this.fx.filter((f) => f.t < f.life);
    if (w.stop === 0) this.shake *= 0.82; if (this.shake < 0.2) this.shake = 0; if (this.portrait && ++this.portrait.t > 44) this.portrait = null;
    const goal = w.freeze > 0 || w.p.some((f) => f.st === S.ATK && moveOf(f)?.slot === "SP" && f.t < moveOf(f)!.s + moveOf(f)!.a + 6) ? 1 : 0; if (this.jolt > 0) this.jolt *= 0.7; if (this.tug[1] > 0) this.tug[1]--; if (this.spring > 0 && w.stop === 0) this.spring--; this.darkness += Math.max(-0.12, Math.min(0.34, goal - this.darkness));
    const hold = w.stop > 0 || w.freeze > 0;
    w.p.forEach((f, i) => {
      let a = this.actors[i]; if (a.ch !== f.ch) a = this.actors[i] = actor(f.ch);
      if (a.flash > 0) a.flash--;
      const d = draw(w, i, this.clock + i * 37, a.blow), jolt = a.st !== f.st, fast = f.st === S.ATK || f.st === S.HIT || f.st === S.AIRHIT || f.st === S.BLOCK || f.mv >= 0;
      if (a.st === S.THROWN && f.st === S.AIRHIT) { a.fell = true; a.off = [a.off[0], a.off[1] - f.y / U]; } if (!hold || f.st !== S.AIRHIT) a.fell = false;
      if (!a.fell) a.pose = a.pose === null ? d.pose : fast && f.t > 2 ? d.pose : mix(a.pose, d.pose, jolt || fast ? 0.7 : 0.34); a.st = f.st;
      if (!hold) a.lift += ((f.y === 0 && f.st !== S.HIT && (f.st === S.ATK || f.st === S.DASH) && haulable(w, i) ? 32 : f.st === S.HIT && a.blow.w > 0 ? 30 * Math.sin(Math.PI * Math.min(1, f.t / (f.stun * 0.75))) : 0) - a.lift) * 0.5; a.f = f; if (f.st !== S.THROWN && !a.fell) { a.off = [a.off[0] * 0.87, a.off[1] * 0.8]; if (Math.hypot(a.off[0], a.off[1]) < 1) a.off = [0, 0]; } const p = a.pose!.slice(); if (hold && (f.st === S.HIT || f.st === S.AIRHIT || f.st === S.BLOCK)) { const q = (w.stop % 2 ? 1 : -1) * Math.min(3 + a.blow.w * 2, w.stop * 0.8); p[X.px] += q; p[X.hd] += q * 1.2; }
      let j = solve(FRAMES[f.ch], p, f.y === 0); const mv = moveOf(f);
      if (mv && mv.dmg > 0 && mv.level !== "throw" && (f.st === S.ATK || f.st === S.AIR) && f.t >= mv.s && f.t < mv.s + mv.a + 6 && !(f.ch === 3 && mv.slot === "4C") && !mv.line) {
        const o = w.p[1 - i], l = limbOf(f.ch, mv.slot, j), gap = ((o.x - f.x) * f.face) / U - castOf(o).width * 0.45, over = pointOf(l, j)[0] + (l === "tip" ? 10 : 0) - gap, fade = Math.max(0, Math.min(1, (mv.s + mv.a + 6 - f.t) / 5));
        if (gap > 0 && over > 0 && Math.abs(o.y - f.y) < 130 * U) { const cut = Math.min(over, l === "tip" || l === "butt" ? 84 : 66) * fade, arm = (FRAMES[f.ch].upper + FRAMES[f.ch].fore) / 100, leg = (FRAMES[f.ch].thigh + FRAMES[f.ch].shin) / 100, lead = Math.min(20, cut * 0.35); p[X.px] -= lead; const rest = cut - lead; if (l === "anN") p[X.nfx] -= cut / leg; else if (l === "anF") p[X.ffx] -= cut / leg; else { if (l !== "haF") p[X.nhx] -= rest / arm; if (l !== "haN" && p[X.fhx] !== ON) p[X.fhx] -= rest / arm; } j = solve(FRAMES[f.ch], p, f.y === 0); }
      }
      j.ward = f.st === S.BLOCK || f.guard > 0; a.j = j;
      const live = mv && mv.dmg > 0 && mv.level !== "throw" && (f.st === S.ATK || f.st === S.AIR) && f.t >= mv.s && f.t < mv.s + mv.a;
      if (!live) { a.arcT = 99; a.slot = -1; } else { const l = limbOf(f.ch, mv.slot, j), now = pointOf(l, j); if (a.slot !== f.mv) { a.slot = f.mv; a.arcT = 0; a.arc = sweep(w, i).map((q) => pointOf(l, solve(FRAMES[f.ch], q))); } else if (!hold) a.arcT++; const end = a.arc[a.arc.length - 1], dx = now[0] - end[0], dy = now[1] - end[1]; a.arc = a.arc.map((q) => [q[0] + dx, q[1] + dy]); }
    });
    w.p.forEach((f, i) => { const th = holding(w, i); if (!th) return; const o = w.p[1 - i], a = this.actors[i], v = this.actors[1 - i], j = a.j!, k = v.j!, t = f.t - moveOf(f)!.s - moveOf(f)!.a, m = th.grip === "tip" ? j.tip : th.grip === "anN" ? j.anN : [(j.haN[0] + j.haF[0]) / 2, (j.haN[1] + j.haF[1]) / 2 - (th.grip === "strings" ? 34 : 0)] as V; v.off = [0, 0]; const g = this.pen(f, this.body, j).w(m), h = this.pen(o, this.body, k).w(k[th.hang]), u = Math.min(1, t / th.me[0][0]); v.off = [(g[0] - h[0]) * u, (g[1] - h[1]) * u]; const sl = Math.max(0, Math.min(1, (t - 14) / 5)), my = this.pen(o, this.body, k).w(k.mid)[1]; v.off = [v.off[0], v.off[1] + (30 - my) * sl * sl]; });
    w.p.forEach((f, i) => { const a = this.actors[i], j = a.j!, pen = this.pen(f, this.body, j);
      stepWear(f.ch, pen, j, a.wear, ((f.vx + (f.drag > 0 ? f.dragV : 0)) / U) * -0.1, f.y > 0 ? Math.max(-0.4, Math.min(1.1, 0.35 - f.vy / 1500)) : 0, hold && !(f.st === S.HIT || f.st === S.AIRHIT));
    });
    const [p, q] = w.p, a = Math.min(p.x, q.x) / U, b = Math.max(p.x, q.x) / U, sup = w.freeze > 0, foc = w.p[this.lead], room = Math.max(this.base, b - a + 300), lo = a - 150, hi = b + 150, peak = Math.max(...w.p.map((f) => (f.y + bodyHeight(f)) / U)), wide = Math.max(room, Math.min(1500, hi - lo), Math.min(1120, (peak + 30 + FLOOR) / 0.51)), tw = sup ? 700 : w.phase === PHASE.KO && w.phaseT < 60 ? 800 : wide;
    if (this.shot) { for (const q of ['x', 'y', 'w'] as const) this.cam[q] += (this.shot[q] - this.cam[q]) * 0.16; this.pull(w); return; }
    this.cam.w += (tw - this.cam.w) * (sup ? 0.2 : tw > this.cam.w ? 0.15 : 0.07); const half = this.cam.w / 2, tx = sup ? foc.x / U + foc.face * 40 : Math.max(b + 150 - half, Math.min(a - 150 + half, (lo + hi) / 2));
    this.cam.x += (Math.max(half - 60, Math.min(1760 - half, tx)) - this.cam.x) * (sup ? 0.2 : 0.12); const over = Math.max(0, Math.min(56, peak + 44 - (this.cam.w * 0.5625 * 0.9 - FLOOR))); this.cam.y += (this.cam.w * 0.28125 - FLOOR + over - this.cam.y) * 0.14;
    this.pull(w);
  }
  pen(f: Fighter, m: Mesh, j: Joints): Pen {
    let y = f.y / U; const low = Math.min(j.anN[1], j.anF[1], j.pelvis[1] - 14); if (f.st === S.DOWN) y += Math.max(0, 6 - Math.min(low, j.head[1] - 18)); const at = this.actors.find((a) => a.f === f), o = at?.off ?? [0, 0]; y += at?.lift ?? 0; return new Pen(m, f.x / U + o[0] - (f.ch === 1 ? f.face * 16 : 0), y + o[1], f.face);
  }
  private belt(w: World, i: number): V { const a = this.actors[i], f = w.p[i]; if (!a?.j) return [f.x / U, 90]; const j = a.j; return this.pen(f, this.temp, j).w([j.pelvis[0] + 7, j.pelvis[1] + 9]); }
  private grip(w: World, i: number): V | null { const a = this.actors[i], f = w.p[i], m = moveOf(f); if (!a?.j) return null; const e = f.st === S.REEL || (f.st === S.ATK && !!m && (m.special === "pull" || m.special === "reel" || m.special === "wave" || (m.slot === "4C" && f.ch === 0) || (m.slot === "SP" && f.ch < 2)) && f.t > 1) || (this.tug[1] > 0 && this.tug[0] === i && f.st === S.FREE) || (flung(w.p[1 - i]) && (f.st === S.FREE || f.st === S.ATK)); if (!e) return null; const j = a.j; return this.pen(f, this.temp, j).w(f.ch === 0 ? j.tip : f.ch === 1 ? j.haF : j.haN); }
  private pull(w: World) {
    if (!tied(w)) { this.rope.p = []; this.stubs.forEach((c, i) => { const f = w.p[i], out = Math.sign(w.p[1 - i].x - f.x) || 1, at = this.belt(w, i); if (w.cut > ROPE.cut - 2) c.reset(at, [out * 0.9, 0.35]); c.step(at, [out * 0.12, -0.99], -((f.vx + (f.drag > 0 ? f.dragV : 0)) / U) * 0.12, 6, 1.5); }); return; } const a = this.belt(w, 0), b = this.belt(w, 1), pins: Pin[] = [], span = Math.hypot(a[0] - b[0], a[1] - b[1]); let tight = Math.max(0, Math.min(1, (w.hot / ROPE.hot - 0.3) / 0.7)); if (this.spring > 8 || w.p.some((f) => f.drag > 0 && (f.st === S.HIT || f.st === S.AIRHIT))) tight = 1; else if (w.p.some((f) => f.st === S.AIRHIT && f.drag === 0)) tight = Math.max(tight, Math.min(1, Math.max(0, (span / (w.rope / U) - 0.6) / 0.3)));
    const hold = (i: number) => { const g = this.grip(w, i), f = w.p[i], m = moveOf(f); if (g && !(w.hot >= ROPE.hot && this.taut > 0.6)) { const drawn = f.st === S.REEL || (this.tug[1] > 0 && this.tug[0] === i) || (f.st === S.ATK && !!m && (m.special === "pull" || m.special === "reel") && f.t >= m.s - 3 && f.t < m.s + 12); pins.push({ at: drawn === (i === 0) ? 1 : 0, p: g, ...(drawn ? { side: i === 0 ? 1 : -1 } : {}) }); } };
    const ride = (i: number) => { const f = w.p[i], j = this.actors[i]?.j; if (j && f.y > 0 && f.st === S.ATK && moveOf(f)?.special === "ride") { tight = 1; pins.push({ at: 0.5, p: this.pen(f, this.temp, j).w([j.anN[0], j.anN[1] - 6]) }); } };
    hold(0); for (const i of [0, 1]) { if (w.p[i].setT > 0) pins.push({ at: 0.5, p: [w.p[i].setX / U, 26] }); ride(i); } hold(1); const len = w.rope / U - 10;
    this.taut += ((w.rope - ropeSpan(w) < ROPE.near * 3 ? 1 : 0) - this.taut) * 0.4; this.rope.step(a, b, len + (Math.min(len, span * 1.01) - len) * tight, pins, this.jolt, tight);
  }
  private cable(w: World, m: Mesh) {
    if (w.rules & 1) return; const a = this.belt(w, 0), b = this.belt(w, 1), d = b[0] >= a[0] ? 1 : -1;
    for (const i of [0, 1]) if (w.p[i].setT > 0) this.peg(m, w, i);
    if (w.cut > 0) { for (const c of this.stubs) Rope.stub(m, c.p as unknown as V[]); Rope.knot(m, a, d); Rope.knot(m, b, -d); return; }
    if (this.rope.p.length === 0) return; const sp = w.p.find((f) => f.st === S.ATK && moveOf(f)?.slot === "SP"), mv = sp && moveOf(sp), shock = mv && mv.level !== "throw" && sp.t >= mv.s - 1 ? Math.max(0, 1 - Math.max(0, sp.t - mv.s - mv.a) / 5) : 0;
    const waves = w.p.filter((f) => f.waveV !== 0).map((f) => ({ x: f.waveX / U, h: 78 })); this.rope.draw(m, this.rope.points(waves), sp ? 1 : (w.hot / ROPE.hot) * this.taut, this.clock, shock, Math.floor(this.clock / 3)); Rope.knot(m, a, d); Rope.knot(m, b, -d);
  }
  taut = 0; stubs = [new Chain(8, 14, 0.95, 0.62, 0.02), new Chain(8, 14, 0.95, 0.62, 0.02)];
  private feet(m: Mesh, w: World, i: number) { const f = w.p[i], a = this.actors[i]; if (!a?.j) return; const k = Math.max(0.35, 1 - f.y / U / 420), lying = f.st === S.DOWN, r = castOf(f).width * (lying ? 3 : 1.75) * k, x = f.x / U + (a.off[0] ?? 0), e = (g: number): V[] => Array.from({ length: 20 }, (_, n) => [x + Math.cos(n * 0.3142) * r * g, -3 + Math.sin(n * 0.3142) * 9 * k * g]); m.poly(e(1), [0.42, 0.3, 0.2], MAT.SHADOW);
    if (f.y === 0 && f.drag > 3 && a.st !== S.REEL && f.st !== S.REEL && !["ride", "zip"].includes(moveOf(f)?.special ?? "")) { const back = -Math.sign(f.dragV), pen = this.pen(f, this.temp, a.j); for (const q of [a.j.anN, a.j.anF]) { const c = pen.w(q)[0]; for (const y of [-11, -4]) stroke(m, [[c, y], [c + back * 60, y + 1], [c + back * 130, y]], [2.4, 1.8, 0.4], INK, MAT.FLAT, 1); for (let n = 0; n < 6; n++) { const r = r1(n * 3.7 + Math.floor(this.clock / 3)), px = c + back * (8 + n * 17), h = (30 - n * 4) * (0.5 + r), g = 6 + r * 7; for (const [k, col] of [[2.6, INK], [0, PAPER]] as const) m.tri([px - g - k, h - 4 - k * 0.6], [px + back * (g + 8 + k), h + 5 + r * 8], [px + g * 0.6 + k, h - 6 - k], col, MAT.FLAT); } } }
  }
  private blast(m: Mesh, f: Fx) {
    const q = f.t / f.life, sz = [58, 80, 118, 172][f.w], n = [7, 9, 11, 14][f.w], hub = sz * 0.34 * (0.7 + q * 0.7);
    for (const [g, c] of [[1.12, INK], [1, f.w > 1 ? LAMP_C : PAPER]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r1(f.seed) * 6, fwd = 0.72 + 0.5 * Math.cos(a) * f.dir, l = hub + sz * (0.55 + r1(i * 3 + f.seed) * 0.6) * fwd * (1 - q * q) * g, w = (0.1 + f.w * 0.012) * g; m.tri([f.x + Math.cos(a - w) * hub, f.y + Math.sin(a - w) * hub], [f.x + Math.cos(a) * l * 1.2, f.y + Math.sin(a) * l], [f.x + Math.cos(a + w) * hub, f.y + Math.sin(a + w) * hub], c, MAT.FLAT); }
  }
  private spark(m: Mesh, f: Fx) {
    const q = f.t / f.life, sz = [15, 18, 22, 27][f.w] * (f.t < 2 ? 1.35 : 1 - q), x = f.x - f.dir * 6, y = f.y; if (q < 0.7) for (const [g, c] of [[1.35, INK], [1, PAPER], [0.5, LAMP_C]] as const) { const p: V[] = []; for (let i = 0; i < 12; i++) { const a = i * 0.5236 + f.seed, r = sz * g * (i % 2 ? 0.42 : 1.15 + r1(i + f.seed) * 0.4); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = 0; i < 12; i++) m.tri([x, y], p[i], p[(i + 1) % 12], c, MAT.FLAT); }
    for (let i = 0; i < 3 + f.w * 3; i++) { const a = r1(i + f.seed) * 2.4 - 1.2, d = (26 + f.w * 16) * (0.6 + q * 2.6) * (0.7 + r1(i * 7 + f.seed)), z = (1 - q) * (2.2 + f.w * 1.5), px = f.x + Math.cos(a) * d * f.dir, py = f.y + Math.sin(a) * d - q * q * 60; m.quad([px - z * 1.6, py], [px, py - z * 0.7], [px + z * 1.6, py], [px, py + z * 0.7], i % 2 ? RUST : INK, MAT.FLAT); }
  }
  private effects(w: World, m: Mesh, floor: boolean) {
    for (const f of this.fx) {
      const q = f.t / f.life;
      if (floor) {
        continue;
      }
      if (f.k === "word") { const z = 46 + Math.max(0, 5 - f.t) * 9, t = f.s ?? "", wide = measure(t, z), half = this.cam.w / 2, y = Math.min(f.y, this.cam.y + this.cam.w * 0.28125 * 0.68 - z - 8) + q * 8, sit = f.w === 1, edge = sit ? 20 : this.cam.w * 0.145, fit = (v: number) => Math.max(this.cam.x - half + edge, Math.min(this.cam.x + half - edge - wide, v)), clash = (v: number) => w.p.reduce((n, o) => n + (((o.y + bodyHeight(o)) / U + 16 > y) ? Math.max(0, wide / 2 + 62 - Math.abs(v + wide / 2 - o.x / U)) : 0), 0), spots = [f.x - wide / 2, ...w.p.flatMap((o) => [o.x / U + 66, o.x / U - 66 - wide])].map(fit); if (sit) f.at = fit(f.x - wide / 2); else if (f.at === undefined || clash(f.at) > 24) f.at = spots.reduce((v, u) => (clash(u) < clash(v) - 12 ? u : v)); const x = f.at; if (f.t < f.life - 4 || f.t % 2) { letters(m, t, x, y, z, INK, MAT.FLAT, 7, 0.12); letters(m, t, x, y, z, LAMP_C, MAT.FLAT, 0, 0.12); } }
      if (f.k === "dig") { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = f.x + s * (22 + i * 9), h = (10 + r1(i + f.seed) * 20) * (1 - q); stroke(m, [[x, 2], [x + s * (8 + h * 0.6), 4 + h]], [4.4 * (1 - q), 0.6], INK, MAT.FLAT, 1); } }
      if (f.k === "snap") for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, r = 40 + q * 80; stroke(m, [[f.x + Math.cos(a) * r, f.y + Math.sin(a) * r], [f.x + Math.cos(a) * (r + 46 * (1 - q)), f.y + Math.sin(a) * (r + 46 * (1 - q))]], [5 * (1 - q), 0.5], i % 2 ? RUST : INK, MAT.FLAT, 1); }
      if (f.k === "block") { for (let i = 0; i < 3; i++) { const r = 20 + i * 9 + q * 26 + f.w * 5, p: V[] = []; for (let a = -3; a <= 3; a++) p.push([f.x - f.dir * 14 + Math.cos(a * 0.3) * r * f.dir * -1 + f.dir * 30, f.y + Math.sin(a * 0.3) * r * 1.25]); stroke(m, p, [0.4, 2, 3.4, 3.8, 3.4, 2, 0.4].map((v) => v * (1 - q) + 0.9), INK, MAT.FLAT, 2); stroke(m, p, [0.2, 1.2, 2.2, 2.6, 2.2, 1.2, 0.2].map((v) => v * (1 - q)), i === 1 ? SEA : PAPER, MAT.FLAT, 2); } }
      if (f.k === "dust") for (let i = 0; i < 2 + f.w; i++) { const s = i % 2 ? 1 : -1, x = f.x + s * (16 + q * (30 + i * 12 + f.w * 9)), z = (9 + f.w * 2 + r1(i + f.seed) * 5) * (1 - q * q), h = z * (0.7 + q * 0.5), at = (g: number): V[] => [[x + s * z * 2.2 * g, 0], [x + s * z * 1.5 * g, h * 0.5 * g], [x + s * z * 0.7 * g, h * 0.62 * g], [x + s * z * 0.1 * g, h * g], [x - s * z * 0.7 * g, h * 0.5 * g], [x - s * z * 1.1 * g, 0]]; m.poly(at(1), INK, MAT.LINE); m.poly(at(0.76), PAPER, MAT.BODY); }
      if (f.k === "gust") for (let i = 0; i < 5; i++) { const y = f.y - 70 + i * 40, x0 = f.x + f.dir * (30 + q * 420 + r1(i) * 60), p: V[] = []; for (let a = 0; a < 7; a++) p.push([x0 - f.dir * a * 26 * (1 - q * 0.4), y + q * 60 + Math.sin(a * 0.9 + i) * 8]); if (f.dir) stroke(m, p, [0.3, 1.8, 2.4, 2, 1.4, 0.8, 0.2].map((v) => v * (1 - q)), i % 2 ? PAPER : INK, MAT.FLAT, 2); }
      if (f.k === "throw") { const r = 20 + q * 50; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.4; stroke(m, [[f.x + Math.cos(a) * r, f.y + Math.sin(a) * r], [f.x + Math.cos(a) * (r + 22 * (1 - q)), f.y + Math.sin(a) * (r + 22 * (1 - q))]], [3.4 * (1 - q), 0.4], f.w === 2 ? SEA : INK, MAT.FLAT, 1); } }
      if (f.k === "ring" && f.t < 26) { const r = 30 + q * 330; for (let i = 0; i < 26; i++) { const a = i * 0.2417; m.tri([f.x + Math.cos(a - 0.02) * (r + 60), f.y + Math.sin(a - 0.02) * (r + 60)], [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r], [f.x + Math.cos(a + 0.02) * (r + 60), f.y + Math.sin(a + 0.02) * (r + 60)], INK, MAT.FLAT); } }
    }
    if (!floor) for (const i of [0, 1] as const) if (w.p[i].ch !== 3) this.grand(w, m, i);
  }
  private soot(w: World, m: Mesh, i: number) {
    const f = w.p[i], mv = moveOf(f); if (!mv || mv.slot !== "SP" || f.st !== S.ATK || f.ch !== 2) return; const x = f.x / U, d = f.face, t = f.t - mv.s, last = mv.a + 8, D = DRESS[2][this.skins[i]], n = Math.floor(this.clock / 3), J = (s: number) => r1(s + n * 7.7) - 0.5;
    if (t >= -2 && t < last) for (const pass of [0, 1]) for (let k = 0; k < 11; k++) { const u = k / 11, px = x - d * (16 + u * 200) + J(k) * 18, py = 34 + r1(k * 5.1) * 104 + J(k + 9) * 12, z = (31 - u * 20) * (0.75 + r1(k * 2) * 0.5) * (pass ? 1 : 1.16), p: V[] = []; for (let e = 0; e < 20; e++) { const g = e * 0.31416, s = z * (0.86 + 0.16 * Math.abs(Math.sin(g * 2.5 + k))); p.push([px + Math.cos(g) * s, py + Math.sin(g) * s * 0.92]); } m.poly(p, pass ? (k % 4 === 3 ? D.main : [0.27, 0.24, 0.21]) : INK, MAT.FLAT); }
  }
  private grand(w: World, m: Mesh, i: 0 | 1) {
    const f = w.p[i], mv = moveOf(f), a = this.actors[i]; if (!mv || mv.slot !== "SP" || f.st !== S.ATK || !a?.j) return; const d = f.face, t = f.t - mv.s, last = mv.a + 8, D = DRESS[f.ch][this.skins[i]];
    if (f.ch === 3 && t >= -4 && t < last) for (let k = 0; k < 4; k++) { const lt = t - k * (mv.gap ?? 7) + 4; if (lt < 0 || lt > 22) continue; const cx = w.p[1 - i].x / U + d * (k - 1.5) * 40, drop = Math.min(1, lt / 4), y0 = 470 - drop * 470 + (lt > 14 ? (lt - 14) * 40 : 0), wd = 27; m.poly([[cx - wd - 3, 500], [cx + wd + 3, 500], [cx + wd + 3, y0 + 14], [cx + 10, y0 - 4], [cx, y0 + 8], [cx - 12, y0 - 4], [cx - wd - 3, y0 + 14]], INK, MAT.FLAT); m.poly([[cx - wd, 500], [cx + wd, 500], [cx + wd, y0 + 16], [cx + 10, y0 + 1], [cx, y0 + 12], [cx - 12, y0 + 1], [cx - wd, y0 + 16]], k % 2 ? D.main : RUST, MAT.FLAT); for (const s of [-15, -4, 9, 19]) stroke(m, [[cx + s, y0 + 26], [cx + s + 2, 500]], [2.6, 0.8], INK, MAT.FLAT, 1); }
  }
  private trail(m: Mesh, f: Fighter, a: Actor, c: Rgb) {
    const mv = moveOf(f); if (!mv || a.arcT > 5 || a.arc.length < 3 || Math.hypot(a.arc[0][0] - a.arc[8][0], a.arc[0][1] - a.arc[8][1]) < 46 || mv.slot === "SP" || mv.slot === "4C" && f.ch === 3) return; const pen = this.pen(f, m, a.j!), w = 6 + mv.dmg * 0.12, q = a.arcT / 6;
    let run = 0; for (let i = 1; i < a.arc.length; i++) run += Math.hypot(a.arc[i][0] - a.arc[i - 1][0], a.arc[i][1] - a.arc[i - 1][1]); const s0 = a.arc[0], s1 = a.arc[a.arc.length - 1], chord = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
    if (chord / run > 0.94) { const nx = -(s1[1] - s0[1]) / chord, ny = (s1[0] - s0[0]) / chord; for (const [o, l] of [[13, 0.8], [-12, 1], [21, 0.5]] as const) { const p = [0, 0.5, 1].map((u) => { const v = 1 - (1 - u) * l * (1 - q); return pen.w([s0[0] + (s1[0] - s0[0]) * v + nx * o - 14 * (u === 1 ? 1 : 0), s0[1] + (s1[1] - s0[1]) * v + ny * o]); }); stroke(m, p, [0.4, 3.4, 1], INK, MAT.FLAT, 3); stroke(m, p, [0.2, 1.7, 0.4], PAPER, MAT.FLAT, 3); } return; }
    crescent(m, a.arc.map(pen.w), q * 0.9, w * (1 - q * 0.55), [[1.28, INK], [1, PAPER], [0.42, c]], MAT.FLAT);
  }
  private strings(m: Mesh, i: number) { const a = this.actors[i], v = this.actors[1 - i]; if (!a.j || !v.j || !a.f || !v.f) return; const p = this.pen(a.f, m, a.j), q = this.pen(v.f, m, v.j); for (const [h, t] of [[a.j.haN, v.j.haN], [a.j.haF, v.j.haF], [a.j.haN, v.j.head], [a.j.haF, v.j.neck]] as const) { const s = p.w(h), e = q.w(t); stroke(m, [s, [(s[0] + e[0]) / 2 + 3, (s[1] + e[1]) / 2], e], [2.6, 2.6, 2.6], INK, MAT.FLAT, 4); stroke(m, [s, [(s[0] + e[0]) / 2 + 3, (s[1] + e[1]) / 2], e], [1, 1, 1], PAPER, MAT.FLAT, 4); } }
  private reel(w: World, m: Mesh, i: number) { const f = w.p[i], mv = moveOf(f), a = this.actors[i], v = this.actors[1 - i]; if (f.ch !== 3 || mv?.slot !== "4C" || f.st !== S.ATK || f.t < mv.s - 1 || f.t > mv.s + mv.a + 6 || !a.j || !v.j || !v.f) return; const q = this.pen(f, m, a.j), h = q.w(a.j.haN), o = this.pen(v.f, m, v.j), ends = f.contact ? [o.w(v.j.chest), o.w(v.j.haN), o.w(v.j.knN)] : [0, 1, 2].map((k) => q.w([mv.box[1], 38 + k * 15])); for (const e of ends) for (const [g, c] of [[2.5, INK], [1, PAPER]] as const) stroke(m, [h, [(h[0] + e[0]) / 2, (h[1] + e[1]) / 2 - (f.contact ? 0 : 7)], e], [g, g, g], c, MAT.FLAT, 5); }
  private debug(m: Mesh, w: World) {
    const box = (b: readonly number[], c: Rgb) => { const [x0, x1, y0, y1] = b.map((v) => v / U); for (const [a, d, e, f] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) stroke(m, [[a, d], [e, f]], [1.6, 1.6], c, MAT.FLAT, 1); };
    for (const f of w.p) { for (const h of hurtBoxes(f)) box(h, SEA); const h = hitBox(f); if (h) { box(h, RUST); } if (tied(w)) box([f.x - 14 * U, f.x + 14 * U, 0, 8 * U], planted(f) ? SEA : RUST); }
  }
  render(w: World, width: number, height: number, tone = 1) {
    this.gpu.size(width, height); const b = this.body, sh = this.shade; b.reset(); sh.reset(); const lamp = LIGHT[this.stageId] ?? LIGHT[0]; b.light = lamp; sh.light = lamp; b.line = 2.5; b.depth = 1; sh.depth = 1;
    this.effects(w, sh, true);
    const big = w.p.findIndex((f) => f.ch === 1), order = big >= 0 && w.p[1 - big].ch !== 1 ? [big, 1 - big] : this.lead === 0 ? [1, 0] : [0, 1];
    for (const i of order) this.feet(sh, w, i);
    for (const e of this.fx) if (e.k === "hit") this.blast(b, e); for (const i of order) { const a = this.actors[i]; if (a?.j) this.trail(b, w.p[i], a, DRESS[w.p[i].ch][this.skins[i]].accent); if (w.p[i].ch === 3) this.grand(w, b, i as 0 | 1); }
    const near = w.cut === 0 && w.hot < 12 && this.tug[1] === 0 && Math.hypot(w.p[0].x - w.p[1].x, w.p[0].y - w.p[1].y) < 150 * U;
    order.forEach((i) => {
      const f = w.p[i], a = this.actors[i]; if (!a?.j) return; const d = DRESS[f.ch][this.skins[i]], ready = superReady(w, f) && f.st !== S.DOWN && w.phase === PHASE.FIGHT, t = this.temp, pen = this.pen(f, t, a.j), loose = haulable(w, i);
      this.soot(w, b, i); if (ready) this.ember(b, this.pen(f, b, a.j), a.j, f);
      t.reset(); t.light = lamp; t.line = 2.5; PAINT[f.ch](pen, a.j, d, a.wear);
      if (this.darkness < 0.5) this.rim(b, t, loose ? 7.5 : 3.2, loose ? LAMP_C : PAPER);
      if (a.flash > 0) for (let v = 0; v < t.n; v++) t.data[v * STRIDE + 10] = 1; b.append(t);
    });
    if (near) { const p = this.belt(w, 0), q = this.belt(w, 1), d = q[0] >= p[0] ? 1 : -1; Rope.knot(b, p, d); Rope.knot(b, q, -d); }
    this.cable(w, b); for (const e of this.fx) if (e.k === "hit") this.spark(b, e); w.p.forEach((_, i) => { if (holding(w, i) === THROWS["3T"]) this.strings(b, i); });
    w.p.forEach((_, i) => this.reel(w, b, i)); this.effects(w, b, false); if (this.boxes) this.debug(b, w);
    const sx = this.reduce ? 0 : this.shake * Math.sin(this.clock * 2.4), sy = this.reduce ? 0 : this.shake * Math.cos(this.clock * 3.1) * 0.7, half = this.cam.w / 2; if (this.overlay) { const vh = (half * height) / width, u = (half * 2) / ((900 * width) / height); b.depth = 1; this.overlay(b, { x: this.cam.x - half + sx, y: this.cam.y + vh + sy, k: u, w: (900 * width) / height }); } const look: Look = { cam: [this.cam.x, this.cam.y, half, (half * height) / width], shake: [sx, sy], lamp: [lamp[0], lamp[1]], dark: this.darkness, time: this.clock / 60, flash: 0.6, boil: Math.floor(this.clock / 7) % 5, tone };
    this.gpu.draw([this.stage], [sh, b], look);
  }
  private rim(m: Mesh, t: Mesh, g: number, c: Rgb) { const d = t.data; for (let i = 0; i < t.n; i++) { const o = i * STRIDE; if (d[o + 9] !== MAT.LINE || (d[o + 2] === 0 && d[o + 3] === 0 && d[o + 5] !== 0)) continue; m.v(d[o] + d[o + 2] * g, d[o + 1] + d[o + 3] * g, 0, 0, 0, 0, c, MAT.FLAT); } }
  private ember(m: Mesh, pen: Pen, j: Joints, f: Fighter) { const h = bodyHeight(f) / U; for (let i = 0; i < 9; i++) { const t = ((this.clock * 1.6 + i * 31) % 90) / 90, x = (r1(i * 3.3) - 0.5) * 84, y = t * h * 1.15, z = (1 - t) * 4.4 + 0.6, p = pen.w([x + Math.sin(t * 7 + i) * 7, y]); m.quad([p[0] - z, p[1]], [p[0], p[1] - z * 1.7], [p[0] + z, p[1]], [p[0], p[1] + z * 1.7], INK, MAT.FLAT); const q = z * 0.6; m.quad([p[0] - q, p[1]], [p[0], p[1] - q * 1.7], [p[0] + q, p[1]], [p[0], p[1] + q * 1.7], LAMP_C, MAT.FLAT); } void j; }
  private peg(m: Mesh, w: World, i: number) { const f = w.p[i], x = f.setX / U, k = f.setT < 90 && this.clock % 10 < 4 ? 4 : 0; m.poly([[x - 15, 52], [x + 13, 50 + k], [x + 7, -6], [x - 7, -6]], INK, MAT.FLAT); m.poly([[x - 11, 48], [x + 9, 46 + k], [x + 4, -3], [x - 4, -3]], [0.66, 0.44, 0.23], MAT.FLAT); m.poly([[x - 19, 60], [x + 18, 57], [x + 15, 45], [x - 17, 47]], INK, MAT.FLAT); m.poly([[x - 15, 56], [x + 14, 54], [x + 12, 48], [x - 13, 50]], [0.8, 0.6, 0.36], MAT.FLAT); stroke(m, [[x - 2, 38], [x, 8]], [1.4, 0.8], INK, MAT.FLAT, 1); }
}
