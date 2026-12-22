import { CAST, slotIndex, type Cast } from "./cast.ts";
import { LAMP, RULE, STAGE, U } from "../tuning.ts";
import { IN, PHASE, S, type Box, type Event, type Fighter, type Move, type Slot, type Via, type World } from "./types.ts";

export const idiv = (a: number, b: number) => Math.trunc(a / b);
const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const FIELDS = ["ch", "x", "y", "vx", "vy", "face", "hp", "st", "t", "mv", "struck", "contact", "crouch", "guard", "stun", "stunMax", "inv", "tinv", "root", "setX", "setT", "combo", "comboT", "comboDmg", "blockRun", "airUsed", "launched", "relit", "prev", "bA", "bB", "bC", "bE", "dA", "dB", "dC", "dE", "tapF", "tapB", "lastH", "bDash", "jumpDir", "low", "grab", "used"] as const;

const fighter = (ch: number, x: number, face: number): Fighter => ({
  ch, x, y: 0, vx: 0, vy: 0, face, hp: CAST[ch].hp, st: S.FREE, t: 0, mv: -1, struck: 0, contact: 0, crouch: 0, guard: 0,
  stun: 0, stunMax: 0, inv: 0, tinv: 0, root: 0, setX: 0, setT: 0, combo: 0, comboT: 0, comboDmg: 0, blockRun: 0, airUsed: 0, launched: 0, relit: 0,
  prev: 0, bA: 99, bB: 99, bC: 99, bE: 99, dA: 0, dB: 0, dC: 0, dE: 0, tapF: 99, tapB: 99, lastH: 0, bDash: 0, jumpDir: 0, low: 0, grab: 0, used: 0,
});
export const createWorld = (a: number, b: number, rules = 0): World => ({
  f: 0, p: [fighter(a, STAGE.center - 170 * U, 1), fighter(b, STAGE.center + 170 * U, -1)], lampX: STAGE.center, lampV: 0, lampH: LAMP.height, lowT: 0, dark: 0, stop: 0, freeze: 0,
  timer: RULE.seconds * 60, phase: PHASE.INTRO, phaseT: 0, round: 1, wins: [0, 0], result: -1, rules, ev: [],
});
export const cloneWorld = (w: World): World => ({ ...w, p: [{ ...w.p[0] }, { ...w.p[1] }], wins: [w.wins[0], w.wins[1]], ev: [] });
export const hashWorld = (w: World): number => {
  let h = 0x811c9dc5;
  const mix = (n: number) => { h = Math.imul(h ^ (n & 0xffff), 0x01000193); h = Math.imul(h ^ ((n >> 16) & 0xffff), 0x01000193); };
  for (const n of [w.f, w.lampX, w.lampV, w.lampH, w.lowT, w.dark, w.stop, w.freeze, w.timer, w.phase, w.phaseT, w.round, w.wins[0], w.wins[1], w.result]) mix(n);
  for (const p of w.p) for (const k of FIELDS) mix(p[k]);
  return h >>> 0;
};
export const castOf = (f: Fighter): Cast => CAST[f.ch];
export const moveOf = (f: Fighter): Move | null => (f.mv >= 0 ? CAST[f.ch].moves[f.mv] : null);
export const totalOf = (m: Move) => m.s - 1 + m.a + m.r;
export const isActive = (m: Move, t: number) => t >= m.s && t < m.s + m.a;
export const bodyHeight = (f: Fighter) => {
  const c = castOf(f);
  if (f.st === S.DOWN) return 40 * U;
  if (f.st === S.RISE || f.crouch || f.low) return c.crouch * U;
  return c.height * U;
};
export const project = (w: World, x: number, y: number) => w.lampX + idiv((x - w.lampX) * w.lampH, w.lampH - clamp(y, 0, LAMP.clampY));
export const lit = (w: World) => w.dark === 0 && (w.rules & 1) === 0;
const worldBox = (f: Fighter, b: Box): Box => {
  const x0 = f.x + f.face * b[0] * U, x1 = f.x + f.face * b[1] * U;
  return [Math.min(x0, x1), Math.max(x0, x1), f.y + b[2] * U, f.y + b[3] * U];
};
export const limbBox = (m: Move): Box => { const [x0, x1, y0, y1] = m.box, mid = idiv(y0 + y1, 2); return [x0, x1, Math.max(0, y0, mid - 26), Math.min(y1, mid + 26)]; };
export const hurtBoxes = (f: Fighter): Box[] => {
  const c = castOf(f), h = bodyHeight(f), out: Box[] = [[f.x - c.width * U, f.x + c.width * U, f.y, f.y + h]], m = moveOf(f);
  if (m && (f.st === S.ATK || f.st === S.AIR) && m.dmg > 0 && f.t >= m.s && f.t < m.s + m.a + idiv(m.r * 2, 3)) {
    const [x0, x1, y0, y1] = m.box, mid = (y0 + y1) / 2 | 0;
    out.push(worldBox(f, [x0, idiv(x1 * 82, 100), Math.max(y0, mid - 26), Math.min(y1, mid + 26)]));
  }
  return out;
};
export const hitBox = (f: Fighter): Box | null => {
  const m = moveOf(f);
  return m && m.dmg > 0 && (f.st === S.ATK || f.st === S.AIR) && isActive(m, f.t) ? worldBox(f, m.box) : null;
};
export const castInterval = (w: World, b: Box): [number, number] => {
  const a = project(w, b[0], Math.max(0, b[2])), c = project(w, b[0], Math.max(0, b[3])), d = project(w, b[1], Math.max(0, b[2])), e = project(w, b[1], Math.max(0, b[3]));
  return [Math.min(a, c, d, e), Math.max(a, c, d, e)];
};
export const shadowSpan = (w: World, f: Fighter): [number, number] => {
  const h = bodyHeight(f), a = project(w, f.x, f.y), b = project(w, f.x, f.y + h);
  let lo = Math.min(a, b) - LAMP.margin, hi = Math.max(a, b) + LAMP.margin;
  const m = moveOf(f);
  if (m && hurtBoxes(f)[1]) { const [p, q] = castInterval(w, worldBox(f, limbBox(m))); lo = Math.min(lo, p); hi = Math.max(hi, q); }
  return [lo, hi];
};
export const shadowLength = (w: World, f: Fighter) => Math.abs(project(w, f.x, castOf(f).height * U) - f.x);
export const superReady = (w: World, f: Fighter) => lit(w) && f.y === 0 && (f.x - w.lampX) * f.face > 0 && shadowLength(w, f) * 100 >= castOf(f).height * U * RULE.superRatio;

