import { CAST, slotIndex, type Cast } from "./cast.ts";
import { AERIALS, AIR, HOISTS, ROPE, RULE, SHORTEST, STAGE, SPINS, U } from "../tuning.ts";
import { IN, PHASE, S, type Box, type Event, type Fighter, type Move, type Slot, type Via, type World } from "./types.ts";

export const idiv = (a: number, b: number) => Math.trunc(a / b);
const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const FIELDS = ["ch", "x", "y", "vx", "vy", "face", "hp", "st", "t", "mv", "struck", "contact", "crouch", "guard", "stun", "stunMax", "inv", "tinv", "root", "setX", "setT", "combo", "comboT", "comboDmg", "blockRun", "airUsed", "launched", "tugs", "snaps", "crashed", "drag", "dragV", "waveX", "waveV", "prev", "bA", "bB", "bC", "bE", "dA", "dB", "dC", "dE", "tapF", "tapB", "lastH", "bDash", "jumpDir", "low", "grab", "used"] as const;

const fighter = (ch: number, x: number, face: number): Fighter => ({
  ch, x, y: 0, vx: 0, vy: 0, face, hp: CAST[ch].hp, st: S.FREE, t: 0, mv: -1, struck: 0, contact: 0, crouch: 0, guard: 0,
  stun: 0, stunMax: 0, inv: 0, tinv: 0, root: 0, setX: 0, setT: 0, combo: 0, comboT: 0, comboDmg: 0, blockRun: 0, airUsed: 0, launched: 0, tugs: 0, snaps: 0, crashed: 0, drag: 0, dragV: 0, waveX: 0, waveV: 0,
  prev: 0, bA: 99, bB: 99, bC: 99, bE: 99, dA: 0, dB: 0, dC: 0, dE: 0, tapF: 99, tapB: 99, lastH: 0, bDash: 0, jumpDir: 0, low: 0, grab: 0, used: 0,
});
export const createWorld = (a: number, b: number, rules = 0): World => ({
  f: 0, p: [fighter(a, STAGE.center - STAGE.start, 1), fighter(b, STAGE.center + STAGE.start, -1)], rope: ROPE.rest, hot: 0, cut: 0, pin: 0, stop: 0, freeze: 0,
  timer: RULE.seconds * 60, phase: PHASE.INTRO, phaseT: 0, round: 1, wins: [0, 0], result: -1, rules, ev: [],
});
export const cloneWorld = (w: World): World => ({ ...w, p: [{ ...w.p[0] }, { ...w.p[1] }], wins: [w.wins[0], w.wins[1]], ev: [] });
export const hashWorld = (w: World): number => {
  let h = 0x811c9dc5;
  const mix = (n: number) => { h = Math.imul(h ^ (n & 0xffff), 0x01000193); h = Math.imul(h ^ ((n >> 16) & 0xffff), 0x01000193); };
  for (const n of [w.f, w.rope, w.hot, w.cut, w.pin, w.stop, w.freeze, w.timer, w.phase, w.phaseT, w.round, w.wins[0], w.wins[1], w.result]) mix(n);
  for (const p of w.p) for (const k of FIELDS) mix(p[k]);
  return h >>> 0;
};
export const castOf = (f: Fighter): Cast => CAST[f.ch];
export const moveOf = (f: Fighter): Move | null => (f.mv >= 0 ? CAST[f.ch].moves[f.mv] : null);
export const totalOf = (m: Move) => m.s - 1 + m.a + m.r;
export const slamOf = (m: Move, foe: number) => HOISTS[foe].slam + (m.show ?? 0);
export const isActive = (m: Move, t: number) => t >= m.s && t < m.s + m.a;
export const bodyHeight = (f: Fighter) => {
  const c = castOf(f);
  if (f.st === S.DOWN) return 40 * U;
  if (f.st === S.RISE || f.crouch || f.low) return c.crouch * U;
  return c.height * U;
};
export const tied = (w: World) => w.cut === 0 && (w.rules & 1) === 0;
export const planted = (f: Fighter): boolean => {
  if (f.y > 0) return false;
  if (f.st === S.FREE || f.st === S.BLOCK || f.st === S.LAND) return true;
  const m = moveOf(f);
  return f.st === S.ATK && !!m && (!!m.firm || !!m.low || (!!castOf(f).heavy && !m.go) || f.t < 4 || f.t > totalOf(m) - idiv(m.r, 3));
};
export const ropePath = (w: World): number[] => { const [a, b] = w.p, out = [a.x]; if (a.setT > 0) out.push(a.setX); if (b.setT > 0) out.push(b.setX); out.push(b.x); return out; };
export const ropeSpan = (w: World): number => { const q = ropePath(w); let n = 0; for (let i = 1; i < q.length; i++) n += Math.abs(q[i] - q[i - 1]); return n; };
const toward = (w: World, i: number) => { const q = ropePath(w), f = w.p[i], next = i === 0 ? q[1] : q[q.length - 2]; return sign(next - f.x) || f.face; };
export const superReady = (w: World, f: Fighter) => tied(w) && f.y === 0 && w.hot >= ROPE.hot;
const worldBox = (f: Fighter, b: Box): Box => {
  const x0 = f.x + f.face * b[0] * U, x1 = f.x + f.face * b[1] * U;
  return [Math.min(x0, x1), Math.max(x0, x1), f.y + b[2] * U, f.y + b[3] * U];
};
export const limbBox = (m: Move): Box => { const [x0, x1, y0, y1] = m.box, mid = idiv(y0 + y1, 2); return [x0, x1, Math.max(0, y0, mid - 26), Math.min(y1, mid + 26)]; };
export const hurtBoxes = (f: Fighter): Box[] => {
  const c = castOf(f), h = bodyHeight(f), out: Box[] = [[f.x - c.width * U, f.x + c.width * U, f.y, f.y + h]], m = moveOf(f);
  if (m && !m.rope && !m.thrown && (f.st === S.ATK || f.st === S.AIR) && m.dmg > 0 && f.t >= m.s && f.t < m.s + m.a + idiv(m.r * 2, 3)) {
    const [x0, x1, y0, y1] = m.box, mid = (y0 + y1) / 2 | 0;
    out.push(worldBox(f, [x0, idiv(x1 * 82, 100), Math.max(y0, mid - 26), Math.min(y1, mid + 26)]));
  }
  return out;
};
export const hitBox = (f: Fighter): Box | null => {
  const m = moveOf(f);
  return m && m.dmg > 0 && (f.st === S.ATK || f.st === S.AIR) && isActive(m, f.t) ? worldBox(f, m.box) : null;
};
const emit = (w: World, k: Event["k"], who: number, x: number, y: number, dir = 0, wt = 0, via: Via = "body", note = "") => { w.ev.push({ k, who, x, y, dir, w: wt, via, note }); };
const setState = (f: Fighter, st: number) => { f.st = st; f.t = 0; };
const free = (f: Fighter) => { setState(f, S.FREE); f.mv = -1; f.low = 0; f.crouch = 0; f.grab = 0; };
const begin = (w: World, i: number, slot: Slot) => {
  const f = w.p[i], air = f.y > 0;
  f.mv = slotIndex[slot]; f.struck = 0; f.contact = 0; f.guard = 0; f.grab = 0;
  f.bA = f.bB = f.bC = f.bE = 99;
  const m = castOf(f).moves[f.mv]; if (slot === "6E") emit(w, "lash", i, f.x, f.y + 90 * U, f.face, 1, "rope");
  if (air) { f.t = 1; f.airUsed++; } else { f.st = S.ATK; f.t = 1; f.vx = idiv(f.vx, 3); f.crouch = 0; f.low = m.low ? 1 : 0; }
  if (m.inv && m.inv[0] === 1) f.inv = Math.max(f.inv, 1);
  if (slot === "SP") { w.freeze = Math.max(w.freeze, m.freeze ?? 0); f.used++; emit(w, "super", i, f.x, f.y + 120 * U, f.face, 3, "body", m.name); }
  else emit(w, "swing", i, f.x, f.y + ((m.box[2] + m.box[3]) >> 1) * U, f.face, m.dmg >= 75 ? 2 : m.dmg >= 50 ? 1 : 0, "body", slot);
};
const readButtons = (f: Fighter, inp: number, age = 1) => {
  const hit = inp & ~f.prev, fwd = f.face > 0 ? IN.R : IN.L, back = f.face > 0 ? IN.L : IN.R;
  const h = inp & fwd ? 1 : inp & back ? -1 : 0, d = (inp & IN.D ? 2 : 0) + (h > 0 ? 4 : h < 0 ? 8 : 0);
  f.bA = Math.min(99, f.bA + age); f.bB = Math.min(99, f.bB + age); f.bC = Math.min(99, f.bC + age); f.bE = Math.min(99, f.bE + age);
  f.tapF = Math.min(99, f.tapF + 1); f.tapB = Math.min(99, f.tapB + 1);
  if (hit & IN.A) { f.bA = 0; f.dA = d; } if (hit & IN.B) { f.bB = 0; f.dB = d; } if (hit & IN.C) { f.bC = 0; f.dC = d; } if (hit & IN.E) { f.bE = 0; f.dE = d; }
  if (f.bDash > 0) f.bDash--; else if (f.bDash < 0) f.bDash++;
  if (h !== f.lastH) {
    if (h > 0) { if (f.tapF < RULE.dashWindow) f.bDash = RULE.buffer; f.tapF = 0; }
    if (h < 0) { if (f.tapB < RULE.dashWindow) f.bDash = -RULE.buffer; f.tapB = 0; }
    f.lastH = h;
  }
  f.prev = inp;
};
const pickSpecial = (d: number): Slot => (d & 2 ? "2C" : d & 4 ? "6C" : d & 8 ? "4C" : "5C");
const wants = (w: World, f: Fighter): Slot | null => {
  const B = RULE.buffer;
  if (f.bC < B && f.bE < B && Math.abs(f.bC - f.bE) < RULE.together && superReady(w, f)) return "SP";
  if (f.bA < B && f.bB < B && Math.abs(f.bA - f.bB) < RULE.together) return (f.dA | f.dB) & 8 && tied(w) ? "4T" : "T";
  if (f.bC < B) return pickSpecial(f.dC);
  if (f.bE < B) return f.dE & 2 ? "2E" : f.dE & 8 ? "4E" : f.dE & 4 ? "6E" : "5E";
  if (f.bB < B) return f.dB & 2 ? "2B" : f.dB & 4 ? "6B" : "5B";
  if (f.bA < B) return f.dA & 2 ? "2A" : "5A";
  return null;
};
const upgrade = (w: World, i: number) => {
  const f = w.p[i], m = moveOf(f);
  if (!m || f.contact || f.t > RULE.together) return;
  if ((m.slot === "5A" || m.slot === "2A") && f.bB < RULE.together) begin(w, i, (f.dB | f.dA) & 8 && tied(w) ? "4T" : "T");
  else if ((m.slot === "5B" || m.slot === "2B" || m.slot === "6B") && f.bA < RULE.together) begin(w, i, (f.dB | f.dA) & 8 && tied(w) ? "4T" : "T");
  else if ((m.slot === "5C" || m.slot === "6C" || m.slot === "2C" || m.slot === "4C") && f.bE < RULE.together && superReady(w, f)) begin(w, i, "SP");
  else if (m.slot.endsWith("E") && f.bC < RULE.together && superReady(w, f)) begin(w, i, "SP");
};
const spent = (f: Fighter) => f.tugs + f.snaps >= RULE.reins;
const shy = (n: number, by: number) => sign(n) * Math.max(0, Math.abs(n) - by);
const fresh = (w: World, i: number) => { const f = w.p[i], o = w.p[1 - i]; if (o.st !== S.HIT && o.st !== S.AIRHIT) { f.combo = 0; f.comboDmg = 0; f.comboT = 0; f.tugs = 0; f.snaps = 0; o.launched = 0; o.crashed = 0; } };
const spot = (w: World, i: number) => { const f = w.p[i], o = w.p[1 - i], dir = sign(o.x - f.x) || f.face, front = f.x + dir * ((castOf(f).width + castOf(o).width) * U + ROPE.gap); return f.setT > 0 && (f.setX - f.x) * dir > 0 ? f.setX : front; };
const clash = (w: World, i: number) => {
  const gap = w.p[1].x - w.p[0].x, mid = idiv(w.p[0].x + w.p[1].x, 2); for (const q of w.p) { free(q); q.stun = 18; q.stunMax = 18; setState(q, S.BLOCK); q.drag = 10; q.dragV = castOf(q).heavy ? 0 : idiv(q === w.p[0] ? gap : -gap, 28); q.bE = 99; }
  w.stop = 10; emit(w, "tug", i, mid, 100 * U, 0, 3, "rope", "clash");
};
const glide = (w: World, i: number) => { const f = w.p[i], need = shy(spot(w, i) - w.p[1 - i].x, ROPE.stand >> 1); f.mv = -1; f.airUsed = 0; f.drag = 13; f.dragV = -idiv(need, 13); f.vx = 0; f.vy = 160; emit(w, "tug", i, f.x, f.y, f.face, 1, "rope", "self"); };
const haul = (w: World, i: number, extra: number) => {
  const f = w.p[i], o = w.p[1 - i]; fresh(w, i);
  if (o.launched >= RULE.juggleMax) { if (f.y > 0) glide(w, i); else emit(w, "tug", i, f.x, 100 * U, 0, 0, "rope", "miss"); return; }
  let need = clamp(spot(w, i), STAGE.left, STAGE.right) - o.x; if (sign(need) !== toward(w, 1 - i)) need = 0; if (castOf(o).heavy) need = idiv(need * 7, 10);
  const last = spent(f); f.combo++; f.contact = 2; f.tugs++;
  const dmg = Math.max(1, idiv(ROPE.dmg * RULE.scale[Math.min(f.combo - 1, RULE.scale.length - 1)], 100)), flying = o.y > 0;
  o.hp = Math.max(0, o.hp - dmg); f.comboDmg += dmg;
  o.guard = 0; o.crouch = 0; o.low = 0; o.mv = -1; o.root = 0; o.face = sign(f.x - o.x) || -f.face; o.vx = 0; o.waveV = 0;
  if (last) { o.st = S.AIRHIT; o.t = 0; o.launched = RULE.juggleMax; o.y = Math.max(1, o.y); o.vy = flying ? -RULE.slam : 520; o.stun = 99; o.drag = 12; o.dragV = idiv(need, 24); }
  else if (f.y === 0 && !(f.setT > 0) && (flying || Math.abs(o.x - f.x) < ROPE.fling)) {
    const dir = sign(f.x - o.x) || -f.face, big = castOf(o).heavy ? 1 : 0; if (big) { f.x -= dir * clamp(Math.abs(o.x - f.x) - 90 * U, 0, ROPE.lug); w.stop = 12; } const far = Math.abs(o.x - f.x) + ROPE.over;
    f.face = dir; o.face = -dir; o.st = S.AIRHIT; o.t = 0; o.launched++; o.y = Math.max(1, o.y); o.stun = 99; o.vx = dir * idiv(far, ROPE.flingT[big]); o.vy = ROPE.flingUp[big] + (o.launched - 1) * 70; o.drag = 40; o.dragV = 0;
    const cramped = ROPE.behind - (dir > 0 ? STAGE.right - f.x : f.x - STAGE.left); if (cramped > 0) { f.drag = 18; f.dragV = -dir * idiv(cramped, 18); }
  } else if (flying || o.hp === 0) { o.st = S.AIRHIT; o.t = 0; o.launched++; o.y = Math.max(1, o.y); o.vy = 560; o.stun = 99; o.drag = 16; o.dragV = idiv(need, 16); }
  else { const n = clamp(idiv(Math.abs(need), 2600), 8, 16); setState(o, S.HIT); o.stun = n + extra; o.stunMax = o.stun; o.drag = n; o.dragV = idiv(need, n); }
  w.stop = Math.max(w.stop, 6); emit(w, "tug", i, f.x, 100 * U, o.face, 2, "rope", "haul"); emit(w, "hit", i, o.x, o.y + 100 * U, o.face, last ? 2 : 1, "rope", last ? "鎖で引き落とされた" : "足が浮いたところを引かれた");
};
const pull = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i], om = moveOf(o);
  if (!tied(w) || o.st === S.THROWN || o.st === S.KO) { emit(w, "tug", i, f.x, 100 * U, 0, 0, "rope", "miss"); return; }
  const need = spot(w, i) - o.x, flat = o.st === S.DOWN || o.st === S.RISE;
  if (flat && f.y === 0) { o.drag = 12; o.dragV = Math.abs(need) < ROPE.gap ? 0 : idiv(need, castOf(o).heavy ? 34 : 24); emit(w, "tug", i, f.x, 100 * U, o.face, 1, "rope", "floor"); return; }
  if (o.st === S.ATK && om?.special === "pull" && o.t >= 3 && o.t <= om.s + 1) { clash(w, i); return; }
  if (!planted(o) && !flat && o.inv === 0) { haul(w, i, 16); return; }
  if (f.y > 0) { glide(w, i); return; }
  if (f.setT > 0) { o.drag = 10; o.dragV = idiv(need, 34); emit(w, "tug", i, f.x, 100 * U, o.face, 1, "rope", "drag"); return; }
  if (castOf(f).heavy) { o.drag = 10; o.dragV = idiv(shy(need, ROPE.stand), 14); emit(w, "tug", i, f.x, 100 * U, o.face, 1, "rope", "drag"); return; }
  const go = -shy(need, ROPE.stand); free(f); w.stop = Math.max(w.stop, 3); emit(w, "tug", i, f.x, 100 * U, f.face, 1, "rope", "self");
  if (castOf(f).light) { f.st = S.AIR; f.t = 0; f.y = 1; f.vy = 860; f.airUsed = 0; f.vx = 0; f.drag = 18; f.dragV = idiv(go, 20); return; }
  setState(f, S.REEL); f.drag = clamp(idiv(Math.abs(go), 2600), 6, 15); f.stun = f.drag; f.dragV = idiv(go, f.drag);
};
const WAVE: Move = { slot: "6E", name: "波打ち", s: 1, a: 0, r: 18, box: [0, 0, 0, 0], dmg: 44, onHit: 0, onBlock: 2, level: "low", push: 300, stop: 9, down: true };
const special = (w: World, i: number, m: Move, slack: number) => {
  const f = w.p[i];
  if (m.special === "pull") pull(w, i);
  else if (m.special === "wave") { if (tied(w) && slack > ROPE.slack) { f.waveV = f.face * ROPE.wave; f.waveX = f.x + f.face * 30 * U; } emit(w, "wave", i, f.x, 90 * U, f.face, f.waveV ? 1 : 0, "rope"); w.rope = Math.min(ROPE.max, w.rope + ROPE.pay); }
  else if (m.special === "out") { if (tied(w)) { w.rope = Math.min(ROPE.max, Math.max(w.rope, ropeSpan(w)) + ROPE.out); w.pin = Math.max(w.pin, 70); } emit(w, "reel", i, f.x, 100 * U, f.face, 1, "rope", "out"); }
  else if (m.special === "reel") { if (tied(w)) { w.rope = Math.max(ROPE.min, Math.min(w.rope, ropeSpan(w)) - ROPE.reel); w.pin = Math.max(w.pin, 40); } emit(w, "reel", i, f.x, 100 * U, f.face, tied(w) ? 1 : 0, "rope"); }
  else if (m.special === "pin") { if (tied(w)) { w.rope = Math.max(ROPE.min, Math.min(w.rope, ropeSpan(w))); w.pin = 90; emit(w, "reel", i, f.x, 0, f.face, 2, "rope", "pin"); } }
  else if (m.special === "peg") { if (tied(w)) { f.setX = f.x; f.setT = RULE.setLife; emit(w, "peg", i, f.x, 0); } }
  else if (m.special === "zip") { const to = f.setT > 0 ? f.setX : f.x + f.face * 240 * U; f.drag = 6; f.dragV = idiv(clamp(to, STAGE.left, STAGE.right) - f.x, 6); f.setT = 0; emit(w, "zip", i, f.x, 0); }
};
const swing = (w: World, i: number) => { const f = w.p[i], o = w.p[1 - i]; f.drag = 20; f.dragV = tied(w) ? clamp(idiv(o.x - f.x - f.face * 40 * U, 20), -2600, 2600) : f.face * 600; };
const act = (w: World, i: number, inp: number) => {
  const f = w.p[i], o = w.p[1 - i], c = castOf(f);
  f.face = o.x === f.x ? f.face : o.x > f.x ? 1 : -1;
  const fwd = f.face > 0 ? IN.R : IN.L, back = f.face > 0 ? IN.L : IN.R;
  const slot = wants(w, f);
  if (slot) { begin(w, i, slot); return; }
  f.crouch = inp & IN.D ? 1 : 0; f.guard = inp & back ? 1 : 0; f.vx = 0; f.low = 0;
  if (f.root > 0) return;
  if (inp & IN.U) { setState(f, S.PREJUMP); f.jumpDir = inp & fwd ? 1 : inp & back ? -1 : 0; f.guard = 0; f.crouch = 0; return; }
  if (f.bDash > 0) { setState(f, S.DASH); f.bDash = 0; f.guard = 0; f.crouch = 0; emit(w, "dash", i, f.x, 0, f.face); return; }
  if (f.bDash < 0) { setState(f, S.BACKDASH); f.bDash = 0; f.guard = 0; f.crouch = 0; emit(w, "dash", i, f.x, 0, -f.face); return; }
  if (!f.crouch) { if (inp & fwd) f.vx = f.face * c.walkF; else if (inp & back) f.vx = -f.face * c.walkB; }
};
type Due = "" | "guard" | "cut" | NonNullable<Move["special"]>;
type Sight = { beaten: boolean; air: boolean; launched: number; vx: number; room: number };
const sight = (f: Fighter, o: Fighter): Sight => ({ beaten: o.st === S.HIT || o.st === S.AIRHIT || o.st === S.THROWN, air: o.st === S.AIRHIT, launched: o.launched, vx: o.vx, room: ahead(f, o) });
const chase = (f: Fighter, o: Fighter, pace: number) => {
  const m = moveOf(f), left = m ? m.s + 1 - f.t : 0; if (!m || f.contact || left < 1 || left > Math.max(AIR.lunge, m.s >> 1)) return;
  const want = Math.min(driftOf(f).near, m.box[1] + castOf(o).width - 12) * U; f.vx = clamp(pace + f.face * idiv((o.x - f.x) * f.face - want, left), -AIR.speed, AIR.speed);
};
const advance = (w: World, i: number, inp: number, see: Sight): Due => {
  const f = w.p[i], o = w.p[1 - i], c = castOf(f); let due: Due = "";
  if (f.inv > 0) f.inv--; if (f.tinv > 0) f.tinv--; if (f.root > 0) f.root--; if (f.setT > 0) f.setT--;
  if (see.beaten) f.comboT++; else f.comboT = 0;
  f.t++;
  switch (f.st) {
    case S.DASH:
      f.vx = f.t < c.dashT - 4 ? f.face * c.dash : idiv(f.face * c.dash, 2);
      if (f.t >= 5) { const s = wants(w, f); if (s) { begin(w, i, s); break; } if (inp & IN.U) { setState(f, S.PREJUMP); f.jumpDir = 1; break; } }
      if (f.t >= c.dashT) free(f);
      break;
    case S.BACKDASH: f.vx = f.t < c.backT - 8 ? -f.face * c.back : idiv(-f.face * c.back, 4); if (f.t < 6) f.tinv = 2; if (f.t >= c.backT) free(f); break;
    case S.PREJUMP: f.vx = 0; if (f.t >= RULE.prejump) { f.st = S.AIR; f.t = 0; f.mv = -1; f.airUsed = 0; f.vy = c.jumpV; f.vx = f.jumpDir === 2 ? clamp(see.vx + idiv(o.x - f.x - f.face * 80 * U, 14), -900, 900) : f.face * f.jumpDir * c.jumpX; f.y = 1; f.crouch = 0; emit(w, "jump", i, f.x, 0); } break;
    case S.REEL:
      f.vx = 0; if (f.t >= f.stun - 2) { const s = wants(w, f); if (s) { begin(w, i, s); break; } }
      if (f.t >= f.stun + ROPE.late) free(f);
      break;
    case S.LAND: f.vx = 0; if (f.t >= RULE.landing) free(f); break;
    case S.AIR:
      if (!f.airUsed || (f.contact === 2 && f.airUsed < RULE.airHits && moveOf(f)?.slot === "jA")) {
        if (f.bE < RULE.buffer && tied(w) && !f.airUsed) begin(w, i, "jE"); else if (f.bB < RULE.buffer) begin(w, i, "jB"); else if (f.bA < RULE.buffer && f.airUsed < RULE.airHits - 1) begin(w, i, "jA");
      }
      if (moveOf(f)?.slot === "jE" && f.t === moveOf(f)!.s) due = "pull";
      if (see.air && (f.airUsed > 1 || Math.abs(o.x - f.x) < (driftOf(f).near + AIR.grasp) * U)) chase(f, o, see.vx);
      break;
    case S.ATK: {
      const m = moveOf(f)!;
      upgrade(w, i);
      if (moveOf(f) !== m) break;
      f.vx = f.contact && !m.hop ? idiv(f.vx * 80, 100) : idiv(f.vx * 86, 100);
      if (m.go && (!f.contact || m.hits || (m.dive && f.contact === 2))) for (const [a, b, v] of m.go) if (f.t >= a && f.t <= b) f.vx = f.face * (m.dive ? v : Math.min(v, see.room));
      if (m.hop && f.t === m.hop[0]) { f.vy = m.hop[1]; f.y = 1; f.vx = f.face * m.hop[2]; if (m.special === "ride") swing(w, i); }
      if (m.hop && f.y > 0) f.vx = f.face * m.hop[2];
      if (m.inv && f.t >= m.inv[0] && f.t <= m.inv[1]) f.inv = Math.max(f.inv, 1);
      if (m.special && f.t === m.s) { due = m.special; break; }
      if (m.slot === "SP" && f.t === m.s + m.a) due = "cut";
      if (f.contact === 2 && m.launch && see.air) {
        if (m.hop && f.y > 0 && (f.bA < RULE.buffer || f.bB < RULE.buffer)) { f.st = S.AIR; f.airUsed = 0; begin(w, i, f.bB < RULE.buffer ? "jB" : "jA"); break; }
        if (!m.hop && inp & IN.U) { setState(f, S.PREJUMP); f.mv = -1; f.jumpDir = 2; break; }
      }
      if (f.contact === 2 && m.onlyHit && f.t < m.s + m.a + m.r - 2) { const s = wants(w, f); if (s && m.onlyHit.includes(s)) { begin(w, i, s); break; } }
      if (f.contact && m.chain && f.t < m.s + m.a + m.r - 2) {
        const s = wants(w, f);
        if (s && !(s.endsWith("E") && see.launched >= RULE.juggleMax) && (m.chain.includes(s) || (s === "SP" && m.chain.length > 0))) { begin(w, i, s); break; }
      }
      if (f.contact === 2 && !m.chain && m.dmg > 0 && m.slot.endsWith("C") && m.level !== "throw" && wants(w, f) === "SP") { begin(w, i, "SP"); break; }
      if (f.t > totalOf(m) + (m.level === "throw" && m.slot !== "4T" && f.contact ? slamOf(m, o.ch) - SHORTEST : 0) && f.y === 0) free(f);
      break;
    }
    case S.BLOCK:
      f.vx = idiv(f.vx * 86, 100);
      if (f.bE < 2 && !f.struck && tied(w)) { f.struck = 1; f.bE = 99; due = "guard"; break; }
      if (f.t >= f.stun) { free(f); f.tinv = 4; } break;
    case S.HIT: f.vx = idiv(f.vx * 86, 100); if (f.t >= f.stun) { free(f); f.tinv = 6; f.launched = 0; } break;
    case S.THROWN: f.vx = 0; break;
    case S.DOWN: f.vx = idiv(f.vx * 80, 100); f.inv = 2; if (f.hp > 0 && f.t >= RULE.down && !(inp & IN.D && f.t < RULE.down + 20)) setState(f, S.RISE); break;
    case S.RISE: f.inv = 2; f.vx = 0; if (f.t >= RULE.rise) { free(f); f.inv = 0; f.tinv = RULE.wakeThrowInv; f.launched = 0; } break;
    default: break;
  }
  if (f.st !== S.BLOCK && f.blockRun > 0) f.blockRun -= Math.min(f.blockRun, 3); else if (f.st === S.BLOCK) f.blockRun++;
  if (f.st === S.FREE) act(w, i, inp);
  return due;
};
const parry = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i];
  if (o.st === S.ATK && !planted(o) && o.inv === 0) { haul(w, i, RULE.counterPull); free(f); emit(w, "tug", i, f.x, 100 * U, f.face, 2, "rope", "guard"); return; }
  f.stun += RULE.failPull; f.stunMax = f.stun; emit(w, "tug", i, f.x, 100 * U, 0, 0, "rope", "guardmiss");
};
const DUES: Due[] = ["guard", "peg", "zip", "wave", "out", "pin", "reel", "pull", "cut"];
const settle = (w: World, due: Due[]) => {
  const held = w.p.map(moveOf), slack = w.rope - ropeSpan(w);
  if (due[0] === "pull" && due[1] === "pull" && tied(w)) { clash(w, 0); return; }
  for (const k of DUES) for (const i of [0, 1]) {
    if (due[i] !== k) continue;
    if (k === "cut") { w.cut = ROPE.cut; w.hot = 0; for (const q of w.p) { q.setT = 0; q.waveV = 0; } }
    else if (k === "guard") parry(w, i);
    else if (moveOf(w.p[i]) === held[i]) { if (w.p[i].st === S.AIR) pull(w, i); else special(w, i, held[i]!, slack); }
  }
};
export const fallOf = (f: Fighter) => RULE.gravity + (f.st === S.AIRHIT ? f.launched * RULE.sink : 0);
const move = (w: World, i: number): number => {
  const f = w.p[i];
  if (f.y > 0 || f.vy > 0) {
    f.vy -= fallOf(f); f.y += f.vy;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0; emit(w, "land", i, f.x, 0, 0, f.st === S.AIRHIT ? 2 : 0);
      if (f.st === S.AIRHIT) { setState(f, S.DOWN); if (f.vx) f.drag = 0; f.inv = 2; f.mv = -1; emit(w, "down", i, f.x, 0); }
      else if (f.st === S.AIR) { setState(f, S.LAND); f.mv = -1; f.vx = 0; }
    }
  }
  f.x += f.vx; if (f.drag > 0) { f.drag--; f.x += f.dragV; }
  const cx = clamp(f.x, STAGE.left, STAGE.right);
  if (cx !== f.x && f.st === S.AIRHIT && !f.crashed && Math.abs(f.vx) >= RULE.crash) { f.crashed = 1; f.hp = Math.max(0, f.hp - RULE.crashDmg); f.vx = -idiv(f.vx * 30, 100); f.vy = 1050; f.y = Math.max(f.y, 30 * U); f.drag = 0; w.stop = Math.max(w.stop, 9); emit(w, "crash", i, cx, f.y + 90 * U, cx > f.x ? 1 : -1, 3); }
  const past = cx - f.x; f.x = cx; return past;
};
const recoil = (w: World, past: number[]) => { for (const i of [0, 1]) { const f = w.p[i], o = w.p[1 - i]; if (past[i] && (f.st === S.HIT || f.st === S.BLOCK) && o.st === S.ATK && o.y === 0) o.x = clamp(o.x + past[i], STAGE.left, STAGE.right); } };
export const flung = (f: Fighter) => f.st === S.AIRHIT && f.drag > 0 && f.dragV === 0;
const bounced = (f: Fighter, o: Fighter) => f.st === S.AIR && f.contact > 0 && o.y === 0;
const separate = (w: World) => {
  const [a, b] = w.p;
  if (a.st === S.THROWN || b.st === S.THROWN) return;
  for (const [f, o] of [[a, b], [b, a]]) if (o.st === S.DOWN) {
    const room = (castOf(f).width + castOf(o).width + RULE.lying) * U, gap = f.x - o.x, dir = sign(gap) || -f.face; if (f.y > 0 || f.st === S.DOWN || f.st === S.AIRHIT || Math.abs(gap) >= room) return;
    f.x = clamp(f.x + dir * Math.min(900, room - Math.abs(gap)), STAGE.left, STAGE.right); return;
  }
  if (flung(a) || flung(b)) return;
  const ma = moveOf(a), mb = moveOf(b);
  if (ma?.slot === "6C" && a.ch === 2 && a.st === S.ATK) return;
  if (mb?.slot === "6C" && b.ch === 2 && b.st === S.ATK) return;
  const need = (castOf(a).width + castOf(b).width + RULE.room) * U, gap = b.x - a.x;
  if (Math.abs(gap) >= need || (!bounced(a, b) && a.y > b.y + bodyHeight(b) * 0.72) || (!bounced(b, a) && b.y > a.y + bodyHeight(a) * 0.72)) return;
  const lead = a.y - b.y || a.st - b.st || a.t - b.t, dir = sign(gap) || (lead > 0 ? -b.face : a.face), over = need - Math.abs(gap), half = Math.min(700, idiv(over + 1, 2));
  a.x = clamp(a.x - dir * half, STAGE.left, STAGE.right); b.x = clamp(b.x + dir * half, STAGE.left, STAGE.right);
  const left = need - Math.abs(b.x - a.x);
  if (left > 0) { if (a.x === STAGE.left || a.x === STAGE.right) b.x = clamp(b.x + dir * Math.min(left, 700), STAGE.left, STAGE.right); else if (b.x === STAGE.left || b.x === STAGE.right) a.x = clamp(a.x - dir * Math.min(left, 700), STAGE.left, STAGE.right); }
};
const ahead = (f: Fighter, o: Fighter): number => { const gap = (o.x - f.x) * f.face; return gap <= 0 || o.y > f.y + bodyHeight(f) * 0.72 || f.y > o.y + bodyHeight(o) * 0.72 ? 9999 : Math.max(0, gap - (castOf(f).width + castOf(o).width) * U); };
const overlap = (a: Box, b: Box) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
type Contact = { by: number; m: Move; via: Via; x: number; y: number };
const scan = (w: World, i: number): Contact | null => {
  const f = w.p[i], o = w.p[1 - i], m = moveOf(f), hb = hitBox(f);
  if (!m || !hb || (m.rope && !tied(w))) return null;
  const n = m.hits ?? 1;
  if (f.struck >= n || (n > 1 && f.t < m.s + f.struck * (m.gap ?? 1))) return null;
  if (o.inv > 0) return null;
  const om = moveOf(o);
  if (om?.airInv && o.st === S.ATK && f.y > 0 && o.t >= om.airInv[0] && o.t <= om.airInv[1]) return null;
  if (m.level === "throw") {
    if (o.y > 0 || o.tinv > 0 || (o.st === S.HIT && (m.slot !== "4T" || spent(f))) || o.st === S.BLOCK || o.st === S.PREJUMP || o.st === S.AIRHIT || o.st === S.DOWN || o.st === S.RISE || o.st === S.THROWN) return null;
  }
  if (o.st === S.DOWN || o.st === S.RISE || o.st === S.THROWN || o.st === S.KO) return null;
  if (o.st === S.AIRHIT && o.launched >= RULE.juggleMax) return null;
  for (const h of hurtBoxes(o)) if (overlap(hb, h)) return { by: i, m, via: m.rope ? "rope" : "body", x: idiv(Math.max(hb[0], h[0]) + Math.min(hb[1], h[1]), 2), y: idiv(Math.max(hb[2], h[2]) + Math.min(hb[3], h[3]), 2) };
  if (m.line && tied(w) && !(m.level === "throw" && o.y > 0)) {
    if (m.line === "any") return { by: i, m, via: "rope", x: o.x, y: o.y + 90 * U };
    if (o.y === 0 && w.rope - ropeSpan(w) < ROPE.flat) return { by: i, m, via: "rope", x: o.x, y: 20 * U };
  }
  return null;
};
const unpeg = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i], hb = hitBox(f), m = moveOf(f);
  if (hb && m && o.setT > 0 && m.level !== "throw" && hb[2] < 60 * U && hb[0] < o.setX + 16 * U && hb[1] > o.setX - 16 * U) { o.setT = 0; emit(w, "peg", i, o.setX, 0, f.face, 1, "rope", "break"); }
};
const waves = (w: World) => {
  if (w.p[0].waveV && w.p[1].waveV && w.p[0].waveX >= w.p[1].waveX === w.p[0].waveV > 0) { emit(w, "wave", -1, w.p[0].waveX, 40 * U, 0, 0, "rope", "meet"); w.p[0].waveV = 0; w.p[1].waveV = 0; return; }
  const ends = [0, 1].filter((i) => {
    const f = w.p[i], o = w.p[1 - i]; if (!f.waveV) return false;
    if (!tied(w) || w.rope - ropeSpan(w) < ROPE.slack >> 2) { f.waveV = 0; return false; }
    f.waveX += f.waveV; if ((f.waveX - o.x) * f.waveV < 0) return false;
    f.waveV = 0; return !(o.y > 0 || o.inv > 0 || o.st === S.DOWN || o.st === S.RISE || o.st === S.THROWN || o.st === S.KO);
  });
  for (const i of ends) {
    const f = w.p[i], o = w.p[1 - i], { struck, contact } = f; apply(w, { by: i, m: WAVE, via: "rope", x: o.x, y: 24 * U }); if (o.st === S.AIRHIT) { const near = sign(f.x - o.x) || -f.face; o.launched = RULE.juggleMax; o.vx = 0; o.drag = ROPE.hookT; o.dragV = near * idiv(clamp(Math.abs(o.x - f.x) - ROPE.stand - ROPE.gap, 0, idiv(ROPE.hook * castOf(o).loft, 100)), ROPE.hookT); } f.struck = struck; f.contact = contact;
  }
};
const driftOf = (f: Fighter) => AERIALS[f.ch].steps[clamp(f.airUsed, 1, 3) - 1];
const plain = (m: Move | null) => m?.slot === "T" || m?.slot === "4T";
const part = (w: World, i: number, dir: number) => { const f = w.p[i], o = w.p[1 - i]; free(f); free(o); f.vx = -dir * 1200; o.vx = dir * 1200; f.stun = o.stun = 16; setState(f, S.BLOCK); setState(o, S.BLOCK); w.stop = 8; emit(w, "tech", i, idiv(f.x + o.x, 2), 110 * U); };
const apply = (w: World, c: Contact, pace = w.p[c.by].vx) => {
  const f = w.p[c.by], o = w.p[1 - c.by], m = c.m, n = m.hits ?? 1, last = f.struck + 1 >= n, wt = m.dmg >= 85 ? 3 : m.dmg >= 60 ? 2 : m.dmg >= 40 ? 1 : 0;
  const dir = o.x === f.x ? f.face : o.x > f.x ? 1 : -1;
  const beat = m.stops?.[f.struck] ?? m.stop; f.struck++;
  if (m.level === "throw") {
    if (plain(m) && plain(moveOf(o)) && o.st === S.ATK) { part(w, c.by, dir); return; }
    if (o.st !== S.HIT) { f.combo = 0; f.comboDmg = 0; f.comboT = 0; f.tugs = 0; f.snaps = 0; o.launched = 0; o.crashed = 0; }
    if (m.slot === "4T") emit(w, "spin", c.by, f.x, 110 * U, dir, 2, "rope");
    f.contact = 2; f.grab = 1; f.vx = 0; free(o); setState(o, S.THROWN); o.vx = 0; o.drag = 0; o.waveV = 0; o.face = -dir; o.guard = 0; w.stop = 6; f.t = m.s + m.a;
    emit(w, "throw", c.by, c.x, 110 * U, dir, 2, c.via, c.via === "rope" ? "鎖ごと手繰られた" : m.slot === "4T" ? "鎖で振り回された" : m.slot === "T" ? "投げられた" : "掴まれた");
    return;
  }
  const away = o.guard === 1 || (o.st === S.BLOCK && ((o.prev & (dir > 0 ? IN.R : IN.L)) !== 0 || last === false));
  const can = (o.st === S.FREE || o.st === S.BLOCK) && o.y === 0 && away;
  const low = o.st === S.BLOCK ? (o.prev & IN.D) !== 0 : o.crouch === 1;
  const wrong = (m.level === "low" && !low) || (m.level === "over" && low);
  const blocked = can && !wrong;
  const rest = m.a + m.r - (m.hits ? (m.hits - 1) * (m.gap ?? 1) : 0);
  if (blocked) {
    f.contact = Math.max(f.contact, 1);
    const heavy = o.blockRun > RULE.blockRunLimit;
    setState(o, S.BLOCK); o.crouch = low ? 1 : 0; o.guard = 1; o.mv = -1; o.stun = last ? rest + m.onBlock : (m.gap ?? 1) + 12; o.struck = 0; o.stunMax = o.stun;
    o.face = -dir; o.vx = dir * idiv(m.push * (heavy ? 320 : 225), 100);
    if (m.pull) o.vx = -dir * Math.min(1100, idiv(m.pull * U * 14, 200));
    if (heavy) o.blockRun = 0;
    if (m.slot.endsWith("C") || m.slot === "SP") o.hp = Math.max(1, o.hp - Math.max(1, idiv(m.dmg * RULE.chip, 100)));
    w.stop = Math.max(w.stop, beat - 1);
    emit(w, "block", c.by, c.x, c.y, dir, wt, c.via, low ? "low" : "high");
    return;
  }
  f.contact = 2;
  const om = moveOf(o), inMove = o.st === S.ATK || (o.st === S.AIR && om), counter = !!(om && inMove && o.t < om.s + om.a), punish = !!(om && inMove && !counter);
  const first = o.st !== S.HIT && o.st !== S.AIRHIT; fresh(w, c.by);
  f.combo++;
  const scale = Math.max(m.slot === "SP" ? RULE.superFloor : 0, RULE.scale[Math.min(f.combo - 1, RULE.scale.length - 1)]);
  let dmg = idiv(m.dmg * scale, 100);
  if (counter) dmg = idiv(dmg * RULE.counterDamage, 100);
  dmg = Math.max(1, dmg);
  o.hp = Math.max(0, o.hp - dmg); f.comboDmg += dmg;
  const air = o.y > 0 || o.st === S.AIRHIT, cap = f.combo >= RULE.comboMax || f.comboT > RULE.comboFrames;
  const note = c.via === "rope" ? (m === WAVE ? "鎖の波に足を取られた" : m.slot === "SP" ? "張った鎖を伝って打たれた" : m.slot === "6E" ? "鎖で打たれた" : "鎖に足をすくわれた") : counter ? "出かかりを打たれた" : punish ? "隙を打たれた" : can && m.level === "low" ? "立ちガードに下段" : can && m.level === "over" ? "しゃがみガードに中段" : air && first ? "空中を打たれた" : first ? "ガードしていない" : "連続技";
  o.guard = 0; o.crouch = 0; o.low = 0; o.mv = -1; o.root = 0; o.drag = 0; o.waveV = 0;
  if (last && (m.launch || m.down || m.blow || air || cap || o.hp === 0)) {
    o.st = S.AIRHIT; o.t = 0; o.launched++; o.y = Math.max(o.y, 1);
    const [lx, ly] = m.launch ?? m.blow ?? [m.down ? 1350 : 700, air ? 760 : m.level === "low" ? 520 : 700];
    o.vx = dir * (m.slot === "SP" && c.via === "rope" ? lx >> 1 : lx); o.vy = Math.max(260, (m.launch || air ? ly : idiv(ly * castOf(o).loft, 100)) - (o.launched - 1) * 70); o.stun = 99;
    if (f.y > 0 && c.via === "body" && m.slot === "jA") { const { mine, his, push } = driftOf(f), { loft, heavy } = castOf(o); o.vx = dir * clamp(f.airUsed > 1 ? o.vx * dir : idiv(pace * dir * 9, 10) + push, push, Math.max(push, AIR.carry)); o.vy = (his > 0 ? idiv(his * loft, 100) : his) - (heavy ? AIR.dense : 0); const own = his > 0 ? idiv(mine * (loft + 100), 200) : mine; f.vx = 0; f.vy = f.airUsed > 1 ? own : Math.max(f.vy, own); }
    if (f.airUsed > 1 && c.via === "body" && m.slot === "jB" && f.y > o.y - 56 * U) { const [out, drop] = AERIALS[f.ch].spike; o.vx = dir * out; o.vy = -drop; f.vx = idiv(o.vx, 3); f.vy = Math.max(f.vy, 240); }
    if (cap) o.launched = RULE.juggleMax;
  } else if (air) { o.st = S.AIRHIT; o.t = 0; o.y = Math.max(o.y, 1); o.vx = dir * 120; o.vy = 420; o.stun = 99; }
  else {
    setState(o, S.HIT); const decay = Math.max(0, f.combo - 7) * 2;
    o.stun = last ? Math.max(8, rest + m.onHit + (counter ? RULE.counterStun : 0) - decay) : (m.gap ?? 1) + 12; o.stunMax = o.stun; o.vx = dir * m.push; o.crouch = low ? 1 : 0;
    if (m.root) o.root = m.root;
  }
  o.face = -dir;
  if (m.pull) o.vx = -dir * Math.min(2200, idiv(m.pull * U * 14, 100));
  w.stop = Math.max(w.stop, beat + (counter ? 3 : 0) + (m.slot === "SP" && last ? RULE.finale : 0) - (m.slot === "jA" && f.airUsed > 1 ? AIR.brief : 0));
  emit(w, "hit", c.by, c.x, c.y, dir, wt, c.via, note);
};
const COS = [1000, 981, 924, 831, 707, 556, 383, 195, 0, -195, -383, -556, -707, -831, -924, -981];
export const turnAt = (k: number, ch: number) => { const { t, turn } = SPINS[ch]; return Math.min(turn * 8, idiv(k * k * turn * 8, t * t)); };
export const cos32 = (n: number) => { const v = ((n % 32) + 32) % 32; return v < 16 ? COS[v] : -COS[v - 16]; };
const cos256 = (n: number) => idiv(cos32(n >> 3) * (8 - (n & 7)) + cos32((n >> 3) + 1) * (n & 7), 8);
export const spinRadius = (k: number, ch: number) => { const { t, r } = SPINS[ch], q = t >> 1; return r[0] + idiv((r[1] - r[0]) * Math.min(k, q), q); };
const whirl = (w: World, i: number, k: number) => {
  const f = w.p[i], o = w.p[1 - i], m = moveOf(f)!;
  const n = turnAt(k, f.ch), r = spinRadius(k, f.ch), { t, over } = SPINS[f.ch], rise = over ? 6 : Math.min(6, t - k); o.drag = 0; o.vy = 0; o.x = clamp(f.x + f.face * idiv(cos256(n) * r * U, 1000), STAGE.left, STAGE.right); o.y = idiv(Math.min(k, 20) * rise * 34 * U, 120) + (over ? idiv(Math.max(0, cos256(n - 64)) * r * U, 1000) : 0);
  if (k < t) return;
  const dir = -f.face; f.combo++; f.tugs++;
  const dmg = Math.max(1, idiv(m.dmg * RULE.scale[Math.min(f.combo - 1, RULE.scale.length - 1)], 100)); o.hp = Math.max(0, o.hp - dmg); f.comboDmg += dmg; setState(o, S.AIRHIT); o.launched = Math.max(2, o.launched); o.y = Math.max(o.y, over ? 60 * U : 1); o.vy = over ? 1000 : 600; o.vx = dir * 2500; o.face = -dir; o.stun = 99; f.grab = 0; f.face = dir;
  w.stop = 8; emit(w, "hit", i, o.x, 90 * U, dir, 3, "rope", "鎖で振り回された");
};
const thrown = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i], m = moveOf(f);
  if (!m || !f.grab || o.st !== S.THROWN) return;
  const k = f.t - (m.s + m.a), hold = (castOf(f).width + castOf(o).width + 6) * U;
  if (o.t === 1 && m.pull) emit(w, "tug", i, o.x, 100 * U, 0, 3, "rope", "haul");
  if (m.slot === "4T" && k > RULE.techWindow) { whirl(w, i, k - RULE.techWindow); return; }
  const tx = clamp(f.x + f.face * hold, STAGE.left, STAGE.right), step = m.pull ? 6000 : 1600;
  o.drag = 0; o.x += clamp(tx - o.x, -step, step);
  if ((m.slot === "T" || m.slot === "4T") && k <= RULE.techWindow && o.bA < RULE.together && o.bB < RULE.together) {
    free(f); free(o); f.stun = o.stun = 18; setState(f, S.BLOCK); setState(o, S.BLOCK); f.vx = -f.face * 1100; o.vx = f.face * 1100; o.bA = o.bB = 99; emit(w, "tech", 1 - i, idiv(f.x + o.x, 2), 110 * U); return;
  }
  if (k === slamOf(m, o.ch)) {
    const [lx, ly] = m.blow ?? [m.push, 520];
    o.hp = Math.max(0, o.hp - m.dmg); f.combo = 1; f.comboDmg = m.dmg; f.comboT = 0; setState(o, S.AIRHIT); o.launched = RULE.juggleMax; o.y = Math.max(o.y, 10 * U); o.vy = idiv(ly * castOf(o).loft, 100); o.vx = f.face * idiv(lx * castOf(o).loft, 100); o.stun = 99; f.grab = 0;
    w.stop = m.stop + (m.slot === "SP" ? RULE.finale >> 1 : 0); emit(w, "hit", i, o.x, 90 * U, f.face, 3, "body", m.slot === "T" ? "投げられた" : "掴み技");
  }
};
const tether = (w: World, x0: number, x1: number) => {
  if (w.cut > 0) { if (--w.cut === 0) { w.rope = ROPE.rest; emit(w, "retie", -1, idiv(w.p[0].x + w.p[1].x, 2), 100 * U); } return; }
  if (w.rules & 1) return;
  if (w.pin > 0) w.pin--; else if (w.rope !== ROPE.rest) w.rope += clamp(ROPE.rest - w.rope, -ROPE.give, ROPE.give);
  const was = [x0, x1], held = w.p.some((p) => p.st === S.THROWN); let over = ropeSpan(w) - w.rope;
  if (over > 0 && !held) {
    const outs = [0, 1].map((i) => Math.max(0, -(w.p[i].x - was[i]) * toward(w, i))), sum = outs[0] + outs[1], first = over;
    for (const i of [0, 1]) {
      const f = w.p[i], dir = toward(w, i), out = outs[i]; if (out <= 0) continue;
      if (f.st === S.AIRHIT && f.hp > 0 && !spent(w.p[1 - i]) && f.launched < RULE.juggleMax && out > 300) { w.p[1 - i].snaps++; f.vx = dir * ROPE.back; f.vy = Math.max(f.vy, idiv(ROPE.lift * castOf(f).loft, 100)); f.drag = 0; w.stop = Math.max(w.stop, 7); emit(w, "snap", i, f.x, f.y + 90 * U, dir, 2, "rope"); }
      const k = Math.min(out, idiv(first * out, sum)); f.x += dir * k; over -= k; if (f.drag > 0 && f.dragV * dir < 0) f.drag = 0;
    }
    if (over > 0) {
      const k = Math.min(over, ROPE.haul), g = w.p.map((p) => (planted(p) ? (castOf(p).heavy ? 1 : 2) : 6)), s = g[0] + g[1];
      for (const i of [0, 1]) { const f = w.p[i]; f.x = clamp(f.x + toward(w, i) * idiv(k * g[i], s), STAGE.left, STAGE.right); }
    }
  }
  const tight = w.rope - ropeSpan(w) < ROPE.near; w.hot = clamp(w.hot + (tight ? 1 : -2), 0, ROPE.hotMax);
  if (w.hot === ROPE.hot && tight) emit(w, "reel", -1, idiv(w.p[0].x + w.p[1].x, 2), 100 * U, 0, 3, "rope", "hot");
};
const nextRound = (w: World) => {
  const [a, b] = w.p; w.p = [fighter(a.ch, STAGE.center - STAGE.start, 1), fighter(b.ch, STAGE.center + STAGE.start, -1)];
  w.p[0].prev = a.prev; w.p[1].prev = b.prev; w.rope = ROPE.rest; w.hot = 0; w.cut = 0; w.pin = 0; w.stop = 0; w.freeze = 0; w.timer = RULE.seconds * 60; w.round++; w.phase = PHASE.INTRO; w.phaseT = 0; emit(w, "round", -1, 0, 0, 0, w.round);
};
const combat = (w: World, i0: number, i1: number) => {
  const inp = [i0, i1];
  for (const i of [0, 1]) readButtons(w.p[i], inp[i], w.freeze > 0 || w.stop > 0 ? 0 : 1);
  if (w.freeze > 0) { w.freeze--; return; }
  if (w.stop > 0) { w.stop--; return; }
  const see = [sight(w.p[0], w.p[1]), sight(w.p[1], w.p[0])]; settle(w, [advance(w, 0, i0, see[0]), advance(w, 1, i1, see[1])]);
  thrown(w, 0); thrown(w, 1);
  const x0 = w.p[0].x, x1 = w.p[1].x; recoil(w, [move(w, 0), move(w, 1)]); separate(w); tether(w, x0, x1);
  const a = scan(w, 0), b = scan(w, 1);
  unpeg(w, 0); unpeg(w, 1);
  if (a && b) {
    const ta = a.m.level === "throw", tb = b.m.level === "throw";
    if (ta && tb) { if (plain(a.m) === plain(b.m)) part(w, 0, sign(w.p[1].x - w.p[0].x) || w.p[0].face); else apply(w, plain(a.m) ? b : a); }
    else if (ta) apply(w, b); else if (tb) apply(w, a);
    else { const pace = w.p[1].vx; apply(w, a); apply(w, b, pace); }
  } else if (a) apply(w, a); else if (b) apply(w, b);
  waves(w);
};
export const normalize = (n: number) => { let v = n & 255; if ((v & 3) === 3) v &= ~3; if ((v & 12) === 12) v &= ~IN.D; return v; };
const beating = (w: World) => w.p.some((f, i) => { const m = moveOf(f); return w.p[1 - i].hp <= 0 && f.hp > 0 && f.st === S.ATK && m?.slot === "SP" && f.contact === 2 && f.struck < (m.hits ?? 1) && f.t < m.s + m.a; });
export const step = (w: World, in0: number, in1: number): void => {
  w.ev.length = 0;
  if (w.phase === PHASE.END) return;
  const a = normalize(in0), b = normalize(in1);
  w.f++; w.phaseT++;
  if (w.phase === PHASE.INTRO) {
    const show = w.round === 1 ? RULE.entrance : 0, half = show >> 1, press = ((a & ~w.p[0].prev) | (b & ~w.p[1].prev)) & (IN.A | IN.B | IN.C | IN.E); readButtons(w.p[0], a); readButtons(w.p[1], b);
    if (w.phaseT < show) { const i = w.phaseT < half ? 0 : 1; if (w.phaseT - i * half === 44) emit(w, "boast", i, w.p[i].x, 0, w.p[i].face, 1, "rope"); if (press) w.phaseT = show; return; }
    if (w.phaseT === show + 1 && show) emit(w, "round", -1, 0, 0, 0, 1);
    if (w.phaseT >= show + RULE.intro) { w.phase = PHASE.FIGHT; w.phaseT = 0; emit(w, "fight", -1, 0, 0); }
    return;
  }
  if (w.phase === PHASE.KO) {
    if (w.phaseT % 3 === 0 || w.phaseT > 60) { combat(w, 0, 0); }
    if (w.phaseT >= RULE.ko) {
      if (w.wins[0] >= RULE.winsNeeded || w.wins[1] >= RULE.winsNeeded) { w.phase = PHASE.END; w.result = w.wins[0] === w.wins[1] ? 2 : w.wins[0] > w.wins[1] ? 0 : 1; } else nextRound(w);
    }
    return;
  }
  const done = w.p.some((f) => f.hp <= 0); combat(w, done ? 0 : a, done ? 0 : b);
  if (w.freeze === 0 && w.stop === 0 && !done) w.timer--;
  if (beating(w)) return;
  const [p, q] = w.p, pr = idiv(p.hp * 10000, castOf(p).hp), qr = idiv(q.hp * 10000, castOf(q).hp);
  if (p.hp <= 0 || q.hp <= 0 || w.timer <= 0) {
    if (pr >= qr) w.wins[0]++; if (qr >= pr) w.wins[1]++;
    w.phase = PHASE.KO; w.phaseT = 0;
    for (const f of w.p) if (f.hp <= 0 && f.st !== S.AIRHIT && f.st !== S.THROWN && f.st !== S.DOWN) { free(f); f.st = S.AIRHIT; f.t = 0; f.launched++; f.y = Math.max(1, f.y); f.vx = -f.face * 700; f.vy = 520; f.stun = 99; f.drag = 0; }
    emit(w, "ko", pr === qr ? 2 : pr > qr ? 0 : 1, 0, 0, 0, w.timer <= 0 && p.hp > 0 && q.hp > 0 ? 1 : 3);
  }
};
