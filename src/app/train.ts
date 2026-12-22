import { CAST, SLOTS } from "../sim/cast.ts";
import { createCpu, STYLES, type Cpu } from "../sim/cpu.ts";
import { IN, S, type Move, type World } from "../sim/types.ts";
import { cloneWorld, isActive, moveOf, totalOf } from "../sim/world.ts";
import { ROPE, STAGE, U } from "../tuning.ts";
const PURE = structuredClone(CAST);
export const restoreCast = () => { PURE.forEach((c, i) => { CAST[i].moves = structuredClone(c.moves); }); };
export const DUMMY = ["立つ", "しゃがむ", "跳ぶ", "立ちガード", "しゃがみガード", "CPU", "記録を再生"] as const;
export const GAPS = ["中くらい", "近い", "縄が張る距離"] as const;
const rel = (v: number, face: number) => (face > 0 ? v : (v & ~3) | (v & 1 ? 2 : 0) | (v & 2 ? 1 : 0));
export type Reading = { slot: string; name: string; s: number; a: number; r: number; onHit: number; onBlock: number; realS: number; realA: number; realAll: number; adv: number | null; via: string; dmg: number };
export class Training {
  dummy = 0; level = 2; heal = true; gap = 0; taut = false; frozen = false; once = false; recording = false; tape: number[] = []; at = 0; from: World | null = null; reading: Reading | null = null; ring: { w: World; v: number[] }[] = []; cpu: Cpu | null = null;
  private seen = -1; private count = 0; private act = 0; private wait: { a: number; d: number; t: number } | null = null;
  constructor(public w: World) {}
  reset(place = true) { const w = this.w; w.phase = 1; w.phaseT = 50; for (const [i, p] of w.p.entries()) { p.hp = CAST[p.ch].hp; p.st = S.FREE; p.t = 0; p.y = 0; p.vy = 0; p.vx = 0; p.mv = -1; p.setT = 0; p.root = 0; p.inv = 0; p.grab = 0; p.combo = 0; p.drag = 0; p.dragV = 0; p.waveV = 0; if (place) { p.x = STAGE.center + (i ? 1 : -1) * [150, 75, 200][this.gap] * U; p.face = i ? -1 : 1; } } w.stop = 0; w.freeze = 0; if (place) { w.rope = ROPE.rest; w.hot = 0; w.cut = 0; w.pin = 0; } this.wait = null; }
  setDummy(i: number) { this.dummy = i; this.cpu = i === 5 ? createCpu(1, 77 + this.level, STYLES[this.level]) : null; this.ring = []; if (i === 6 && this.from) this.rewind(); }
  record() { if (this.recording) { this.recording = false; if (this.tape.length > 5) this.setDummy(6); } else { this.tape = []; this.from = cloneWorld(this.w); this.recording = true; } }
  keepCpu() { if (!this.ring.length) return false; this.from = this.ring[0].w; this.tape = this.ring.flatMap((r) => r.v); this.setDummy(6); return true; }
  rewind() { if (this.from) { Object.assign(this.w, cloneWorld(this.from)); this.at = 0; } }
  inputs(a: number): [number, number] {
    const w = this.w, q = w.p[1], back = q.face > 0 ? IN.L : IN.R;
    if (this.recording) { this.tape.push(rel(a, q.face)); if (this.tape.length > 1200) this.record(); return [0, a]; }
    switch (this.dummy) {
      case 1: return [a, IN.D]; case 2: return [a, q.st === S.FREE ? IN.U : 0]; case 3: return [a, back]; case 4: return [a, back | IN.D];
      case 5: { const v = this.cpu!.next(w); if (!this.ring.length || this.ring.at(-1)!.v.length >= 60) { this.ring.push({ w: cloneWorld(w), v: [] }); if (this.ring.length > 10) this.ring.shift(); } this.ring.at(-1)!.v.push(rel(v, q.face)); return [a, v]; }
      case 6: { if (this.at >= this.tape.length) { if (!this.tape.length) return [a, 0]; this.rewind(); } return [a, rel(this.tape[this.at++], w.p[1].face)]; }
      default: return [a, 0];
    }
  }
  after() {
    const w = this.w, p = w.p[0], q = w.p[1]; if (w.timer < 4000) w.timer = 4500; if (w.phase !== 1) this.reset();
    const m = moveOf(p); if (m && (p.st === S.ATK || p.st === S.AIR)) { if (p.t === 1 && this.seen !== w.f) { this.reading = { slot: m.slot, name: m.name, s: m.s, a: m.a, r: m.r, onHit: m.onHit, onBlock: m.onBlock, realS: 0, realA: 0, realAll: 0, adv: null, via: "", dmg: 0 }; this.count = 0; this.act = 0; } if (w.stop === 0 && w.freeze === 0 && this.reading) { this.count = p.t; if (isActive(m, p.t)) { if (!this.reading.realS) this.reading.realS = p.t; this.act++; this.reading.realA = this.act; } this.reading.realAll = this.count; } this.seen = w.f; }
    for (const e of w.ev) if ((e.k === "hit" || e.k === "block") && e.who === 0 && this.reading) { this.wait = { a: 0, d: 0, t: 0 }; this.reading.via = (e.k === "hit" ? "ヒット" : "ガード") + (e.via === "body" ? "" : "（縄）"); this.reading.dmg = p.comboDmg; }
    const s = this.wait; if (s && w.stop === 0 && w.freeze === 0) { s.t++; if (!s.a && p.st === S.FREE) s.a = s.t; if (!s.d && q.st === S.FREE) s.d = s.t; if (s.a && s.d) { if (this.reading) this.reading.adv = s.d - s.a; this.wait = null; } if (s.t > 200) this.wait = null; }
    if (this.taut) { w.cut = 0; w.hot = Math.max(w.hot, ROPE.hot + 8); }
    if (this.heal && p.st === S.FREE && q.st === S.FREE) { p.hp = CAST[p.ch].hp; q.hp = CAST[q.ch].hp; }
    if (p.hp <= 0) p.hp = 1; if (q.hp <= 0) q.hp = 1;
  }
}
export type Knob = { name: string; get: (m: Move) => number; set: (m: Move, v: number) => void };
const box = (i: number, name: string): Knob => ({ name, get: (m) => m.box[i], set: (m, v) => { const b = [...m.box] as [number, number, number, number]; b[i] = v; m.box = b; } });
const field = (k: "s" | "a" | "r" | "dmg" | "onHit" | "onBlock" | "push" | "stop", name: string, min: number, unit = 1): Knob => ({ name, get: (m) => m[k], set: (m, v) => { m[k] = Math.max(min, m[k] + Math.sign(v - m[k]) * unit); } });
export const KNOBS: Knob[] = [field("s", "発生", 1), field("a", "持続", 1), field("r", "硬直", 1), field("dmg", "威力", 0), field("onHit", "ヒット時の有利", -60), field("onBlock", "ガード時の有利", -60), field("push", "押す強さ", 0, 20), field("stop", "ヒットストップ", 0), box(0, "判定 手前"), box(1, "判定 奥"), box(2, "判定 下"), box(3, "判定 上")];
export const exportMoves = (ch: number) => JSON.stringify(Object.fromEntries(CAST[ch].moves.map((m, i) => { const o = PURE[ch].moves[i] as unknown as Record<string, unknown>, d = Object.fromEntries(Object.entries(m).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(o[k]))); return [m.slot, d]; }).filter(([, d]) => Object.keys(d as object).length)), null, 1);
export const pose = (w: World, slot: number, t: number) => { const p = w.p[0]; p.st = S.ATK; p.mv = slot; p.t = t; p.y = 0; p.vx = 0; p.low = CAST[p.ch].moves[slot].low ? 1 : 0; if (SLOTS[slot].startsWith("j")) { p.st = S.AIR; p.y = 90 * U; } w.stop = 0; };
export const spanOf = (m: Move) => totalOf(m);
