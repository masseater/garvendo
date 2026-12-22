import { bodyHeight, castOf, hitBox, hurtBoxes, isActive, lit, moveOf, shadowSpan, superReady } from "../sim/world.ts";
import { PHASE, S, type Event, type Fighter, type World } from "../sim/types.ts";
import { LAMP, U } from "../tuning.ts";
import { add, at, Group, MAT, Mesh, STRIDE, stroke, type V } from "./geo.ts";
import { Gpu, type Look } from "./gl.ts";
import { draw } from "./motion.ts";
import { INK, IRON, LAMP_C, OCHRE, PAPER, RUST, DRESS, SEA, type Rgb } from "./palette.ts";
import { PAINT, Pen, stepWear, wear, type Wear } from "./paint.ts";
import { mix, X, type Pose } from "./pose.ts";
import { FRAMES, solve, type Joints } from "./rig.ts";
import { makeStage } from "./stage.ts";
import type { View } from "../app/hud.ts";
type Fx = { k: "hit" | "block" | "shadow" | "dust" | "ring" | "gust" | "throw" | "warp"; x: number; y: number; dir: number; w: number; t: number; life: number; seed: number; c: Rgb };
type Actor = { wear: Wear; pose: Pose | null; st: number; mv: number; j: Joints | null; trail: V[]; ch: number; flash: number };
const r1 = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
export const WEAPON_TIP = (ch: number, j: Joints, slot: string): V => (ch === 0 ? j.tip : ch === 2 ? (["5B", "6B", "2B", "jB", "5C", "6C", "2C", "4C", "SP", "2A"].includes(slot) ? [Math.max(j.anN[0], j.anF[0]) === j.anF[0] ? j.anF[0] + 12 : j.anN[0] + 12, (Math.max(j.anN[0], j.anF[0]) === j.anF[0] ? j.anF : j.anN)[1]] : j.haN) : ch === 1 && slot === "2C" ? j.anF : j.haN);
export class Scene {
  stage: Mesh; body = new Mesh(80000); shade = new Mesh(60000); fx: Fx[] = []; actors: Actor[] = []; cam = { x: 850, y: 236, w: 1100 }; overlay: ((m: Mesh, v: View) => void) | null = null; shot: { x: number; y: number; w: number } | null = null; shake = 0; clock = 0; skins: [number, number] = [0, 0]; boxes = false; darkness = 0; lampSwing = 0; lampVel = 0; lastLampV = 0; glow = 1; lead: 0 | 1 = 0; still = false; portrait: { ch: number; t: number; who: number } | null = null; stageId = -1; reduce = false;
  constructor(public gpu: Gpu, stage = 0) { this.stage = makeStage(stage); this.stageId = stage; }
  setStage(i: number) { if (i === this.stageId) return; this.gpu.drop(this.stage); this.stage = makeStage(i); this.stageId = i; }
  reset(w: World, skins: [number, number]) { this.skins = skins; this.fx = []; this.actors = w.p.map((f) => ({ wear: wear(f.ch), pose: null, st: -1, mv: -1, j: null, trail: [], ch: f.ch, flash: 0 })); this.darkness = 0; this.shake = 0; this.cam = { x: 850, y: 236, w: 1100 }; }
  events(w: World, ev: Event[]) {
    for (const e of ev) {
      const x = e.x / U, y = e.y / U, c = e.who >= 0 && e.who < 2 ? DRESS[w.p[e.who].ch][this.skins[e.who]].main : PAPER, push = (k: Fx["k"], life: number, wt = e.w, yy = y) => this.fx.push({ k, x, y: yy, dir: e.dir || 1, w: wt, t: 0, life, seed: (w.f * 13 + x) % 997, c });
      if (e.k === "hit") { if (e.via === "body") push("hit", 11 + e.w * 2); else push("shadow", 18 + e.w * 2, e.w, 0); this.shake = Math.max(this.shake, [1.5, 3, 6, 10][e.w]); const v = this.actors[1 - e.who]; if (v) v.flash = 4; this.lead = e.who as 0 | 1; }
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
      let a = this.actors[i]; if (a.ch !== f.ch) a = this.actors[i] = { wear: wear(f.ch), pose: null, st: -1, mv: -1, j: null, trail: [], ch: f.ch, flash: 0 };
      if (a.flash > 0 && w.stop <= 2) a.flash--;
      const d = draw(w, i, this.clock + i * 37), jolt = a.st !== f.st, fast = f.st === S.ATK || f.st === S.HIT || f.st === S.AIRHIT || f.st === S.BLOCK || f.mv >= 0;
      a.pose = a.pose === null ? d.pose : fast && f.t > 2 ? d.pose : mix(a.pose, d.pose, jolt || fast ? 0.7 : 0.34); a.st = f.st;
      const p = a.pose.slice(); if (hold && (f.st === S.HIT || f.st === S.AIRHIT || f.st === S.BLOCK)) p[X.px] += (w.stop % 2 ? 1 : -1) * Math.min(4, w.stop * 0.5);
      const j = solve(FRAMES[f.ch], p), pen = this.pen(f, this.body, j); a.j = j; const mv = moveOf(f);
      const tip = pen.w(WEAPON_TIP(f.ch, j, mv?.slot ?? "")); if (mv && mv.dmg > 0 && mv.level !== "throw" && f.t >= mv.s - 1 && f.t <= mv.s + Math.min(mv.a, 5)) { a.trail.push(tip); if (a.trail.length > 5) a.trail.shift(); } else if (a.trail.length) a.trail.shift();
      if (!hold) stepWear(f.ch, pen, j, a.wear, (w.lampV / U) * 0.32 + (f.vx / U) * -0.1);
    });
    const [p, q] = w.p, gap = Math.abs(p.x - q.x) / U, mid = (p.x + q.x) / 2 / U, want = Math.max(1100, Math.min(1440, Math.max(gap + 480, w.dark ? 0 : Math.min(1300, Math.abs(w.lampX / U - mid) + 700)))), sup = w.freeze > 0 ? 1 : 0, foc = w.p[this.lead], tw = sup ? 780 : w.phase === PHASE.KO && w.phaseT < 60 ? 900 : want, lx = w.lampX / U, tx = sup ? foc.x / U + foc.face * 80 : mid + (w.dark ? 0 : Math.max(-(tw - gap - 230) / 2, Math.min((tw - gap - 230) / 2, (lx - mid) * 0.36))), k = sup ? 0.2 : 0.09;
    if (this.shot) { for (const q of ['x', 'y', 'w'] as const) this.cam[q] += (this.shot[q] - this.cam[q]) * 0.16; return; }
    this.cam.w += (tw - this.cam.w) * k; const half = this.cam.w / 2; this.cam.x += (Math.max(half - 40, Math.min(1740 - half, tx)) - this.cam.x) * (sup ? 0.2 : 0.12); const jump = Math.max(p.y, q.y) / U; this.cam.y += (this.cam.w * 0.28125 - 74 + Math.max(0, jump - 170) * 0.35 - this.cam.y) * 0.12;
  }
  pen(f: Fighter, m: Mesh, j: Joints): Pen {
    let y = f.y / U; const low = Math.min(j.anN[1], j.anF[1], j.pelvis[1] - 14); if (f.st === S.DOWN) y += Math.max(0, 6 - Math.min(low, j.head[1] - 18)); return new Pen(m, f.x / U, y, f.face);
  }
  private cast(w: World, from: number, to: number, c: Rgb, m: Mesh) {
    const d = this.body.data, H = w.lampH / U, L = w.lampX / U;
    for (let i = from; i < to; i++) { const o = i * STRIDE, x = d[o], y = Math.max(0, Math.min(LAMP.clampY / U, d[o + 1])); m.v(L + ((x - L) * H) / (H - y), -7 - y * 0.2, 0, 0, 0, 0, c, MAT.SHADOW); }
  }
  private burst(m: Mesh, f: Fx) {
    const t = Math.floor(f.t / 2) * 2, q = t / f.life, sz = [22, 32, 46, 64][f.w] * (0.7 + 0.5 * Math.min(1, t / 3)) * (1 - q * 0.3), n = 9 + f.w * 2, o: V = [f.x, f.y], star = (r0: number, r1v: number, c: Rgb, sd: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + r1(sd + f.seed) * 6, w = 0.12 + r1(i + sd) * 0.12, l = r1v * (0.65 + r1(i * 3 + sd + f.seed) * 0.75) * (Math.cos(a) * f.dir > 0 ? 1.35 : 0.8); m.tri([o[0] + Math.cos(a - w) * r0, o[1] + Math.sin(a - w) * r0], [o[0] + Math.cos(a) * l, o[1] + Math.sin(a) * l], [o[0] + Math.cos(a + w) * r0, o[1] + Math.sin(a + w) * r0], c, MAT.FLAT); } };
    const hole = q * q * sz * 0.9; star(hole + 3, sz * 1.3, INK, 1); star(hole + 1, sz * 1.12, f.t < 5 ? PAPER : OCHRE, 1); if (f.t < 4) { const p: V[] = []; for (let i = 0; i < 12; i++) p.push([o[0] + Math.cos(i * 0.5236) * sz * 0.34, o[1] + Math.sin(i * 0.5236) * sz * 0.34]); m.poly(p, PAPER, MAT.FLAT); }
    for (let i = 0; i < 3 + f.w * 2; i++) { const a = r1(i + f.seed) * 2.4 - 1.2, d = sz * (0.8 + q * 2.4) * (0.7 + r1(i * 7 + f.seed)), z = (1 - q) * (3 + f.w * 1.6), x = o[0] + Math.cos(a) * d * f.dir, y = o[1] + Math.sin(a) * d - q * q * 40; m.quad([x - z, y], [x, y - z * 0.6], [x + z, y], [x, y + z * 0.6], i % 2 ? RUST : PAPER, MAT.FLAT); }
  }
  private effects(w: World, m: Mesh, floor: boolean) {
    for (const f of this.fx) {
      const q = f.t / f.life;
      if (floor) {
        if (f.k === "shadow") { const n = 12, s = (34 + f.w * 16) * (0.6 + 0.6 * Math.min(1, f.t / 4)); for (const [k, c] of [[1.22, INK], [1, f.t < 6 ? PAPER : LAMP_C]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, l = s * k * (0.7 + r1(i + f.seed) * 0.7), r = s * q * 0.8; m.tri([f.x + Math.cos(a - 0.2) * (r + 6), -26 + Math.sin(a - 0.2) * (r + 6) * 0.36], [f.x + Math.cos(a) * l * 1.35, -26 + Math.sin(a) * l * 0.5], [f.x + Math.cos(a + 0.2) * (r + 6), -26 + Math.sin(a + 0.2) * (r + 6) * 0.36], c, MAT.FLAT); } }
        if (f.k === "warp") for (let i = 0; i < 3; i++) { const r = (18 + i * 16) * (0.4 + q * 1.3), p: V[] = []; for (let a = 0; a <= 16; a++) p.push([f.x + Math.cos(a * 0.3927) * r, -22 + Math.sin(a * 0.3927) * r * 0.32]); stroke(m, p, p.map(() => (1 - q) * 3), INK, MAT.FLAT, 1); }
        continue;
      }
      if (f.k === "hit") this.burst(m, f);
      if (f.k === "shadow") for (let i = 0; i < 5; i++) { const x = f.x + (r1(i + f.seed) - 0.5) * 70, h = (26 + f.w * 14) * (0.6 + r1(i * 5 + f.seed)) * Math.sin(Math.min(1, q * 1.5) * 3.14); m.tri([x - 5, -16], [x + (r1(i) - 0.5) * 22, -16 + h], [x + 5, -16], INK, MAT.FLAT); }
      if (f.k === "block") { for (let i = 0; i < 3; i++) { const r = 20 + i * 9 + q * 26 + f.w * 5, p: V[] = []; for (let a = -3; a <= 3; a++) p.push([f.x - f.dir * 14 + Math.cos(a * 0.3) * r * f.dir * -1 + f.dir * 30, f.y + Math.sin(a * 0.3) * r * 1.25]); stroke(m, p, [0.4, 2, 3.4, 3.8, 3.4, 2, 0.4].map((v) => v * (1 - q) + 0.9), INK, MAT.FLAT, 2); stroke(m, p, [0.2, 1.2, 2.2, 2.6, 2.2, 1.2, 0.2].map((v) => v * (1 - q)), i === 1 ? SEA : PAPER, MAT.FLAT, 2); } }
      if (f.k === "dust") for (let i = 0; i < 4 + f.w * 2; i++) { const s = i % 2 ? 1 : -1, x = f.x + s * (12 + q * (34 + i * 9 + f.w * 8)), y = 2 + r1(i + f.seed) * 10 + q * 12, z = (6 + f.w * 2.4 + r1(i) * 6) * (1 - q) ; const p: V[] = []; for (let a = 0; a < 8; a++) p.push([x + Math.cos(a * 0.785) * z * 1.4, y + Math.sin(a * 0.785) * z]); m.poly(p, INK, MAT.LINE); m.poly(p.map(([a, b]) => [x + (a - x) * 0.72, y + (b - y) * 0.7 + 0.6]), PAPER, MAT.BODY); }
      if (f.k === "gust") for (let i = 0; i < 5; i++) { const y = f.y - 70 + i * 40, x0 = f.x + f.dir * (30 + q * 420 + r1(i) * 60), p: V[] = []; for (let a = 0; a < 7; a++) p.push([x0 - f.dir * a * 26 * (1 - q * 0.4), y + q * 60 + Math.sin(a * 0.9 + i) * 8]); if (f.dir) stroke(m, p, [0.3, 1.8, 2.4, 2, 1.4, 0.8, 0.2].map((v) => v * (1 - q)), i % 2 ? PAPER : INK, MAT.FLAT, 2); }
      if (f.k === "throw") { const r = 20 + q * 50; for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.4; stroke(m, [[f.x + Math.cos(a) * r, f.y + Math.sin(a) * r], [f.x + Math.cos(a) * (r + 22 * (1 - q)), f.y + Math.sin(a) * (r + 22 * (1 - q))]], [3.4 * (1 - q), 0.4], f.w === 2 ? SEA : INK, MAT.FLAT, 1); } }
      if (f.k === "ring" && f.t < 26) { const r = 30 + q * 330; for (let i = 0; i < 26; i++) { const a = i * 0.2417; m.tri([f.x + Math.cos(a - 0.02) * (r + 60), f.y + Math.sin(a - 0.02) * (r + 60)], [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r], [f.x + Math.cos(a + 0.02) * (r + 60), f.y + Math.sin(a + 0.02) * (r + 60)], INK, MAT.FLAT); } }
    }
    if (!floor) for (const i of [0, 1] as const) this.grand(w, m, i);
  }
  private grand(w: World, m: Mesh, i: 0 | 1) {
    const f = w.p[i], mv = moveOf(f), a = this.actors[i]; if (!mv || mv.slot !== "SP" || f.st !== S.ATK || !a?.j) return; const x = f.x / U, d = f.face, t = f.t - mv.s, last = mv.a + 8, D = DRESS[f.ch][this.skins[i]], n = Math.floor(this.clock / 3), J = (s: number) => r1(s + n * 7.7) - 0.5;
    if (f.ch === 0 && t >= -1 && t < last) {
      const q = t < 1 ? 0.5 : 1 - Math.max(0, t - mv.a) / 10, x0 = x + d * 96, x1 = x + d * (150 + 290 * Math.min(1, (t + 2) / 5)), y = 138, layer = (g: number, c: Rgb, sd: number) => { const top: V[] = [], bot: V[] = [], N = 9; for (let k = 0; k <= N; k++) { const u = k / N, px = x0 + (x1 - x0) * u, h = (10 + 52 * u) * g * q; top.push([px, y + h + J(k + sd) * 14 * g]); bot.push([px, y - h - J(k + sd + 20) * 14 * g]); } for (let k = 0; k < N; k++) m.quad(top[k], top[k + 1], bot[k + 1], bot[k], c, MAT.FLAT); };
      layer(1.2, INK, 1); layer(1.06, LAMP_C, 1); layer(0.66, PAPER, 5); for (let k = 0; k < 7; k++) { const u = r1(k + n) * 0.9, px = x0 + (x1 - x0) * u, h = (J(k * 3) * 1.5) * (10 + 52 * u); stroke(m, [[px, y + h], [px + d * 70, y + h * 1.25]], [0.4, 2.2], INK, MAT.FLAT, 1); }
    }
    if (f.ch === 1) { const o = w.p[1 - i], grab = f.grab === 1, reach = Math.max(0, Math.min(1, (t + 9) / 9)); if (t > -9 && (grab || t < 14)) { const hx = grab ? o.x / U : x + d * (40 + 150 * reach), up = grab ? Math.min(1, t / 10) : 0.12 + reach * 0.3, H = 210 * up, hand = (g: number, c: Rgb) => { for (let k = 0; k < 5; k++) { const s = k - 2, thumb = k === (d > 0 ? 0 : 4), bx = hx + s * 27, tip: V = [hx + s * (grab ? 17 : 38) + J(k) * 4, H * (thumb ? 0.6 : 1 - Math.abs(s) * 0.08)]; stroke(m, [[bx + s * 6, -18], [bx + s * 20, H * 0.45], tip], [15 + g, 13 + g, 5 + g], c, MAT.FLAT, 5); } }; hand(3.5, INK); hand(0, D.shadow); stroke(m, [[x + d * 20, -20], [(x + hx) / 2, -30], [hx, -20]], [9, 14, 30], D.shadow, MAT.FLAT, 5); } }
    if (f.ch === 2 && t >= -2 && t < last) for (let k = 0; k < 12; k++) { const u = k / 12, px = x - d * (20 + u * 190) + J(k) * 26, py = 40 + r1(k * 5.1) * 110 + J(k + 9) * 16, z = (26 - u * 18) * (0.7 + r1(k * 2 + n) * 0.6), p: V[] = []; for (let e = 0; e < 9; e++) { const g = e * 0.698; p.push([px + Math.cos(g) * z * (0.9 + r1(e + k) * 0.35), py + Math.sin(g) * z * (0.8 + r1(e * 3 + k) * 0.35)]); } m.poly(p, k % 4 === 3 ? D.main : INK, MAT.FLAT); }
    if (f.ch === 3 && t >= -4 && t < last) for (let k = 0; k < 4; k++) { const lt = t - k * (mv.gap ?? 7) + 4; if (lt < 0 || lt > 22) continue; const cx = x + d * (58 + k * 50), drop = Math.min(1, lt / 4), y0 = 470 - drop * 470 + (lt > 14 ? (lt - 14) * 40 : 0), wd = 27; m.poly([[cx - wd - 3, 500], [cx + wd + 3, 500], [cx + wd + 3, y0 + 14], [cx + 10, y0 - 4], [cx, y0 + 8], [cx - 12, y0 - 4], [cx - wd - 3, y0 + 14]], INK, MAT.FLAT); m.poly([[cx - wd, 500], [cx + wd, 500], [cx + wd, y0 + 16], [cx + 10, y0 + 1], [cx, y0 + 12], [cx - 12, y0 + 1], [cx - wd, y0 + 16]], k % 2 ? D.main : RUST, MAT.FLAT); for (const s of [-15, -4, 9, 19]) stroke(m, [[cx + s, y0 + 26], [cx + s + 2, 500]], [2.6, 0.8], INK, MAT.FLAT, 1); }
  }
  private trail(m: Mesh, a: Actor, c: Rgb) {
    const t = a.trail; if (t.length < 3) return; const n = t.length; let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); if (len < 34) return;
    stroke(m, t, t.map((_, i) => 1.5 + (i / n) * 13), INK, MAT.FLAT, 5); stroke(m, t, t.map((_, i) => 0.5 + (i / n) * 10), PAPER, MAT.FLAT, 5); stroke(m, t.map((p) => add(p, 0, -2)), t.map((_, i) => (i / n) * 2.6), c, MAT.FLAT, 5);
  }
  private lampArt(m: Mesh, w: World) {
    const x = w.lampX / U, y = w.lampH / U, on = 1 - this.darkness, top: V = [x, 502], a = this.lampSwing, L = (px: number, py: number): V => at([x + Math.sin(a) * (502 - y) * 0.25, y], px, py, a * 0.7);
    m.depth = 1; m.light = [x, y]; const g0 = new Group(); g0.form([[x - 26, 496], [x + 26, 496], [x + 20, 526], [x - 20, 526]], IRON, 0, 1); g0.put(m, 2.2); for (const s of [-15, 15]) { const p: V[] = []; for (let i = 0; i < 10; i++) p.push([x + s + Math.cos(i * 0.628) * 7, 522 + Math.sin(i * 0.628) * 7]); m.poly(p, INK, MAT.LINE); }
    stroke(m, [top, L(0, 34)], [1.8, 1.8], INK, MAT.LINE, 1);
    if (on > 0.5) for (let i = 0; i < 18; i++) { const an = i * 0.349 + 0.1, r0 = 34, r = 54 + (i % 3) * 16 + Math.sin(this.clock * 0.13 + i * 2) * 5, o = L(0, 0), sp = 0.07; m.tri([o[0] + Math.cos(an - sp) * r0, o[1] + Math.sin(an - sp) * r0], [o[0] + Math.cos(an) * r, o[1] + Math.sin(an) * r], [o[0] + Math.cos(an + sp) * r0, o[1] + Math.sin(an + sp) * r0], LAMP_C, MAT.FLAT); }
    m.poly([L(-13, -20), L(13, -20), L(18, 2), L(12, 20), L(-12, 20), L(-18, 2)], INK, MAT.LINE); m.poly([L(-10.5, -17.5), L(10.5, -17.5), L(15, 2), L(10, 17), L(-10, 17), L(-15, 2)], on > 0.5 ? PAPER : [0.2, 0.17, 0.14], MAT.FLAT); if (on > 0.5) m.poly([L(-6, -14), L(6, -14), L(9, 0), L(0, 13 + Math.sin(this.clock * 0.3) * 2), L(-9, 0)], LAMP_C, MAT.FLAT);
    for (const s of [-1, 1]) stroke(m, [L(s * 5, 19), L(s * 8, 2), L(s * 5, -19)], [1.2, 1.2, 1.2], INK, MAT.LINE, 2); const g = new Group(); g.form([L(-22, 18), L(22, 18), L(8, 34), L(-8, 34)], IRON, 0, 1); g.form([L(-15, -26), L(15, -26), L(13, -18), L(-13, -18)], IRON, 0, 1); g.put(m, 2.2);
  }
  private debug(m: Mesh, w: World) {
    const box = (b: readonly number[], c: Rgb) => { const [x0, x1, y0, y1] = b.map((v) => v / U); for (const [a, d, e, f] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) stroke(m, [[a, d], [e, f]], [1.6, 1.6], c, MAT.FLAT, 1); };
    for (const f of w.p) { for (const h of hurtBoxes(f)) box(h, SEA); const h = hitBox(f); if (h) { box(h, RUST); } if (lit(w)) { const [a, b] = shadowSpan(w, f); box([a, b, -46 * U, -6 * U], h ? RUST : SEA); } }
  }
  render(w: World, width: number, height: number, tone = 1) {
    this.gpu.size(width, height); const b = this.body, sh = this.shade; b.reset(); sh.reset(); const lamp: V = [w.lampX / U, w.lampH / U]; b.light = lamp; sh.light = lamp; b.line = 2.5; b.depth = 1; sh.depth = 1;
    this.effects(w, sh, true);
    const spans: [number, number][] = [], order = this.lead === 0 ? [1, 0] : [0, 1];
    for (const i of order) { const f = w.p[i], a = this.actors[i]; if (!a?.j) continue; const from = b.n, d = DRESS[f.ch][this.skins[i]], pen = this.pen(f, b, a.j); if (superReady(w, f) && f.st !== S.DOWN && w.phase === PHASE.FIGHT) this.ember(b, pen, a.j, f); PAINT[f.ch](pen, a.j, d, a.wear); spans[i] = [from, b.n]; if (a.flash > 0) for (let v = from; v < b.n; v++) b.data[v * STRIDE + 10] = 1; }
    if (lit(w) || this.darkness < 1) for (const i of order) if (spans[i]) { const d = DRESS[w.p[i].ch][this.skins[i]]; this.cast(w, spans[i][0], spans[i][1], d.shadow, sh); if (w.p[i].setT > 0) this.planted(sh, w, i, d.shadow); }
    for (const i of [0, 1]) if (this.actors[i]) this.trail(b, this.actors[i], DRESS[w.p[i].ch][this.skins[i]].accent);
    this.effects(w, b, false); this.lampArt(b, w); if (this.boxes) this.debug(b, w);
    const sx = this.reduce ? 0 : this.shake * Math.sin(this.clock * 2.4), sy = this.reduce ? 0 : this.shake * Math.cos(this.clock * 3.1) * 0.7, half = this.cam.w / 2; if (this.overlay) { const vh = (half * height) / width, u = (half * 2) / ((900 * width) / height); b.depth = 1; this.overlay(b, { x: this.cam.x - half + sx, y: this.cam.y + vh + sy, k: u, w: (900 * width) / height }); } const look: Look = { cam: [this.cam.x, this.cam.y, half, (half * height) / width], shake: [sx, sy], lamp: [lamp[0], lamp[1]], dark: this.darkness, time: this.clock / 60, flash: 0.85, boil: Math.floor(this.clock / 7) % 5, tone };
    this.gpu.draw([this.stage], [sh, b], look);
  }
  private ember(m: Mesh, pen: Pen, j: Joints, f: Fighter) { const h = bodyHeight(f) / U; for (let i = 0; i < 9; i++) { const t = ((this.clock * 1.6 + i * 31) % 90) / 90, x = (r1(i * 3.3) - 0.5) * 84, y = t * h * 1.15, z = (1 - t) * 4.4 + 0.6, p = pen.w([x + Math.sin(t * 7 + i) * 7, y]); m.quad([p[0] - z, p[1]], [p[0], p[1] - z * 1.7], [p[0] + z, p[1]], [p[0], p[1] + z * 1.7], INK, MAT.FLAT); const q = z * 0.6; m.quad([p[0] - q, p[1]], [p[0], p[1] - q * 1.7], [p[0] + q, p[1]], [p[0], p[1] + q * 1.7], LAMP_C, MAT.FLAT); } void j; }
  private planted(m: Mesh, w: World, i: number, c: Rgb) { const f = w.p[i], x = f.setX / U, g = Math.sin(this.clock * 0.2) * 3, k = f.setT < 90 && this.clock % 10 < 4 ? 0.6 : 1; for (const [s, col] of [[1.18, LAMP_C], [1, c]] as const) { const e = s * k; m.poly([[x - 30 * e, -8], [x - 16 * e, -20 - g], [x - 34 * e, -40], [x - 10 * e, -36], [x + 2, -54 * e - g], [x + 12 * e, -36], [x + 34 * e, -42], [x + 18 * e, -20 + g], [x + 30 * e, -8]], col, MAT.FLAT); } stroke(m, [[x - 8, -26], [x - 3, -26]], [1.8, 1.8], PAPER, MAT.FLAT, 1); stroke(m, [[x + 4, -26], [x + 9, -26]], [1.8, 1.8], PAPER, MAT.FLAT, 1); }
}
export { castOf, isActive };
