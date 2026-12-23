import { PHASE, S, type Fighter, type World } from "../sim/types.ts";
import { castOf, flung, moveOf } from "../sim/world.ts";
import { RULE, U } from "../tuning.ts";
import { limbOf, type Limb } from "./limb.ts";
import { AIRS, BOOKS, ENTER, GRAND, LEAPS, mix, recoil, RISES, SWAYS, THROWS, X, type Pose, type Zone } from "./pose.ts";
import { FRAMES, solve } from "./rig.ts";
import { clamp, flow, paceOf, soft, strike, type Step } from "./track.ts";
export type Blow = { z: Zone; w: number; n: number; back: boolean };
export type Aim = { pose: Pose; n: Step; f: Step; key: string; half: number; walk: boolean; run: boolean; skid: number; limp: number; loose: number; hot: number; bite: number; limb: Limb | null; rem: number };
export type Self = { clock: number; blow: Blow; stride: number; creep: number; calm: number };
const STYLE = [{ lead: 1.05, coil: 0.1 }, { lead: 1.35, coil: 0.16 }, { lead: 0.75, coil: 0.08 }, { lead: 1.1, coil: 0.12 }], LIMBS = new Map<string, Limb>(), PUMP = [0, 40, 10, 0], GLIDES = [false, false, false, true];
const limb = (ch: number, slot: string): Limb => { const k = ch + slot; let l = LIMBS.get(k); if (!l) LIMBS.set(k, (l = limbOf(ch, slot, solve(FRAMES[ch], BOOKS[ch].acts[slot].K)))); return l; };
const tread = (p: Pose, ix: number, iy: number): Step => ({ x: p[ix], y: p[iy], free: p[iy] > 4, due: 0 });
export const aim = (pose: Pose, key: string, half = 3, more: Partial<Aim> = {}): Aim => ({ pose, n: tread(pose, X.nfx, X.nfy), f: tread(pose, X.ffx, X.ffy), key, half, walk: false, run: false, skid: 0, limp: 0, loose: 1, hot: 0, bite: 0, limb: null, rem: 0, ...more });
export const stand = (ch: number, clock: number, k = 1): Pose => { const p = BOOKS[ch].idle[0].slice(), { T, gain, step, w, tic } = SWAYS[ch], a = (clock / T) * Math.PI * 2, foot = step[1][Math.floor(clock / step[0]) % step[1].length]; p[X.nfx] += foot[0]; p[X.ffx] += foot[1]; for (const [c, amp, f, ph] of w) { const x = a * f - ph; p[c] += amp * gain * k * (Math.sin(x) + 0.16 * Math.sin(2 * x)); } if (tic) { const [every, len, cs] = tic, q = (clock % every) / len; if (q < 1) for (const [c, amp] of cs) p[c] += amp * k * Math.sin(Math.PI * q ** 0.5); } return p; };
const alive = (p: Pose, ch: number, clock: number, k: number): Pose => { const q = p.slice(), { T, gain, w } = SWAYS[ch], a = (clock / T) * Math.PI * 2; for (const [c, amp, f, ph] of w) q[c] += amp * gain * k * Math.sin(a * f - ph); return q; };
const LEAN = [8, 12, 4, 6], lift = (f: Fighter): Pose => { const ch = f.ch, v = f.vy / castOf(f).jumpV, L = LEAPS[ch], p = flow([[0.5, L[0]], [4.5, L[1]], [10, L[2]], [15.5, L[3]], [19.5, L[4]]], (1 - v) * 10, 0.5), go = Math.abs(f.vx) > 60 ? Math.sign(f.vx * f.face) : 0, k = soft(1 - Math.abs(v) * 0.7); p[X.lean] += go * LEAN[ch] * k; p[X.hd] -= go * LEAN[ch] * 0.6 * k; p[X.nfx] -= go * 10 * k; p[X.ffx] += go * 8 * k; return p; };
export const tumble = (f: Fighter): number => { const v = f.vy / castOf(f).jumpV; return Math.PI * 2 * soft((0.8 - v) / 1.45); };
const fallTime = (f: Fighter) => { const g = RULE.gravity + f.launched * RULE.sink, v = f.vy, y = f.y; return Math.max(0, (v + Math.sqrt(Math.max(0, v * v + 2 * g * y))) / g); };
export const draw = (w: World, i: number, me: Self): Aim => {
  const f = w.p[i], o = w.p[1 - i], ch = f.ch, b = BOOKS[ch], idle = stand(ch, me.clock, me.calm), blow = me.blow;
  if ((w.phase === PHASE.KO && w.phaseT > 75) || w.phase === PHASE.END) { const won = f.hp > 0 && (o.hp <= 0 || f.hp / castOf(f).hp >= o.hp / castOf(o).hp); if (won && f.st === S.FREE) return aim(alive(flow([[0, idle], [26, b.win[0]], [44, b.win[0]], [58, b.win[1]]], w.phaseT - 75, 2), ch, me.clock, 0.8), "win", 4); if (!won && f.hp > 0 && f.st === S.FREE) return aim(alive(flow([[0, idle], [26, b.lose]], w.phaseT - 75, 2), ch, me.clock, 1), "lose", 4); }
  if (w.phase === PHASE.INTRO && w.round === 1 && w.phaseT < RULE.entrance + 24) { const half = RULE.entrance / 2, t = w.phaseT - i * half, [p, q, r] = ENTER[ch]; return aim(alive(flow([[20, p], [34, q], [44, q], [49, r], [half, r], [half + 24, idle]], t, 1.5), ch, me.clock, 0.7 * (1 - soft((t - half) / 24))), "enter", 3); }
  switch (f.st) {
    case S.DASH: { const n = castOf(f).dashT, p = (f.t < n - 4 ? b.dash : mix(b.dash, b.pre, 0.5)).slice(), A = PUMP[ch] * me.stride, sole = (x: number): Step => ({ x: x * 0.5, y: 0, free: false, due: 0 }); p[X.nhx] -= A; p[X.fhx] += A; p[X.nhy] += Math.abs(A) * 0.3; p[X.tw] -= A * 0.35; return aim(p, "dash", 2.2, { run: true, loose: 0.6, ...(GLIDES[ch] ? {} : { n: sole(p[X.nfx]), f: sole(p[X.ffx]) }) }); }
    case S.REEL: { const p = b.dash.slice(), h = b.acts["5E"].W; p[X.nhx] = h[X.nhx] + 14; p[X.nhy] = h[X.nhy] - 14; p[X.fhx] = h[X.fhx]; p[X.fhy] = h[X.fhy] - 20; p[X.on] = 0; if (f.y > 0) { p[X.nfx] -= 16; p[X.nfy] += 30; p[X.ffx] = -30; p[X.ffy] = 40; } return aim(p, "reel", 2.2, { run: f.y === 0 }); }
    case S.BACKDASH: { const n = castOf(f).backT, go = b.back.slice(), end = b.pre.slice(); go[X.py] += 6; go[X.nfy] = 14; go[X.ffy] = 24; end[X.lean] -= 6; return aim(flow([[0, idle], [3, mix(idle, b.pre, 0.6)], [7, go], [n - 11, b.back], [n - 7, end], [n + 4, idle]], f.t, 0.6), "back", 1.6); }
    case S.PREJUMP: return aim(b.pre, "pre", 1.3);
    case S.LAND: return aim(b.pre, "land", 1.4, { loose: 1.4 });
    case S.BLOCK: { const g = f.crouch ? b.guardLow : b.guard, k = 1 - soft(f.t / 9), p = alive(g, ch, me.clock, 0.4); p[X.px] -= k * 10; p[X.lean] -= k * 11; p[X.py] -= k * 6; p[X.bend] += k * 9; p[X.nhx] -= k * 9; p[X.fhx] -= k * 9; return aim(p, "block" + blow.n, 1.3, { skid: 1 }); }
    case S.HIT: {
      const low = f.crouch === 1 && blow.z !== "yank" && blow.z !== "leg", peak = low ? b.hitLo.slice() : recoil(ch, blow.z, blow.w), s = blow.n % 2 ? 1 : -1, heavy = blow.w > 1, top = heavy ? 5 : 3, k = [0.6, 0.85, 1.1, 1.25][blow.w]; peak[X.tw] += s * 12 * k; peak[X.hip] += s * 5 * k; peak[X.side] += s * (blow.z === "head" ? -9 : 5) * k; peak[X.hy] += s * (blow.z === "head" ? 34 : 10) * k;
      const first = mix(idle, peak, heavy ? 0.86 : 0.74), wide = mix(idle, peak, 1.14), n = Math.max(8, f.stun), half = mix(wide, idle, 0.62); half[X.py] -= 5; half[X.hd] = idle[X.hd] - 8; return aim(flow([[0, first], [top, wide], [top + n * (heavy ? 0.24 : 0.14), mix(wide, peak, 0.6)], [n * 0.68, half], [n + 5, idle]], f.t, 1.1), "hit" + blow.n, 1.1, { skid: blow.z === "yank" ? 0.85 : heavy ? 0.45 : 0.2, loose: 1.2 });
    }
    case S.AIRHIT: { const rem = fallTime(f), u = clamp(f.t / Math.max(1, f.t + rem)), a = AIRS[ch], tow = flung(f) || f.drag > 0, z: Zone = tow ? "yank" : blow.z, air = a[z], land = blow.back ? a.land : a.face, p = mix(air, land, soft((u - 0.4) / 0.6)); p[X.py] = air[X.py] + (land[X.py] - air[X.py]) * u; if (tow) return aim(air, "tow" + blow.n, 2.6, { limp: 0.06, rem }); return aim(p, "air" + blow.n, 3.2, { limp: 0.035, rem }); }
    case S.THROWN: { const th = holding(w, 1 - i); if (th) { const p = flow([[0, idle], ...th.foe], o.t - throwAt(o), 0); if (ch === 0) p[X.w] = 82 - p[X.lean]; return aim(p, "held", 1.6, { limp: 0.2 }); } return aim(mix(recoil(ch, "gut", 1), b.air, 0.4), "caught", 1.6, { limp: 0.25 }); }
    case S.DOWN: { const lie = (blow.back ? AIRS[ch].land : AIRS[ch].face).slice(), heave = Math.sin(me.clock * 0.115) * soft((f.t - 14) / 20); lie[X.bend] += heave * 4; lie[X.py] += heave * 1.6; lie[X.hd] += heave * 5; return aim(lie, "down", 2.4, { limp: f.t < 12 ? 0.02 : 0.07, rem: 0 }); }
    case S.RISE: return aim(flow([...RISES[ch][blow.back ? 0 : 1], [RULE.rise + 6, idle]], f.t, 0.8), "rise", 2.6, { loose: 0.5 });
    default: break;
  }
  if (f.drag > 0 && (f.st === S.FREE || f.st === S.BLOCK)) { const p = mix(idle, recoil(ch, "yank", 1), 0.75); p[X.lean] = -16; p[X.py] -= 14; return aim(p, "drag", 1.8, { skid: 0.9 }); }
  const m = moveOf(f);
  if (m && (f.st === S.ATK || f.st === S.AIR)) {
    const key = m.slot, a = b.acts[key], base = f.st === S.AIR ? lift(f) : f.low ? b.crouch : idle, th = holding(w, i), l = limb(ch, key), end = m.s + m.a + 20;
    if (th) return aim(flow([[0, a.K], ...th.me], f.t - throwAt(f), 0.6), "hold", 1.4);
    if (key === "T" && f.t >= end && f.contact) return aim(f.t < end + 2 ? THROWS[ch + "T"].me.at(-1)![1] : idle, f.t < end + 2 ? "hold" : "let", 3.6);
    if (ch === 1 && key === "6C" && f.t >= end && f.contact) return aim(f.t < end + 3 ? THROWS["16C"].me.at(-1)![1] : idle, f.t < end + 3 ? "hold" : "let", 4);
    if (f.grab) { const q = f.t - (m.s + m.a); return aim(q < 14 ? b.hold : q < 24 ? (key === "SP" ? b.acts["2B"].K : b.acts["6B"].K) : idle, q < 14 ? "lift" : q < 24 ? "slam" : "let", q < 14 ? 3 : q < 24 ? 1.6 : 4); }
    const { A, B } = paceOf(m, a.how), t0 = A + (B - A) * 0.7, all = m.freeze ?? 0, t = key === "SP" && f.t < m.s ? (w.freeze > 0 ? t0 : t0 + ((m.s - t0) * f.t) / m.s) : f.t, st = STYLE[ch];
    const q = strike(m, a, base, t, l, { ...st, hit: f.contact > 0, creep: me.creep }); if (f.st === S.AIR || f.y > 0) { q.n.free = q.f.free = true; }
    if (key === "SP" && w.freeze > 0 && f.t < m.s) return aim(flow([[0, base], ...GRAND[ch], [all - 3, q.pose]], all - w.freeze, 1.5), key, 2, { loose: 0.9 });
    return { pose: q.pose, n: q.n, f: q.f, key, half: clamp(m.s * 0.15, 0.8, 2.4), walk: false, run: false, skid: 0, limp: 0, loose: 0.55, hot: q.hot, bite: q.bite, limb: l, rem: 0 };
  }
  if (f.st === S.AIR) { const p = lift(f); return aim(p, "air", 2, { n: { ...tread(p, X.nfx, X.nfy), free: true }, f: { ...tread(p, X.ffx, X.ffy), free: true } }); }
  if (f.guard && threat(w, i)) return aim(f.crouch ? b.guardLow : mix(idle, b.guard, 0.85), "ward" + f.crouch, 2);
  if (f.crouch) { const p = b.crouch.slice(); for (const c of [X.py, X.nhy, X.fhy, X.bend, X.hd]) p[c] += (idle[c] - b.idle[0][c]) * 0.7; p[X.nfx] = b.idle[0][X.nfx]; p[X.ffx] = b.idle[0][X.ffx]; return aim(p, "low", 2.6); }
  if (Math.abs(f.vx) > 20) { const go = f.vx * f.face > 0, k = clamp(0.5 + me.stride * 0.5), up = mix(b.walk[0], b.walk[2], k); up[X.py] = b.idle[0][X.py] + 3; for (const c of [X.nfx, X.nfy, X.ffx, X.ffy]) up[c] = b.idle[0][c]; up[X.lean] += go ? 5 : -9; if (!go) up[X.hd] -= 3; up[X.tw] += me.stride * [5, 4, 5, 3][ch]; up[X.w] -= me.stride * 5; up[X.side] += me.stride * [2, 5, 2, 4][ch]; up[X.hd] += Math.abs(me.stride) * [2, 5, 2, 6][ch]; return aim(up, go ? "walk" : "retreat", 3.4, { walk: true }); }
  return aim(idle, "idle", 4.2);
};
export const throwAt = (f: Fighter) => { const m = moveOf(f)!; return m.s + m.a; };
export const holding = (w: World, i: number) => { const f = w.p[i], m = moveOf(f); return m && f.grab && w.p[1 - i].st === S.THROWN ? THROWS[f.ch + m.slot] ?? null : null; };
const threat = (w: World, i: number) => { const o = w.p[1 - i], m = moveOf(o); return !!m && o.t < m.s + m.a + 4 && Math.abs(o.x - w.p[i].x) < 420 * U; };
