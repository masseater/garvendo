import { bodyHeight, castOf, hitBox, hurtBoxes, isActive, lit, moveOf, shadowSpan, superReady } from "../sim/world.ts";
import { PHASE, S, type Event, type Fighter, type World } from "../sim/types.ts";
import { LAMP, U } from "../tuning.ts";
import { at, Group, MAT, Mesh, STRIDE, stroke, type V } from "./geo.ts";
import { Gpu, type Look } from "./gl.ts";
import { letters, measure } from "./type.ts";
import { draw, holding, sweep } from "./motion.ts";
import { crescent, LANE, lay, limbOf, pointOf, silhouette, striking, type Limb, place, settle, stamp, type Cast } from "./umbra.ts";
import { INK, IRON, LAMP_C, PAPER, RUST, DRESS, SEA, type Rgb } from "./palette.ts";
import { PAINT, Pen, stepWear, wear, type Wear } from "./paint.ts";
import { mix, ON, THROWS, X, type Pose, type Zone } from "./pose.ts";
import { FRAMES, solve, type Joints } from "./rig.ts";
import { makeStage } from "./stage.ts";
import type { View } from "../app/hud.ts";
type Fx = { k: "hit" | "block" | "shadow" | "dust" | "ring" | "gust" | "throw" | "warp"; x: number; y: number; dir: number; w: number; t: number; life: number; seed: number; c: Rgb };
type Actor = { wear: Wear; pose: Pose | null; st: number; mv: number; j: Joints | null; arc: V[]; arcT: number; ch: number; flash: number; jolt: number; joltX: number; echo: number; blow: { z: Zone; w: number }; off: V; fell: boolean; slot: number; f: Fighter | null };
const actor = (ch: number): Actor => ({ wear: wear(ch), pose: null, st: -1, mv: -1, j: null, arc: [], arcT: 99, ch, flash: 0, jolt: 0, joltX: 0, echo: 0, blow: { z: "head", w: 1 }, off: [0, 0], fell: false, slot: -1, f: null });
const r1 = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
export const BASE = 865, FLOOR = 108;
export const lampY = (w: World) => 298 - (LAMP.height - w.lampH) / U * 0.55;
export class Scene {
  stage: Mesh; body = new Mesh(80000); shade = new Mesh(60000); temp = new Mesh(60000); fx: Fx[] = []; actors: Actor[] = []; cam = { x: 850, y: BASE * 0.28125 - FLOOR, w: BASE }; overlay: ((m: Mesh, v: View) => void) | null = null; shot: { x: number; y: number; w: number } | null = null; shake = 0; clock = 0; skins: [number, number] = [0, 0]; boxes = false; darkness = 0; lampSwing = 0; lampVel = 0; lastLampV = 0; glow = 1; lead: 0 | 1 = 0; still = false; base = BASE; portrait: { ch: number; t: number; who: number } | null = null; stageId = -1; reduce = false;
  constructor(public gpu: Gpu, stage = 0) { this.stage = makeStage(stage); this.stageId = stage; }
  setStage(i: number) { if (i === this.stageId) return; this.gpu.drop(this.stage); this.stage = makeStage(i); this.stageId = i; }
  reset(w: World, skins: [number, number]) { this.skins = skins; this.fx = []; this.actors = w.p.map((f) => actor(f.ch)); this.darkness = 0; this.shake = 0; this.cam = { x: 850, y: this.base * 0.28125 - FLOOR, w: this.base }; }
  events(w: World, ev: Event[]) {
    for (const e of ev) {
      const x = e.x / U, y = e.y / U, c = e.who >= 0 && e.who < 2 ? DRESS[w.p[e.who].ch][this.skins[e.who]].main : PAPER, push = (k: Fx["k"], life: number, wt = e.w, yy = y, dx = 0) => this.fx.push({ k, x: x + dx, y: yy, dir: e.dir || 1, w: wt, t: 0, life, seed: (w.f * 13 + x) % 997, c });
      if (e.k === "hit") { if (e.via === "body") push("hit", 11 + e.w * 2, e.w, this.actors[1 - e.who]?.st === S.THROWN ? 26 : y, this.actors[1 - e.who]?.off[0] ?? 0); else push("shadow", 18 + e.w * 2, e.w, 0); this.shake = Math.max(this.shake, [1.5, 3, 6, 10][e.w]); const v = this.actors[1 - e.who]; if (v) { if (e.via === "body") v.flash = 2; else v.echo = 9 + e.w * 2; const tall = castOf(w.p[1 - e.who]).height, k = y / tall; v.blow = { z: e.via !== "body" ? "yank" : v.st === S.THROWN ? "slam" : k > 0.66 ? "head" : k > 0.3 ? "gut" : "leg", w: e.w }; if (e.via !== "body") { v.jolt = 16 + e.w * 3; v.joltX = x; } } this.lead = e.who as 0 | 1; }
      else if (e.k === "block") { push(e.via === "body" ? "block" : "shadow", 10, e.via === "body" ? e.w : 0, e.via === "body" ? y : 0); this.shake = Math.max(this.shake, [0.6, 1.2, 2.4, 4][e.w]); }
      else if (e.k === "land" || e.k === "dash" || e.k === "jump") push("dust", 14, e.k === "land" ? e.w : 0, 0);
      else if (e.k === "down") { push("dust", 20, 3, 0); this.shake = Math.max(this.shake, 5); }
      else if (e.k === "gust") push("gust", 18); else if (e.k === "throw" || e.k === "tech") push("throw", 14, e.k === "tech" ? 2 : 1); else if (e.k === "warp" || e.k === "plant") push("warp", 22, 1, 0); else if (e.k === "super") { push("ring", 30, 3); this.portrait = { ch: w.p[e.who].ch, t: 0, who: e.who }; this.lead = e.who as 0 | 1; }
      else if (e.k === "ko") this.shake = 14;
    }
  }
  advance(w: World) {
    this.clock++; if (!this.actors.length) this.reset(w, this.skins);
    for (const f of this.fx) f.t++; this.fx = this.fx.filter((f) => f.t < f.life);
    if (w.stop === 0) this.shake *= 0.82; if (this.shake < 0.2) this.shake = 0; if (this.portrait && ++this.portrait.t > 44) this.portrait = null;
    const goal = w.dark > 0 ? 1 : 0; this.darkness += Math.max(-0.12, Math.min(0.34, goal - this.darkness));
    this.lampVel += (w.lampV - this.lastLampV) * -0.00011 - this.lampSwing * 0.03; this.lampVel *= 0.965; this.lampSwing += this.lampVel; this.lastLampV = w.lampV;
    const hold = w.stop > 0 || w.freeze > 0;
    w.p.forEach((f, i) => {
      let a = this.actors[i]; if (a.ch !== f.ch) a = this.actors[i] = actor(f.ch);
      if (a.flash > 0) a.flash--; if (a.echo > 0) a.echo--; if (a.jolt > 0) a.jolt--;
      const d = draw(w, i, this.clock + i * 37, a.blow), jolt = a.st !== f.st, fast = f.st === S.ATK || f.st === S.HIT || f.st === S.AIRHIT || f.st === S.BLOCK || f.mv >= 0;
      if (a.st === S.THROWN && f.st === S.AIRHIT) { a.fell = true; a.off = [a.off[0], a.off[1] - f.y / U]; } if (!hold || f.st !== S.AIRHIT) a.fell = false;
      if (!a.fell) a.pose = a.pose === null ? d.pose : fast && f.t > 2 ? d.pose : mix(a.pose, d.pose, jolt || fast ? 0.7 : 0.34); a.st = f.st;
      a.f = f; if (f.st !== S.THROWN && !a.fell) { a.off = [a.off[0] * 0.87, a.off[1] * 0.8]; if (Math.hypot(a.off[0], a.off[1]) < 1) a.off = [0, 0]; } const p = a.pose!.slice(); if (hold && (f.st === S.HIT || f.st === S.AIRHIT || f.st === S.BLOCK)) { const q = (w.stop % 2 ? 1 : -1) * Math.min(3 + a.blow.w * 2, w.stop * 0.8); p[X.px] += q; p[X.hd] += q * 1.2; }
      let j = solve(FRAMES[f.ch], p, f.y === 0); const mv = moveOf(f);
      if (mv && mv.dmg > 0 && mv.level !== "throw" && (f.st === S.ATK || f.st === S.AIR) && f.t >= mv.s && f.t < mv.s + mv.a + 6 && !(f.ch === 3 && mv.slot === "4C")) {
        const o = w.p[1 - i], l = limbOf(f.ch, mv.slot, j), gap = ((o.x - f.x) * f.face) / U - castOf(o).width * 0.45, over = pointOf(l, j)[0] + (l === "tip" ? 10 : 0) - gap, fade = Math.max(0, Math.min(1, (mv.s + mv.a + 6 - f.t) / 5));
        if (gap > 0 && over > 0 && Math.abs(o.y - f.y) < 130 * U) { const cut = Math.min(over, l === "tip" || l === "butt" ? 84 : 66) * fade, arm = (FRAMES[f.ch].upper + FRAMES[f.ch].fore) / 100, leg = (FRAMES[f.ch].thigh + FRAMES[f.ch].shin) / 100, lead = Math.min(20, cut * 0.35); p[X.px] -= lead; const rest = cut - lead; if (l === "anN") p[X.nfx] -= cut / leg; else if (l === "anF") p[X.ffx] -= cut / leg; else { if (l !== "haF") p[X.nhx] -= rest / arm; if (l !== "haN" && p[X.fhx] !== ON) p[X.fhx] -= rest / arm; } j = solve(FRAMES[f.ch], p, f.y === 0); }
      }
      j.ward = f.st === S.BLOCK || f.guard > 0; a.j = j;
      const live = mv && mv.dmg > 0 && mv.level !== "throw" && (f.st === S.ATK || f.st === S.AIR) && f.t >= mv.s && f.t < mv.s + mv.a;
      if (!live) { a.arcT = 99; a.slot = -1; } else { const l = limbOf(f.ch, mv.slot, j), now = pointOf(l, j); if (a.slot !== f.mv) { a.slot = f.mv; a.arcT = 0; a.arc = sweep(w, i).map((q) => pointOf(l, solve(FRAMES[f.ch], q))); } else if (!hold) a.arcT++; const end = a.arc[a.arc.length - 1], dx = now[0] - end[0], dy = now[1] - end[1]; a.arc = a.arc.map((q) => [q[0] + dx, q[1] + dy]); }
    });
    w.p.forEach((f, i) => { const th = holding(w, i); if (!th) return; const o = w.p[1 - i], a = this.actors[i], v = this.actors[1 - i], j = a.j!, k = v.j!, t = f.t - moveOf(f)!.s - moveOf(f)!.a, m = th.grip === "tip" ? j.tip : th.grip === "anN" ? j.anN : [(j.haN[0] + j.haF[0]) / 2, (j.haN[1] + j.haF[1]) / 2 - (th.grip === "strings" ? 34 : 0)] as V; v.off = [0, 0]; const g = this.pen(f, this.body, j).w(m), h = this.pen(o, this.body, k).w(k[th.hang]), u = Math.min(1, t / th.me[0][0]); v.off = [(g[0] - h[0]) * u, (g[1] - h[1]) * u]; const sl = Math.max(0, Math.min(1, (t - 14) / 5)), my = this.pen(o, this.body, k).w(k.mid)[1]; v.off = [v.off[0], v.off[1] + (30 - my) * sl * sl]; });
    w.p.forEach((f, i) => { const a = this.actors[i], j = a.j!, pen = this.pen(f, this.body, j);
      stepWear(f.ch, pen, j, a.wear, (w.lampV / U) * 0.32 + (f.vx / U) * -0.1, f.y > 0 ? Math.max(-0.4, Math.min(1.1, 0.35 - f.vy / 1500)) : 0, hold && !(f.st === S.HIT || f.st === S.AIRHIT));
    });
    const [p, q] = w.p, a = Math.min(p.x, q.x) / U, b = Math.max(p.x, q.x) / U, mid = (a + b) / 2, lx = w.lampX / U, sup = w.freeze > 0, foc = w.p[this.lead], room = Math.max(this.base, b - a + 340), near = Math.max(mid - 740, Math.min(mid + 740, lx)), lo = Math.min(a - 170, w.dark ? a - 170 : near - 80), hi = Math.max(b + 170, w.dark ? b + 170 : near + 80), wide = Math.max(room, Math.min(1500, hi - lo)), tw = sup ? 700 : w.phase === PHASE.KO && w.phaseT < 60 ? 800 : wide;
    if (this.shot) { for (const q of ['x', 'y', 'w'] as const) this.cam[q] += (this.shot[q] - this.cam[q]) * 0.16; return; }
    this.cam.w += (tw - this.cam.w) * (sup ? 0.2 : 0.09); const half = this.cam.w / 2, tx = sup ? foc.x / U + foc.face * 40 : Math.max(b + 170 - half, Math.min(a - 170 + half, (lo + hi) / 2));
    this.cam.x += (Math.max(half - 60, Math.min(1760 - half, tx)) - this.cam.x) * (sup ? 0.2 : 0.12); this.cam.y += (this.cam.w * 0.28125 - FLOOR - this.cam.y) * 0.12;
    const lo2 = Math.min(a - 60, lx - 58), hi2 = Math.max(b + 60, lx + 58); if (hi2 - lo2 > this.cam.w) this.cam.w = hi2 - lo2; const hw = this.cam.w / 2; this.cam.x = Math.max(hi2 - hw, Math.min(lo2 + hw, this.cam.x)); this.cam.y = Math.max(this.cam.y, lampY(w) + 92 * (this.cam.w / BASE) - this.cam.w * 0.28125);
  }
  pen(f: Fighter, m: Mesh, j: Joints): Pen {
    let y = f.y / U; const low = Math.min(j.anN[1], j.anF[1], j.pelvis[1] - 14); if (f.st === S.DOWN) y += Math.max(0, 6 - Math.min(low, j.head[1] - 18)); const mv = moveOf(f), sink = f.ch === 3 && mv?.slot === "6C" && f.st === S.ATK ? (f.t < mv.s ? Math.max(0.06, 1 - Math.max(0, f.t - mv.s + 7) / 7) : Math.min(1, 0.12 + (f.t - mv.s) / 6)) : 1; const o = this.actors.find((a) => a.f === f)?.off ?? [0, 0]; return new Pen(m, f.x / U + o[0] - (f.ch === 1 ? f.face * 16 : 0), y + o[1], f.face, 2 - sink, sink);
  }
  private cast(w: World, i: number, sh: Mesh) {
    const f = w.p[i], a = this.actors[i], D = DRESS[f.ch][this.skins[i]]; if (!a?.j) return; const j = a.j, H = w.lampH / U, L = w.lampX / U, pen = this.pen(f, sh, j), W = (p: V) => pen.w(p), from = sh.n;
    if (f.y > 0 && !(f.st === S.AIRHIT && w.stop > 0 && f.y < 48 * U)) { const k = Math.max(0.4, 1 - f.y / U / 380), x = L + ((f.x / U - L) * H) / (H - Math.min(200, f.y / U)), r = castOf(f).width * 1.5 * k, e = (g: number): V[] => Array.from({ length: 18 }, (_, n) => [x + Math.cos(n * 0.349) * (r + g), LANE.top - 30 + Math.sin(n * 0.349) * (r * 0.3 + g * 0.6)]); sh.poly(e(2.6), PAPER, MAT.SHADOW); sh.poly(e(0), D.shadow, MAT.SHADOW); return; }
    const ready = superReady(w, f) && w.phase === PHASE.FIGHT && f.st !== S.DOWN, mv = moveOf(f), hot = mv && mv.dmg > 0 && !mv.noShadow && f.st === S.ATK && isActive(mv, f.t);
    const lash = a.echo > 0; silhouette(sh, f.ch, j, W, lash ? INK : ready ? LAMP_C : PAPER, lash ? MAT.FLAT : MAT.SHADOW, lash ? 8 : ready ? 7 : 3); silhouette(sh, f.ch, j, W, lash ? (a.echo % 6 < 3 ? PAPER : LAMP_C) : D.shadow, lash ? MAT.FLAT : MAT.SHADOW); const trunk = sh.n;
    const l: Limb = hot ? limbOf(f.ch, mv.slot, j) : "haN"; if (hot) { striking(sh, l, f.ch, j, W, PAPER, MAT.FLAT, 3.6); striking(sh, l, f.ch, j, W, RUST, MAT.FLAT, 0); }
    const q = a.jolt / 20, cast: Cast = { L, H, clamp: LAMP.clampY / U, foot: f.x / U, tall: bodyHeight(f) / U, bend: a.jolt > 0 ? (y) => (Math.floor(y / 17 + this.clock * 0.5) % 2 ? 1 : -1) * 13 * q : () => 0 };
    lay(sh, from, cast); if (hot) { const at = (p: V) => place(cast, ...W(p)), end = pointOf(l, j), root = l === "anN" ? j.hipN : l === "anF" ? j.hipF : j.shN; if (l === "both") { stamp(sh, f.ch, l, at(j.shF), at(j.haF), PAPER, RUST, INK, MAT.FLAT, 13); stamp(sh, f.ch, l, at(j.shN), at(j.haN), PAPER, RUST, INK, MAT.FLAT, -11); } else stamp(sh, f.ch, l, at(root), at(end), PAPER, RUST, INK, MAT.FLAT); }
    if (!a.jolt) { const [lo, hi] = shadowSpan(w, f); settle(sh, from, trunk, lo / U, hi / U); }
    if (a.jolt > 5) { const x1 = f.x / U, tip = a.joltX, u = Math.min(1, (22 - a.jolt) / 7), n = 9, y0 = LANE.top - 40, z: V[] = []; for (let k = 0; k <= n; k++) { const t = k / n; if (t > u) break; z.push([tip + (x1 - tip) * t, y0 + (k % 2 ? 11 : -11) * (k === n ? 0 : 1) + t * 26]); } if (z.length > 1) { stroke(sh, z, z.map(() => 7), INK, MAT.FLAT, 1); stroke(sh, z, z.map(() => 3.6), LAMP_C, MAT.FLAT, 1); } const g0 = 1 - Math.max(0, 14 - a.jolt) / 14; for (const [g, c] of [[1.2, INK], [1, PAPER]] as const) for (let k = 0; k < 11; k++) { const an = k * 0.5712 + 0.2, l = (52 + r1(k * 3 + a.joltX) * 52) * g, r = 15 + (1 - g0) * 24, cy = LANE.top - 44; sh.tri([tip + Math.cos(an - 0.2 * g) * r, cy + Math.sin(an - 0.2 * g) * r * 0.55], [tip + Math.cos(an) * (r + l * g0), cy + Math.sin(an) * (r + l * g0) * 0.55], [tip + Math.cos(an + 0.2 * g) * r, cy + Math.sin(an + 0.2 * g) * r * 0.55], c, MAT.FLAT); } }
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
        if (f.k === "warp") for (let i = 0; i < 3; i++) { const r = (18 + i * 16) * (0.4 + q * 1.3), p: V[] = []; for (let a = 0; a <= 16; a++) p.push([f.x + Math.cos(a * 0.3927) * r, -22 + Math.sin(a * 0.3927) * r * 0.32]); stroke(m, p, p.map(() => (1 - q) * 3), INK, MAT.FLAT, 1); }
        continue;
      }
      const struck = this.actors[1 - this.lead]?.f; if (f.k === "shadow" && f.life > 12 && struck) { const z = 54 + Math.max(0, 4 - f.t) * 8, long = measure("カゲ", z), x = struck.x / U + f.dir * 78 - (f.dir < 0 ? long : 0), y = 128; letters(m, "カゲ", x, y, z, INK, MAT.FLAT, 7, 0.12); letters(m, "カゲ", x, y, z, LAMP_C, MAT.FLAT, 0, 0.12); }
      if (f.k === "shadow") for (let i = 0; i < 5; i++) { const x = f.x + (r1(i + f.seed) - 0.5) * 50, h = (26 + f.w * 14) * (0.6 + r1(i * 5 + f.seed)) * Math.sin(Math.min(1, q * 1.5) * 3.14); m.tri([x - 5, -16], [x + (r1(i) - 0.5) * 22, -16 + h * 0.6], [x + 5, -16], INK, MAT.FLAT); }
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
    const f = w.p[i], mv = moveOf(f), a = this.actors[i]; if (!mv || mv.slot !== "SP" || f.st !== S.ATK || !a?.j) return; const x = f.x / U, d = f.face, t = f.t - mv.s, last = mv.a + 8, D = DRESS[f.ch][this.skins[i]], n = Math.floor(this.clock / 3), J = (s: number) => r1(s + n * 7.7) - 0.5;
    if (f.ch === 0 && t >= 0 && t < last) {
      const q = t < 1 ? 0.5 : 1 - Math.max(0, t - mv.a) / 10, tip = this.pen(f, m, a.j).w(a.j.tip), x0 = tip[0] - d * 6, x1 = Math.max(x0 * d + 30, x * d + 150 + 290 * Math.min(1, (t + 2) / 5)) * d, y = t < 0 ? 138 : tip[1], layer = (g: number, c: Rgb, sd: number) => { const top: V[] = [], bot: V[] = [], N = 9; for (let k = 0; k <= N; k++) { const u = k / N, px = x0 + (x1 - x0) * u, h = (10 + 52 * u) * g * q; top.push([px, y + h + J(k + sd) * 14 * g]); bot.push([px, y - h - J(k + sd + 20) * 14 * g]); } for (let k = 0; k < N; k++) m.quad(top[k], top[k + 1], bot[k + 1], bot[k], c, MAT.FLAT); };
      layer(1.2, INK, 1); layer(1.06, LAMP_C, 1); layer(0.66, PAPER, 5); for (let k = 0; k < 7; k++) { const u = r1(k + n) * 0.9, px = x0 + (x1 - x0) * u, h = (J(k * 3) * 1.5) * (10 + 52 * u); stroke(m, [[px, y + h], [px + d * 70, y + h * 1.25]], [0.4, 2.2], INK, MAT.FLAT, 1); }
    }
    if (f.ch === 1) { const o = w.p[1 - i], grab = f.grab === 1, reach = Math.max(0, Math.min(1, (t + 9) / 9)); if (t > -9 && (grab || t < 14)) { const hx = grab ? o.x / U : x + d * (40 + 150 * reach), up = grab ? Math.min(1, t / 10) : 0.12 + reach * 0.3, H = 210 * up, hand = (g: number, c: Rgb) => { for (let k = 0; k < 5; k++) { const s = k - 2, thumb = k === (d > 0 ? 0 : 4), bx = hx + s * 27, tip: V = [hx + s * (grab ? 17 : 38) + J(k) * 4, H * (thumb ? 0.6 : 1 - Math.abs(s) * 0.08)]; stroke(m, [[bx + s * 6, -18], [bx + s * 20, H * 0.45], tip], [15 + g, 13 + g, 5 + g], c, MAT.FLAT, 5); } }; hand(3.5, INK); hand(0, D.shadow); stroke(m, [[x + d * 20, -20], [(x + hx) / 2, -30], [hx, -20]], [9, 14, 30], D.shadow, MAT.FLAT, 5); } }
    if (f.ch === 3 && t >= -4 && t < last) for (let k = 0; k < 4; k++) { const lt = t - k * (mv.gap ?? 7) + 4; if (lt < 0 || lt > 22) continue; const cx = x + d * (104 + k * 44), drop = Math.min(1, lt / 4), y0 = 470 - drop * 470 + (lt > 14 ? (lt - 14) * 40 : 0), wd = 27; m.poly([[cx - wd - 3, 500], [cx + wd + 3, 500], [cx + wd + 3, y0 + 14], [cx + 10, y0 - 4], [cx, y0 + 8], [cx - 12, y0 - 4], [cx - wd - 3, y0 + 14]], INK, MAT.FLAT); m.poly([[cx - wd, 500], [cx + wd, 500], [cx + wd, y0 + 16], [cx + 10, y0 + 1], [cx, y0 + 12], [cx - 12, y0 + 1], [cx - wd, y0 + 16]], k % 2 ? D.main : RUST, MAT.FLAT); for (const s of [-15, -4, 9, 19]) stroke(m, [[cx + s, y0 + 26], [cx + s + 2, 500]], [2.6, 0.8], INK, MAT.FLAT, 1); }
  }
  private trail(m: Mesh, f: Fighter, a: Actor, c: Rgb) {
    const mv = moveOf(f); if (!mv || a.arcT > 5 || a.arc.length < 3 || Math.hypot(a.arc[0][0] - a.arc[8][0], a.arc[0][1] - a.arc[8][1]) < 46 || mv.slot === "SP" || mv.slot === "4C" && f.ch >= 2) return; const pen = this.pen(f, m, a.j!), w = 6 + mv.dmg * 0.12, q = a.arcT / 6;
    let run = 0; for (let i = 1; i < a.arc.length; i++) run += Math.hypot(a.arc[i][0] - a.arc[i - 1][0], a.arc[i][1] - a.arc[i - 1][1]); const s0 = a.arc[0], s1 = a.arc[a.arc.length - 1], chord = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
    if (chord / run > 0.94) { const nx = -(s1[1] - s0[1]) / chord, ny = (s1[0] - s0[0]) / chord; for (const [o, l] of [[13, 0.8], [-12, 1], [21, 0.5]] as const) { const p = [0, 0.5, 1].map((u) => { const v = 1 - (1 - u) * l * (1 - q); return pen.w([s0[0] + (s1[0] - s0[0]) * v + nx * o - 14 * (u === 1 ? 1 : 0), s0[1] + (s1[1] - s0[1]) * v + ny * o]); }); stroke(m, p, [0.4, 3.4, 1], INK, MAT.FLAT, 3); stroke(m, p, [0.2, 1.7, 0.4], PAPER, MAT.FLAT, 3); } return; }
    crescent(m, a.arc.map(pen.w), q * 0.9, w * (1 - q * 0.55), [[1.28, INK], [1, PAPER], [0.42, c]], MAT.FLAT);
  }
  private strings(m: Mesh, i: number) { const a = this.actors[i], v = this.actors[1 - i]; if (!a.j || !v.j || !a.f || !v.f) return; const p = this.pen(a.f, m, a.j), q = this.pen(v.f, m, v.j); for (const [h, t] of [[a.j.haN, v.j.haN], [a.j.haF, v.j.haF], [a.j.haN, v.j.head], [a.j.haF, v.j.neck]] as const) { const s = p.w(h), e = q.w(t); stroke(m, [s, [(s[0] + e[0]) / 2 + 3, (s[1] + e[1]) / 2], e], [2.6, 2.6, 2.6], INK, MAT.FLAT, 4); stroke(m, [s, [(s[0] + e[0]) / 2 + 3, (s[1] + e[1]) / 2], e], [1, 1, 1], PAPER, MAT.FLAT, 4); } }
  private reel(w: World, m: Mesh, i: number) { const f = w.p[i], mv = moveOf(f), a = this.actors[i], v = this.actors[1 - i]; if (f.ch !== 3 || mv?.slot !== "4C" || f.st !== S.ATK || f.t < mv.s - 1 || f.t > mv.s + mv.a + 6 || !a.j || !v.j || !v.f) return; const q = this.pen(f, m, a.j), h = q.w(a.j.haN), o = this.pen(v.f, m, v.j), ends = f.contact ? [o.w(v.j.chest), o.w(v.j.haN), o.w(v.j.knN)] : [0, 1, 2].map((k) => q.w([mv.box[1], 38 + k * 15])); for (const e of ends) for (const [g, c] of [[2.5, INK], [1, PAPER]] as const) stroke(m, [h, [(h[0] + e[0]) / 2, (h[1] + e[1]) / 2 - (f.contact ? 0 : 7)], e], [g, g, g], c, MAT.FLAT, 5); }
  private cord(m: Mesh, w: World, f: Fighter, a: Actor) {
    const mv = moveOf(f); if (!mv || f.st !== S.ATK || !a.j || w.dark > 0) return; const pull = mv.special === "lampBehind" || mv.special === "lower" || (mv.special === "gustB"); if (!pull || f.t < mv.s - 1 || f.t > mv.s + mv.a + 5) return;
    const h = this.pen(f, m, a.j).w(f.ch === 0 ? a.j.tip : f.ch === 2 ? a.j.haN : a.j.haN), x = w.lampX / U, y = lampY(w) + 30, mid: V = [(h[0] + x) / 2, (h[1] + y) / 2 - 6]; stroke(m, [h, mid, [x, y]], [3, 2.6, 2.6], INK, MAT.FLAT, 6); stroke(m, [h, mid, [x, y]], [1.2, 1, 1], LAMP_C, MAT.FLAT, 6);
  }
  private lampArt(m: Mesh, w: World) {
    const x = w.lampX / U, y = lampY(w), on = 1 - this.darkness, top: V = [x, 490], a = this.lampSwing, L = (px: number, py: number): V => at([x + Math.sin(a) * (490 - y) * 0.25, y], px, py, a * 0.7);
    m.depth = 1; m.light = [x, y]; const g0 = new Group(); g0.form([[x - 26, 484], [x + 26, 484], [x + 20, 514], [x - 20, 514]], IRON, 0, 1); g0.put(m, 2.2); for (const s of [-15, 15]) { const p: V[] = []; for (let i = 0; i < 10; i++) p.push([x + s + Math.cos(i * 0.628) * 7, 510 + Math.sin(i * 0.628) * 7]); m.poly(p, INK, MAT.LINE); }
    stroke(m, [top, L(0, 34)], [1.8, 1.8], INK, MAT.LINE, 1);
    if (on > 0.5) for (let i = 0; i < 18; i++) { const an = i * 0.349 + 0.1, r0 = 34, r = 54 + (i % 3) * 16 + Math.sin(this.clock * 0.13 + i * 2) * 5, o = L(0, 0), sp = 0.07; m.tri([o[0] + Math.cos(an - sp) * r0, o[1] + Math.sin(an - sp) * r0], [o[0] + Math.cos(an) * r, o[1] + Math.sin(an) * r], [o[0] + Math.cos(an + sp) * r0, o[1] + Math.sin(an + sp) * r0], LAMP_C, MAT.FLAT); }
    m.poly([L(-13, -20), L(13, -20), L(18, 2), L(12, 20), L(-12, 20), L(-18, 2)], INK, MAT.LINE); m.poly([L(-10.5, -17.5), L(10.5, -17.5), L(15, 2), L(10, 17), L(-10, 17), L(-15, 2)], on > 0.5 ? PAPER : [0.2, 0.17, 0.14], MAT.FLAT); if (on > 0.5) m.poly([L(-6, -14), L(6, -14), L(9, 0), L(0, 13 + Math.sin(this.clock * 0.3) * 2), L(-9, 0)], LAMP_C, MAT.FLAT);
    for (const s of [-1, 1]) stroke(m, [L(s * 5, 19), L(s * 8, 2), L(s * 5, -19)], [1.2, 1.2, 1.2], INK, MAT.LINE, 2); const g = new Group(); g.form([L(-22, 18), L(22, 18), L(8, 34), L(-8, 34)], IRON, 0, 1); g.form([L(-15, -26), L(15, -26), L(13, -18), L(-13, -18)], IRON, 0, 1); g.put(m, 2.2);
  }
  private debug(m: Mesh, w: World) {
    const box = (b: readonly number[], c: Rgb) => { const [x0, x1, y0, y1] = b.map((v) => v / U); for (const [a, d, e, f] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) stroke(m, [[a, d], [e, f]], [1.6, 1.6], c, MAT.FLAT, 1); };
    for (const f of w.p) { for (const h of hurtBoxes(f)) box(h, SEA); const h = hitBox(f); if (h) { box(h, RUST); } if (lit(w)) { const [a, b] = shadowSpan(w, f); box([a, b, (LANE.top - 96) * U, LANE.top * U], h ? RUST : SEA); } }
  }
  render(w: World, width: number, height: number, tone = 1) {
    this.gpu.size(width, height); const b = this.body, sh = this.shade; b.reset(); sh.reset(); const lamp: V = [w.lampX / U, lampY(w)]; b.light = lamp; sh.light = lamp; b.line = 2.5; b.depth = 1; sh.depth = 1;
    this.effects(w, sh, true);
    const order = this.lead === 0 ? [1, 0] : [0, 1];
    if (lit(w) || this.darkness < 0.5) for (const i of order) { this.cast(w, i, sh); if (w.p[i].setT > 0) this.planted(sh, w, i, DRESS[w.p[i].ch][this.skins[i]].shadow); }
    for (const i of order) this.cord(b, w, w.p[i], this.actors[i]);
    this.lampArt(b, w); for (const e of this.fx) if (e.k === "hit") this.blast(b, e); for (const i of order) { const a = this.actors[i]; if (a?.j) this.trail(b, w.p[i], a, DRESS[w.p[i].ch][this.skins[i]].accent); if (w.p[i].ch === 3) this.grand(w, b, i as 0 | 1); }
    order.forEach((i) => {
      const f = w.p[i], a = this.actors[i]; if (!a?.j) return; const d = DRESS[f.ch][this.skins[i]], ready = superReady(w, f) && f.st !== S.DOWN && w.phase === PHASE.FIGHT, t = this.temp, pen = this.pen(f, t, a.j);
      this.soot(w, b, i); if (ready) this.ember(b, this.pen(f, b, a.j), a.j, f);
      t.reset(); t.light = lamp; t.line = 2.5; PAINT[f.ch](pen, a.j, d, a.wear);
      if (this.darkness < 0.5) this.rim(b, t, ready ? 6 + Math.sin(this.clock * 0.25) * 1.6 : 3.2, ready ? LAMP_C : PAPER);
      if (a.flash > 0) for (let v = 0; v < t.n; v++) t.data[v * STRIDE + 10] = 1; if (a.echo > 0) for (let v = 0; v < t.n; v++) { const q = v * STRIDE; t.data[q + 6] = d.shadow[0]; t.data[q + 7] = d.shadow[1]; t.data[q + 8] = d.shadow[2]; t.data[q + 9] = MAT.FLAT; } b.append(t);
    });
    for (const e of this.fx) if (e.k === "hit") this.spark(b, e); w.p.forEach((_, i) => { if (holding(w, i) === THROWS["3T"]) this.strings(b, i); });
    w.p.forEach((_, i) => this.reel(w, b, i)); this.effects(w, b, false); if (this.boxes) this.debug(b, w);
    const sx = this.reduce ? 0 : this.shake * Math.sin(this.clock * 2.4), sy = this.reduce ? 0 : this.shake * Math.cos(this.clock * 3.1) * 0.7, half = this.cam.w / 2; if (this.overlay) { const vh = (half * height) / width, u = (half * 2) / ((900 * width) / height); b.depth = 1; this.overlay(b, { x: this.cam.x - half + sx, y: this.cam.y + vh + sy, k: u, w: (900 * width) / height }); } const look: Look = { cam: [this.cam.x, this.cam.y, half, (half * height) / width], shake: [sx, sy], lamp: [lamp[0], lamp[1]], dark: this.darkness, time: this.clock / 60, flash: 0.85, boil: Math.floor(this.clock / 7) % 5, tone };
    this.gpu.draw([this.stage], [sh, b], look);
  }
  private rim(m: Mesh, t: Mesh, g: number, c: Rgb) { const d = t.data; for (let i = 0; i < t.n; i++) { const o = i * STRIDE; if (d[o + 9] !== MAT.LINE || (d[o + 2] === 0 && d[o + 3] === 0 && d[o + 5] !== 0)) continue; m.v(d[o] + d[o + 2] * g, d[o + 1] + d[o + 3] * g, 0, 0, 0, 0, c, MAT.FLAT); } }
  private ember(m: Mesh, pen: Pen, j: Joints, f: Fighter) { const h = bodyHeight(f) / U; for (let i = 0; i < 9; i++) { const t = ((this.clock * 1.6 + i * 31) % 90) / 90, x = (r1(i * 3.3) - 0.5) * 84, y = t * h * 1.15, z = (1 - t) * 4.4 + 0.6, p = pen.w([x + Math.sin(t * 7 + i) * 7, y]); m.quad([p[0] - z, p[1]], [p[0], p[1] - z * 1.7], [p[0] + z, p[1]], [p[0], p[1] + z * 1.7], INK, MAT.FLAT); const q = z * 0.6; m.quad([p[0] - q, p[1]], [p[0], p[1] - q * 1.7], [p[0] + q, p[1]], [p[0], p[1] + q * 1.7], LAMP_C, MAT.FLAT); } void j; }
  private planted(m: Mesh, w: World, i: number, c: Rgb) { const f = w.p[i], x = f.setX / U, g = Math.sin(this.clock * 0.2) * 3, k = f.setT < 90 && this.clock % 10 < 4 ? 0.6 : 1; for (const [s, col] of [[1.18, LAMP_C], [1, c]] as const) { const e = s * k; m.poly([[x - 30 * e, -8], [x - 16 * e, -20 - g], [x - 34 * e, -40], [x - 10 * e, -36], [x + 2, -54 * e - g], [x + 12 * e, -36], [x + 34 * e, -42], [x + 18 * e, -20 + g], [x + 30 * e, -8]], col, MAT.FLAT); } stroke(m, [[x - 8, -26], [x - 3, -26]], [1.8, 1.8], PAPER, MAT.FLAT, 1); stroke(m, [[x + 4, -26], [x + 9, -26]], [1.8, 1.8], PAPER, MAT.FLAT, 1); }
}
export { castOf, isActive };