const emit = (w: World, k: Event["k"], who: number, x: number, y: number, dir = 0, wt = 0, via: Via = "body", note = "") => { w.ev.push({ k, who, x, y, dir, w: wt, via, note }); };
const setState = (f: Fighter, st: number) => { f.st = st; f.t = 0; };
const free = (f: Fighter) => { setState(f, S.FREE); f.mv = -1; f.low = 0; f.crouch = 0; f.grab = 0; };
const begin = (w: World, i: number, slot: Slot) => {
  const f = w.p[i], air = f.y > 0;
  f.mv = slotIndex[slot]; f.struck = 0; f.contact = 0; f.guard = 0; f.grab = 0;
  f.bA = f.bB = f.bC = f.bE = 99;
  const m = castOf(f).moves[f.mv];
  if (air) { f.t = 1; f.airUsed++; } else { f.st = S.ATK; f.t = 1; f.vx = idiv(f.vx, 3); f.crouch = 0; f.low = m.low ? 1 : 0; }
  if (m.inv && m.inv[0] === 1) f.inv = Math.max(f.inv, 1);
  if (slot === "SP") { w.freeze = m.freeze ?? 0; f.used++; emit(w, "super", i, f.x, f.y + 120 * U, f.face, 3, "body", m.name); }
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
  if (f.bA < B && f.bB < B && Math.abs(f.bA - f.bB) < RULE.together) return "T";
  if (f.bC < B) return pickSpecial(f.dC);
  if (f.bE < B) return f.dE & 8 ? "4E" : f.dE & 4 ? "6E" : "5E";
  if (f.bB < B) return f.dB & 2 ? "2B" : f.dB & 4 ? "6B" : "5B";
  if (f.bA < B) return f.dA & 2 ? "2A" : "5A";
  return null;
};
const upgrade = (w: World, i: number) => {
  const f = w.p[i], m = moveOf(f);
  if (!m || f.contact || f.t > RULE.together) return;
  if ((m.slot === "5A" || m.slot === "2A") && f.bB < RULE.together) begin(w, i, "T");
  else if ((m.slot === "5B" || m.slot === "2B" || m.slot === "6B") && f.bA < RULE.together) begin(w, i, "T");
  else if ((m.slot === "5C" || m.slot === "6C" || m.slot === "2C" || m.slot === "4C") && f.bE < RULE.together && superReady(w, f)) begin(w, i, "SP");
  else if (m.slot.endsWith("E") && f.bC < RULE.together && superReady(w, f)) begin(w, i, "SP");
};
const glide = (w: World, dist: number) => { w.lampV = idiv(dist * LAMP.friction, 100); };
const special = (w: World, i: number, m: Move) => {
  const f = w.p[i], o = w.p[1 - i];
  if (m.special === "gustF" || m.special === "gustB") { w.lampV += f.face * (m.special === "gustF" ? 1 : -1) * LAMP.gust; emit(w, "gust", i, f.x, f.y + 150 * U, f.face * (m.special === "gustF" ? 1 : -1), 1); }
  else if (m.special === "lower") { w.lowT = LAMP.lowTime; emit(w, "gust", i, f.x, 180 * U, 0, 1); }
  else if (m.special === "lampBehind") { glide(w, clamp(f.x - f.face * 270 * U, LAMP.min, LAMP.max) - w.lampX); emit(w, "gust", i, f.x, 180 * U, -f.face, 1); }
  else if (m.special === "lampAcross") { glide(w, clamp(o.x + f.face * 280 * U, LAMP.min, LAMP.max) - w.lampX); emit(w, "gust", i, f.x, 180 * U, f.face, 1); }
  else if (m.special === "plant") { if (lit(w)) { f.setX = f.x; f.setT = RULE.setLife; emit(w, "plant", i, f.x, 0); } }
  else if (m.special === "warp") {
    if (!lit(w)) return;
    const to = f.setT > 0 ? f.setX : project(w, f.x, castOf(f).height * U);
    emit(w, "warp", i, f.x, 0); f.x = clamp(to, STAGE.left, STAGE.right); f.setT = 0; emit(w, "warp", i, f.x, 0);
    f.face = o.x >= f.x ? 1 : -1;
  }
};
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
const advance = (w: World, i: number, inp: number) => {
  const f = w.p[i], o = w.p[1 - i], c = castOf(f);
  if (f.inv > 0) f.inv--; if (f.tinv > 0) f.tinv--; if (f.root > 0) f.root--; if (f.setT > 0) f.setT--;
  if (o.st !== S.HIT && o.st !== S.AIRHIT && o.st !== S.THROWN) f.comboT = 0; else f.comboT++;
  f.t++;
  switch (f.st) {
    case S.DASH:
      f.vx = f.t < c.dashT - 4 ? f.face * c.dash : idiv(f.face * c.dash, 2);
      if (f.t >= 5) { const s = wants(w, f); if (s) { begin(w, i, s); break; } if (inp & IN.U) { setState(f, S.PREJUMP); f.jumpDir = 1; break; } }
      if (f.t >= c.dashT) free(f);
      break;
    case S.BACKDASH: f.vx = f.t < c.backT - 8 ? -f.face * c.back : idiv(-f.face * c.back, 4); if (f.t < 6) f.tinv = 2; if (f.t >= c.backT) free(f); break;
    case S.PREJUMP: f.vx = 0; if (f.t >= RULE.prejump) { f.st = S.AIR; f.t = 0; f.mv = -1; f.airUsed = 0; f.vy = c.jumpV; f.vx = f.jumpDir === 2 ? clamp(o.vx + idiv(o.x - f.x - f.face * 80 * U, 14), -900, 900) : f.face * f.jumpDir * c.jumpX; f.y = 1; f.crouch = 0; emit(w, "jump", i, f.x, 0); } break;
    case S.LAND: f.vx = 0; if (f.t >= RULE.landing) free(f); break;
    case S.AIR:
      if (!f.airUsed || (f.contact === 2 && f.airUsed < RULE.airHits && moveOf(f)?.slot === "jA")) {
        if (f.bB < RULE.buffer) begin(w, i, "jB"); else if (f.bA < RULE.buffer && f.airUsed < RULE.airHits - 1) begin(w, i, "jA");
      }
      break;
    case S.ATK: {
      const m = moveOf(f)!;
      upgrade(w, i);
      if (moveOf(f) !== m) break;
      f.vx = f.contact && !m.hop ? idiv(f.vx * 80, 100) : idiv(f.vx * 86, 100);
      if (m.go && !(f.contact && !m.hits)) for (const [a, b, v] of m.go) if (f.t >= a && f.t <= b) f.vx = f.face * v;
      if (m.hop && f.t === m.hop[0]) { f.vy = m.hop[1]; f.y = 1; f.vx = f.face * m.hop[2]; }
      if (m.hop && f.y > 0) f.vx = f.face * m.hop[2];
      if (m.inv && f.t >= m.inv[0] && f.t <= m.inv[1]) f.inv = Math.max(f.inv, 1);
      if (m.special && f.t === m.s) special(w, i, m);
      if (m.slot === "SP" && f.t === m.s + m.a) { w.dark = LAMP.dark; for (const q of w.p) q.setT = 0; }
      if (f.contact === 2 && m.launch && o.st === S.AIRHIT) {
        if (m.hop && f.y > 0 && (f.bA < RULE.buffer || f.bB < RULE.buffer)) { f.st = S.AIR; f.airUsed = 0; begin(w, i, f.bB < RULE.buffer ? "jB" : "jA"); break; }
        if (!m.hop && inp & IN.U) { setState(f, S.PREJUMP); f.mv = -1; f.jumpDir = 2; break; }
      }
      if (f.contact === 2 && m.onlyHit && f.t < m.s + m.a + m.r - 2) { const s = wants(w, f); if (s && m.onlyHit.includes(s)) { begin(w, i, s); break; } }
      if (f.contact && m.chain && f.t < m.s + m.a + m.r - 2) {
        const s = wants(w, f);
        if (s && !(s.endsWith("E") && f.comboT > 0 && f.relit >= RULE.relights) && (m.chain.includes(s) || (s === "SP" && m.chain.length > 0))) { if (s.endsWith("E") && f.contact === 2) f.relit++; begin(w, i, s); break; }
      }
      if (f.contact === 2 && !m.chain && m.dmg > 0 && m.slot.endsWith("C") && m.level !== "throw" && wants(w, f) === "SP") { begin(w, i, "SP"); break; }
      if (f.t > totalOf(m) && f.y === 0) free(f);
      break;
    }
    case S.BLOCK:
      f.vx = idiv(f.vx * 86, 100);
      if (f.bE < 2 && !f.struck && lit(w)) { f.struck = 1; f.bE = 99; f.stun += LAMP.yieldStun; f.stunMax = f.stun; w.lampV = clamp(w.lampV - f.face * LAMP.yield, -4200, 4200); emit(w, "gust", i, f.x, f.y + 150 * U, -f.face, 1, "body", "yield"); }
      if (f.t >= f.stun) { free(f); f.tinv = 4; } break;
    case S.HIT: f.vx = idiv(f.vx * 86, 100); if (f.t >= f.stun) { free(f); f.tinv = 6; f.launched = 0; } break;
    case S.THROWN: f.vx = 0; break;
    case S.DOWN: f.vx = idiv(f.vx * 80, 100); f.inv = 2; if (f.hp > 0 && f.t >= RULE.down && !(inp & IN.D && f.t < RULE.down + 20)) setState(f, S.RISE); break;
    case S.RISE: f.inv = 2; f.vx = 0; if (f.t >= RULE.rise) { free(f); f.inv = 0; f.tinv = RULE.wakeThrowInv; f.launched = 0; } break;
    default: break;
  }
  if (f.st !== S.BLOCK && f.blockRun > 0) f.blockRun -= Math.min(f.blockRun, 3); else if (f.st === S.BLOCK) f.blockRun++;
  if (f.st === S.FREE) act(w, i, inp);
};
const move = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i];
  if (f.y > 0 || f.vy > 0) {
    f.vy -= RULE.gravity; f.y += f.vy;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0; emit(w, "land", i, f.x, 0, 0, f.st === S.AIRHIT ? 2 : 0);
      if (f.st === S.AIRHIT) { setState(f, S.DOWN); f.inv = 2; f.mv = -1; emit(w, "down", i, f.x, 0); }
      else if (f.st === S.AIR) { setState(f, S.LAND); f.mv = -1; f.vx = 0; }
    }
  }
  f.x += f.vx;
  const cx = clamp(f.x, STAGE.left, STAGE.right);
  if (cx !== f.x && (f.st === S.HIT || f.st === S.BLOCK) && o.st === S.ATK && o.y === 0) o.x = clamp(o.x + (cx - f.x), STAGE.left, STAGE.right);
  f.x = cx;
};
const separate = (w: World) => {
  const [a, b] = w.p;
  if (a.st === S.THROWN || b.st === S.THROWN || a.st === S.DOWN || b.st === S.DOWN) return;
  const ma = moveOf(a), mb = moveOf(b);
  if (ma?.slot === "6C" && a.ch === 2 && a.st === S.ATK) return;
  if (mb?.slot === "6C" && b.ch === 2 && b.st === S.ATK) return;
  const need = (castOf(a).width + castOf(b).width) * U, gap = b.x - a.x;
  if (Math.abs(gap) >= need || a.y > b.y + bodyHeight(b) * 0.72 || b.y > a.y + bodyHeight(a) * 0.72) return;
  const dir = gap === 0 ? a.face : sign(gap), over = need - Math.abs(gap), half = Math.min(700, idiv(over + 1, 2));
  a.x = clamp(a.x - dir * half, STAGE.left, STAGE.right); b.x = clamp(b.x + dir * half, STAGE.left, STAGE.right);
  const left = need - Math.abs(b.x - a.x);
  if (left > 0) { if (a.x === STAGE.left || a.x === STAGE.right) b.x = clamp(b.x + dir * Math.min(left, 700), STAGE.left, STAGE.right); else if (b.x === STAGE.left || b.x === STAGE.right) a.x = clamp(a.x - dir * Math.min(left, 700), STAGE.left, STAGE.right); }
};
const overlap = (a: Box, b: Box) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
type Contact = { by: number; m: Move; via: Via; x: number; y: number };
const scan = (w: World, i: number): Contact | null => {
  const f = w.p[i], o = w.p[1 - i], m = moveOf(f), hb = hitBox(f);
  if (!m || !hb) return null;
  const n = m.hits ?? 1;
  if (f.struck >= n || (n > 1 && f.t < m.s + f.struck * (m.gap ?? 1))) return null;
  if (o.inv > 0) return null;
  const om = moveOf(o);
  if (om?.airInv && o.st === S.ATK && f.y > 0 && o.t >= om.airInv[0] && o.t <= om.airInv[1]) return null;
  if (m.level === "throw") {
    if (o.y > 0 || o.tinv > 0 || o.st === S.HIT || o.st === S.BLOCK || o.st === S.PREJUMP || o.st === S.AIRHIT || o.st === S.DOWN || o.st === S.RISE || o.st === S.THROWN) return null;
  }
  if (o.st === S.DOWN || o.st === S.RISE || o.st === S.THROWN || o.st === S.KO) return null;
  if (o.st === S.AIRHIT && o.launched >= RULE.juggleMax) return null;
  for (const h of hurtBoxes(o)) if (overlap(hb, h)) return { by: i, m, via: "body", x: idiv(Math.max(hb[0], h[0]) + Math.min(hb[1], h[1]), 2), y: idiv(Math.max(hb[2], h[2]) + Math.min(hb[3], h[3]), 2) };
  if (m.noShadow || !lit(w) || f.y > 0) return null;
  const reach = limbBox(m);
  if (o.y > 0) return null;
  const mine = castInterval(w, worldBox(f, reach)), theirs = shadowSpan(w, o);
  if (mine[0] < theirs[1] && mine[1] > theirs[0]) return { by: i, m, via: "shadow", x: idiv(Math.max(mine[0], theirs[0]) + Math.min(mine[1], theirs[1]), 2), y: 0 };
  if (f.setT > 0 && m.level !== "throw") {
    const face = o.x >= f.setX ? 1 : -1, bx: Box = [Math.min(f.setX, f.setX + face * m.box[1] * U), Math.max(f.setX, f.setX + face * m.box[1] * U), reach[2] * U, reach[3] * U], ci = castInterval(w, bx);
    if (ci[0] < theirs[1] && ci[1] > theirs[0]) return { by: i, m, via: "set", x: idiv(Math.max(ci[0], theirs[0]) + Math.min(ci[1], theirs[1]), 2), y: 0 };
  }
  return null;
};
const scanSet = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i], hb = hitBox(f), m = moveOf(f);
  if (!hb || !m || f.y > 0 || o.setT <= 0 || !lit(w) || m.level === "throw") return;
  const [a, b] = castInterval(w, worldBox(f, limbBox(m)));
  if (a < o.setX + 20 * U && b > o.setX - 20 * U) { o.setT = 0; o.hp = Math.max(1, o.hp - idiv(m.dmg, 2)); emit(w, "hit", 1 - i, o.setX, 0, f.face, 1, "set", "置いた影を打たれた"); }
};
const apply = (w: World, c: Contact) => {
  const f = w.p[c.by], o = w.p[1 - c.by], m = c.m, n = m.hits ?? 1, last = f.struck + 1 >= n, wt = m.dmg >= 85 ? 3 : m.dmg >= 60 ? 2 : m.dmg >= 40 ? 1 : 0;
  const dir = c.via === "set" ? (o.x >= f.setX ? 1 : -1) : o.x === f.x ? f.face : o.x > f.x ? 1 : -1;
  f.struck++;
  if (m.level === "throw") {
    const om = moveOf(o);
    if (m.slot === "T" && om?.slot === "T" && o.st === S.ATK) { free(f); free(o); f.vx = -dir * 1200; o.vx = dir * 1200; f.stun = o.stun = 16; setState(f, S.BLOCK); setState(o, S.BLOCK); w.stop = 8; emit(w, "tech", c.by, idiv(f.x + o.x, 2), 110 * U); return; }
    f.contact = 2; f.grab = 1; f.vx = 0; free(o); setState(o, S.THROWN); o.vx = 0; o.face = -dir; o.guard = 0; w.stop = 6; f.t = m.s + m.a;
    emit(w, "throw", c.by, c.x, 110 * U, dir, 2, c.via, c.via === "shadow" ? "影を掴まれた" : m.slot === "T" ? "投げられた" : "掴まれた");
    return;
  }
  const away = o.guard === 1 || (o.st === S.BLOCK && ((o.prev & (dir > 0 ? IN.R : IN.L)) !== 0 || last === false));
  const can = (o.st === S.FREE || o.st === S.BLOCK) && o.y === 0 && away;
  const low = o.st === S.BLOCK ? (o.prev & IN.D) !== 0 : o.crouch === 1;
  const wrong = c.via === "body" && ((m.level === "low" && !low) || (m.level === "over" && low));
  const shadowed = c.via === "body" ? 100 : c.via === "set" ? 80 : RULE.shadowDamage;
  const blocked = can && !wrong;
  const lampPush = idiv(m.lamp * (blocked ? LAMP.blockShare : 100), 100);
  if (lit(w)) w.lampV = clamp(w.lampV + dir * lampPush, -4200, 4200);
  const rest = m.a + m.r - (m.hits ? (m.hits - 1) * (m.gap ?? 1) : 0);
  if (blocked) {
    f.contact = Math.max(f.contact, 1);
    const heavy = o.blockRun > RULE.blockRunLimit;
    setState(o, S.BLOCK); o.crouch = low ? 1 : 0; o.guard = 1; o.mv = -1; o.stun = last ? rest + m.onBlock : (m.gap ?? 1) + 12; o.struck = 0; o.stunMax = o.stun;
    o.face = -dir; o.vx = dir * idiv(m.push * (heavy ? 260 : 110), 100);
    if (m.pull) o.vx = -dir * Math.min(1100, idiv(m.pull * U * 14, 200));
    if (heavy) o.blockRun = 0;
    if (m.slot.endsWith("C") || m.slot === "SP") o.hp = Math.max(1, o.hp - Math.max(1, idiv(m.dmg * RULE.chip, 100)));
    w.stop = Math.max(w.stop, m.stop - 1);
    emit(w, "block", c.by, c.x, c.y, dir, wt, c.via, low ? "low" : "high");
    return;
  }
  f.contact = 2;
  const om = moveOf(o), inMove = o.st === S.ATK || (o.st === S.AIR && om), counter = !!(om && inMove && o.t < om.s + om.a), punish = !!(om && inMove && !counter);
  const fresh = o.st !== S.HIT && o.st !== S.AIRHIT;
  if (fresh) { f.combo = 0; f.comboDmg = 0; f.comboT = 0; f.relit = 0; o.launched = 0; }
  f.combo++;
  const scale = Math.max(m.slot === "SP" ? 34 : 0, RULE.scale[Math.min(f.combo - 1, RULE.scale.length - 1)]);
  let dmg = idiv(idiv(m.dmg * scale, 100) * shadowed, 100);
  if (counter) dmg = idiv(dmg * RULE.counterDamage, 100);
  dmg = Math.max(1, dmg);
  o.hp = Math.max(0, o.hp - dmg); f.comboDmg += dmg;
  const air = o.y > 0 || o.st === S.AIRHIT, cap = f.combo >= RULE.comboMax || f.comboT > RULE.comboFrames;
  const note = c.via === "set" ? "置いた影から打たれた" : c.via === "shadow" ? "影を打たれた" : counter ? "出かかりを打たれた" : punish ? "隙を打たれた" : can && m.level === "low" ? "立ちガードに下段" : can && m.level === "over" ? "しゃがみガードに中段" : air && fresh ? "空中を打たれた" : fresh ? "ガードしていない" : "連続技";
  o.guard = 0; o.crouch = 0; o.low = 0; o.mv = -1; o.root = 0;
  if (last && (m.launch || m.down || air || cap || o.hp === 0)) {
    o.st = S.AIRHIT; o.t = 0; o.launched++; o.y = Math.max(o.y, 1);
    const [lx, ly] = m.launch ?? [m.down ? 420 : 340, air ? 760 : m.level === "low" ? 520 : 700];
    o.vx = dir * lx; o.vy = Math.max(260, ly - (o.launched - 1) * 110); o.stun = 99;
    if (f.y > 0 && c.via === "body" && m.slot === "jA") { o.vx = idiv(f.vx * 9, 10); o.vy = 640; f.vy = Math.max(f.vy, 480); }
    if (cap) o.launched = RULE.juggleMax;
  } else if (air) { o.st = S.AIRHIT; o.t = 0; o.y = Math.max(o.y, 1); o.vx = dir * 120; o.vy = 420; o.stun = 99; }
  else {
    setState(o, S.HIT); const decay = Math.max(0, f.combo - 7) * 2;
    o.stun = last ? Math.max(8, rest + m.onHit + (counter ? RULE.counterStun : 0) - decay) : (m.gap ?? 1) + 12; o.stunMax = o.stun; o.vx = dir * m.push; o.crouch = m.level === "low" ? 1 : 0;
    if (m.root) o.root = m.root;
  }
  o.face = -dir;
  if (m.pull) o.vx = -dir * Math.min(2200, idiv(m.pull * U * 14, 100));
  w.stop = Math.max(w.stop, m.stop + (counter ? 3 : 0));
  emit(w, "hit", c.by, c.x, c.y, dir, wt, c.via, note);
};
const thrown = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i], m = moveOf(f);
  if (!m || !f.grab || o.st !== S.THROWN) return;
  const k = f.t - (m.s + m.a), hold = (castOf(f).width + castOf(o).width + 6) * U;
  if (o.t === 1 && m.pull) emit(w, "warp", 1 - i, o.x, 0);
  const tx = clamp(f.x + f.face * hold, STAGE.left, STAGE.right), step = m.pull ? 6000 : 1600;
  o.x += clamp(tx - o.x, -step, step);
  if (m.slot === "T" && k <= RULE.techWindow && o.bA < RULE.together && o.bB < RULE.together) {
    free(f); free(o); f.stun = o.stun = 18; setState(f, S.BLOCK); setState(o, S.BLOCK); f.vx = -f.face * 1100; o.vx = f.face * 1100; o.bA = o.bB = 99; emit(w, "tech", 1 - i, idiv(f.x + o.x, 2), 110 * U); return;
  }
  if (k === 20) {
    o.hp = Math.max(0, o.hp - m.dmg); f.combo = 1; f.comboDmg = m.dmg; f.comboT = 0; setState(o, S.AIRHIT); o.launched = RULE.juggleMax; o.y = Math.max(o.y, 40 * U); o.vy = 380; o.vx = f.face * m.push; o.stun = 99; f.grab = 0;
    w.stop = m.stop; w.lampV = clamp(w.lampV + f.face * m.lamp, -4200, 4200); emit(w, "hit", i, o.x, 90 * U, f.face, 3, "body", m.slot === "T" ? "投げられた" : "掴み技");
  }
};
const lamp = (w: World) => {
  if (w.lowT > 0) { w.lowT--; w.lampH = Math.max(LAMP.lowest, w.lampH - LAMP.drop); } else w.lampH = Math.min(LAMP.height, w.lampH + LAMP.rise);
  if (w.dark > 0 && --w.dark === 0) emit(w, "relight", -1, w.lampX, LAMP.height);
  w.lampX += w.lampV; w.lampV -= idiv(w.lampV * LAMP.friction, 100); if (Math.abs(w.lampV) < 13) w.lampV = 0;
  if (w.lampX < LAMP.min) { w.lampX = LAMP.min; w.lampV = idiv(-w.lampV, 4); } if (w.lampX > LAMP.max) { w.lampX = LAMP.max; w.lampV = idiv(-w.lampV, 4); }
};
const nextRound = (w: World) => {
  const [a, b] = w.p; w.p = [fighter(a.ch, STAGE.center - 170 * U, 1), fighter(b.ch, STAGE.center + 170 * U, -1)];
  w.p[0].prev = a.prev; w.p[1].prev = b.prev; w.lampX = STAGE.center; w.lampV = 0; w.lampH = LAMP.height; w.lowT = 0; w.dark = 0; w.stop = 0; w.freeze = 0; w.timer = RULE.seconds * 60; w.round++; w.phase = PHASE.INTRO; w.phaseT = 0; emit(w, "round", -1, 0, 0, 0, w.round);
};
const combat = (w: World, i0: number, i1: number) => {
  const inp = [i0, i1];
  for (const i of [0, 1]) readButtons(w.p[i], inp[i], w.freeze > 0 || w.stop > 0 ? 0 : 1);
  if (w.freeze > 0) { w.freeze--; return; }
  if (w.stop > 0) { w.stop--; return; }
  advance(w, 0, i0); advance(w, 1, i1);
  thrown(w, 0); thrown(w, 1);
  move(w, 0); move(w, 1); separate(w); lamp(w);
  const a = scan(w, 0), b = scan(w, 1);
  scanSet(w, 0); scanSet(w, 1);
  if (a && b) {
    const ta = a.m.level === "throw", tb = b.m.level === "throw";
    if (ta && tb && a.m.slot === "T" && b.m.slot === "T") apply(w, a);
    else if (ta && !tb) apply(w, b); else if (tb && !ta) apply(w, a);
    else if (ta && tb) apply(w, a.m.slot === "T" ? b : a);
    else { apply(w, a); apply(w, b); }
  } else if (a) apply(w, a); else if (b) apply(w, b);
};
export const normalize = (n: number) => { let v = n & 255; if ((v & 3) === 3) v &= ~3; if ((v & 12) === 12) v &= ~IN.D; return v; };
export const step = (w: World, in0: number, in1: number): void => {
  w.ev.length = 0;
  if (w.phase === PHASE.END) return;
  const a = normalize(in0), b = normalize(in1);
  w.f++; w.phaseT++;
  if (w.phase === PHASE.INTRO) {
    readButtons(w.p[0], a); readButtons(w.p[1], b);
    if (w.phaseT === 1 && w.round === 1) emit(w, "round", -1, 0, 0, 0, 1);
    if (w.phaseT >= RULE.intro) { w.phase = PHASE.FIGHT; w.phaseT = 0; emit(w, "fight", -1, 0, 0); }
    return;
  }
  if (w.phase === PHASE.KO) {
    if (w.phaseT % 3 === 0 || w.phaseT > 60) { combat(w, 0, 0); }
    if (w.phaseT >= RULE.ko) {
      if (w.wins[0] >= RULE.winsNeeded || w.wins[1] >= RULE.winsNeeded) { w.phase = PHASE.END; w.result = w.wins[0] === w.wins[1] ? 2 : w.wins[0] > w.wins[1] ? 0 : 1; } else nextRound(w);
    }
    return;
  }
  combat(w, a, b);
  if (w.freeze === 0 && w.stop === 0) w.timer--;
  const [p, q] = w.p, pr = idiv(p.hp * 10000, castOf(p).hp), qr = idiv(q.hp * 10000, castOf(q).hp);
  if (p.hp <= 0 || q.hp <= 0 || w.timer <= 0) {
    if (pr >= qr) w.wins[0]++; if (qr >= pr) w.wins[1]++;
    w.phase = PHASE.KO; w.phaseT = 0;
    emit(w, "ko", pr === qr ? 2 : pr > qr ? 0 : 1, 0, 0, 0, w.timer <= 0 && p.hp > 0 && q.hp > 0 ? 1 : 3);
  }
};
