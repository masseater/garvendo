import { castOf, flung, moveOf, totalOf } from "../sim/world.ts";
import { PHASE, S, type Fighter, type World } from "../sim/types.ts";
import { BOOKS, ENTER, keyed, mix, ON, recoil, swing, THROWS, X, type Pose, type Zone } from "./pose.ts";
import { RULE, U } from "../tuning.ts";
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), out = (t: number) => (t >= 1 ? 1 : 1 - (1 - t) ** 3);
export type Drawn = { pose: Pose; smear: number; spin: number };
const cycle = (ps: Pose[], t: number) => { const n = ps.length, i = Math.floor(t) % n; return mix(ps[i], ps[(i + 1) % n], ease(t - Math.floor(t))); };
export const draw = (w: World, i: number, clock: number, blow: { z: Zone; w: number } = { z: "head", w: 1 }): Drawn => {
  const f: Fighter = w.p[i], b = BOOKS[f.ch], idle = mix(b.idle[0], b.idle[1], 0.5 - 0.5 * Math.cos(clock * 0.075)), o = w.p[1 - i];
  const D = (pose: Pose, smear = 0, spin = 0): Drawn => ({ pose, smear, spin });
  if (w.phase === PHASE.KO && w.phaseT > 75 || w.phase === PHASE.END) { const won = w.p[i].hp > 0 && (w.p[1 - i].hp <= 0 || w.p[i].hp / castOf(f).hp >= o.hp / castOf(o).hp); if (won && f.st === S.FREE) { const t = (w.phaseT - 75) / 26; return D(t < 1 ? mix(idle, b.win[0], ease(t)) : mix(b.win[0], b.win[1], out((t - 1.3) * 1.4))); } if (!won && f.hp > 0 && f.st === S.FREE) return D(mix(idle, b.lose, ease((w.phaseT - 75) / 20))); }
  if (w.phase === PHASE.INTRO && w.round === 1 && w.phaseT < RULE.entrance + 24) { const half = RULE.entrance / 2, t = w.phaseT - i * half, [p, q, r] = ENTER[f.ch]; return D(t < 20 ? p : t < 44 ? mix(p, q, out((t - 20) / 11)) : t < half ? mix(q, r, out((t - 43) / 5)) : mix(r, idle, ease((t - half) / 22))); }
  switch (f.st) {
    case S.DASH: return D(mix(idle, b.dash, out(f.t / 5)));
    case S.REEL: { const p = b.dash.slice(), h = b.acts["5E"].W; p[X.nhx] = h[X.nhx] + 14; p[X.nhy] = h[X.nhy] - 14; if (p[X.fhx] !== ON) { p[X.fhx] = h[X.fhx]; p[X.fhy] = h[X.fhy] - 20; } if (f.y > 0) { p[X.nfx] -= 16; p[X.nfy] += 30; p[X.ffx] = -30; p[X.ffy] = 40; } return D(mix(b.acts["5E"].K, p, out(f.t / 4)), f.t < 4 ? 0.5 : 0); }
    case S.BACKDASH: { const n = castOf(f).backT; return D(f.t < n - 7 ? mix(idle, b.back, out(f.t / 4)) : mix(b.back, b.pre, ease((f.t - n + 7) / 7) * 0.7)); }
    case S.PREJUMP: return D(mix(idle, b.pre, out(f.t / 3)));
    case S.LAND: return D(b.pre);
    case S.BLOCK: { const g = f.crouch ? b.guardLow : b.guard, k = Math.max(0, 1 - f.t / 7), p = g.slice(); p[X.px] -= k * 9; p[X.lean] -= k * 9; p[X.py] -= k * 5; return D(p); }
    case S.HIT: { const low = f.crouch && blow.z !== "yank" && blow.z !== "leg", t = f.t / Math.max(1, f.stun), p = low ? b.hitLo.slice() : recoil(f.ch, blow.z, blow.w), j = Math.max(0, 1 - f.t / 8) * (0.5 + blow.w * 0.3), s = blow.z === "head" && !low ? -1 : 1; p[X.lean] += s * j * 14; p[X.hd] += s * j * -12; p[X.px] -= j * 10; return D(t < 0.55 ? p : mix(p, idle, ease((t - 0.55) / 0.5))); }
    case S.AIRHIT: {
      const flail = (p: Pose, k: number) => { const v = Math.sin(f.t * 0.5), u = Math.cos(f.t * 0.43); p[X.nhx] += u * 14 * k; p[X.nhy] += v * 26 * k; if (p[X.fhx] !== ON) { p[X.fhx] -= v * 16 * k; p[X.fhy] -= u * 26 * k; } p[X.nfx] += v * 12 * k; p[X.nfy] -= u * 18 * k; p[X.ffx] -= u * 14 * k; p[X.ffy] += v * 20 * k; p[X.hd] += v * 9 * k; return D(p); };
      if (flung(f)) return flail(mix(recoil(f.ch, "yank", 2), b.down, 0.25 + 0.4 * ease(f.t / 14)), 1);
      if (f.drag > 0) return D(mix(recoil(f.ch, "yank", 2), b.air, 0.25)); if (blow.z === "slam") return D(mix(recoil(f.ch, "slam", 2), b.down, ease(f.t / 9)));
      const p = mix(recoil(f.ch, blow.z, blow.w), b.air, out(f.t / 7)); p[X.lean] -= Math.min(18, f.t * 1.6); return flail(f.vy < 0 ? mix(p, b.down, ease(-f.vy / 1600)) : p, f.y > 40 * U ? 0.9 : 0.4);
    }
    case S.THROWN: { const th = holding(w, 1 - i); return D(th ? keyed(th.foe, idle, w.p[1 - i].t - throwAt(w.p[1 - i])) : mix(recoil(f.ch, "gut", 1), b.air, 0.35 + 0.1 * Math.sin(f.t * 0.9))); }
    case S.DOWN: { const p = b.down.slice(); if (f.t < 6) p[X.py] += (6 - f.t) * 1.4; return D(p); }
    case S.RISE: return D(f.t < 9 ? mix(b.down, b.rise, out(f.t / 9)) : mix(b.rise, idle, ease((f.t - 9) / 9)));
    default: break;
  }
  if (f.drag > 0 && (f.st === S.FREE || f.st === S.BLOCK)) { const p = mix(idle, recoil(f.ch, "yank", 1), 0.75); p[X.lean] = -16; p[X.py] -= 14; return D(p); }
  const m = moveOf(f);
  if (m && (f.st === S.ATK || f.st === S.AIR)) {
    const t = f.t, key = m.slot, a = b.acts[key], total = totalOf(m), base = f.st === S.AIR ? (f.vy > 0 ? b.up : b.fall) : f.low ? b.crouch : idle;
    const th = holding(w, i); if (th) return D(keyed(th.me, a.K, t - throwAt(f)));
    if (m.slot === "T" && t >= m.s + m.a + 20 && f.contact) { const q = t - m.s - m.a - 20, k = THROWS[f.ch + "T"].me.at(-1)![1]; return D(mix(k, idle, ease(Math.max(0, q - 2) / 8))); }
    if (f.ch === 1 && m.slot === "6C" && t >= m.s + m.a + 20 && f.contact) { const q = t - m.s - m.a - 20; return D(mix(THROWS["16C"].me.at(-1)![1], idle, ease(Math.max(0, q - 3) / 12))); }
    if (f.grab) { const q = t - (m.s + m.a); return D(q < 14 ? mix(a.K, b.hold, out(q / 11)) : q < 22 ? mix(b.hold, m.slot === "SP" ? b.acts["2B"].K : b.acts["6B"].K, out((q - 13) / 5)) : mix(b.acts["6B"].F ?? b.acts["6B"].K, idle, ease((q - 24) / 12))); }
    const reach = Math.max(2, Math.floor(m.s * 0.5));
    const brk = m.s >= 10 ? 2 : 1;
    if (m.slot === "SP" && t <= reach) return D(w.freeze > 0 ? mix(base, a.W, out(((m.freeze ?? 1) - w.freeze) / 16)) : a.W);
    if (t < m.s - brk) return D(t <= reach ? mix(base, a.W, out(t / reach)) : swing(a.W, a.K, -0.05 * ease((t - reach) / 4), -0.08 * ease((t - reach) / 4)));
    if (t < m.s) return D(t < m.s - 1 ? swing(a.W, a.K, 0.42, 0.02) : swing(a.W, a.K, 0.76, 0.2), 1);
    const last = m.s + m.a; if (a.C && f.contact && t < last + 5) return D(a.C);
    if (t < last) {
      if ((m.hits ?? 1) > 1 && a.K2) { const g = m.gap ?? 4, q = Math.floor((t - m.s) / g), s = ((t - m.s) % g) / g; const A = q % 2 ? a.K2 : a.K, B = q % 2 ? a.K : a.K2; return D(q === 0 ? a.K : mix(B, A, out(0.35 + s * 2.6)), s < 0.35 ? 1 : 0); }
      const s = (t - m.s) / Math.max(1, m.a); return D(mix(a.K, a.K2 ?? mix(a.W, a.K, 1.07), out(s * 1.4)), t - m.s < 2 ? 0.7 : 0);
    }
    const fo = a.F ?? mix(a.K, base, 0.4), q = (t - last) / Math.max(1, total - last);
    return D(q < 0.42 ? mix((f.contact ? a.C : undefined) ?? a.K2 ?? a.K, fo, out(q / 0.42)) : mix(fo, f.y > 0 ? b.fall : idle, ease((q - 0.42) / 0.58)));
  }
  if (f.st === S.AIR) { const v = f.vy / castOf(f).jumpV; return D(v > 0.2 ? mix(b.up, b.pre, Math.max(0, v - 0.85) * 3) : mix(b.up, b.fall, ease((0.2 - v) / 0.7))); }
  if (f.guard && threat(w, i)) return D(f.crouch ? b.guardLow : mix(idle, b.guard, 0.85));
  if (f.crouch) return D(mix(idle, b.crouch, out(Math.min(6, f.t) / 4)));
  if (Math.abs(f.vx) > 20) { const c = castOf(f), dir = Math.sign(f.vx) * f.face, stride = c.height * 0.52; const t = (f.x / U / stride) * 4 * f.face; return D(mix(idle, cycle(b.walk, ((t % 4) + 4) % 4), dir > 0 ? 0.95 : 0.85)); }
  return D(idle);
};
const throwAt = (f: Fighter) => { const m = moveOf(f)!; return m.s + m.a; };
export const holding = (w: World, i: number) => { const f = w.p[i], m = moveOf(f); return m && f.grab && w.p[1 - i].st === S.THROWN ? THROWS[f.ch + m.slot] ?? null : null; };
export const sweep = (w: World, i: number): Pose[] => { const f = w.p[i], m = moveOf(f)!, a = BOOKS[f.ch].acts[m.slot]; return Array.from({ length: 9 }, (_, n) => swing(a.W, a.K, 0.6 + n * 0.05, 0.12 + n * 0.11)); };
const threat = (w: World, i: number) => { const o = w.p[1 - i], m = moveOf(o); return !!m && o.t < m.s + m.a + 4 && Math.abs(o.x - w.p[i].x) < 420 * U; };
