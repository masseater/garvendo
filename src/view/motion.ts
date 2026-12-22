import { castOf, moveOf, totalOf } from "../sim/world.ts";
import { PHASE, S, type Fighter, type World } from "../sim/types.ts";
import { BOOKS, mix, swing, X, type Pose } from "./pose.ts";
import { U } from "../tuning.ts";
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), out = (t: number) => (t >= 1 ? 1 : 1 - (1 - t) ** 3), snap = (t: number, n: number) => Math.floor(t / n) * n;
export type Drawn = { pose: Pose; smear: number; spin: number };
const cycle = (ps: Pose[], t: number) => { const n = ps.length, i = Math.floor(t) % n; return mix(ps[i], ps[(i + 1) % n], ease(t - Math.floor(t))); };
export const draw = (w: World, i: number, clock: number): Drawn => {
  const f: Fighter = w.p[i], b = BOOKS[f.ch], idle = mix(b.idle[0], b.idle[1], 0.5 - 0.5 * Math.cos(snap(clock, 4) * 0.075)), o = w.p[1 - i];
  const D = (pose: Pose, smear = 0, spin = 0): Drawn => ({ pose, smear, spin });
  if (w.phase === PHASE.KO && w.phaseT > 75 || w.phase === PHASE.END) { const won = w.p[i].hp > 0 && (w.p[1 - i].hp <= 0 || w.p[i].hp / castOf(f).hp >= o.hp / castOf(o).hp); if (won && f.st === S.FREE) { const t = (w.phaseT - 75) / 26; return D(t < 1 ? mix(idle, b.win[0], ease(t)) : mix(b.win[0], b.win[1], out((t - 1.3) * 1.4))); } if (!won && f.hp > 0 && f.st === S.FREE) return D(mix(idle, b.lose, ease((w.phaseT - 75) / 20))); }
  switch (f.st) {
    case S.DASH: return D(mix(idle, b.dash, out(f.t / 5)));
    case S.BACKDASH: { const n = castOf(f).backT; return D(f.t < n - 7 ? mix(idle, b.back, out(f.t / 4)) : mix(b.back, b.pre, ease((f.t - n + 7) / 7) * 0.7)); }
    case S.PREJUMP: return D(mix(idle, b.pre, out(f.t / 3)));
    case S.LAND: return D(b.pre);
    case S.BLOCK: { const g = f.crouch ? b.guardLow : b.guard, k = Math.max(0, 1 - f.t / 7), p = g.slice(); p[X.px] -= k * 9; p[X.lean] -= k * 9; p[X.py] -= k * 5; return D(p); }
    case S.HIT: { const g = f.crouch ? b.hitLo : b.hitHi, t = f.t / Math.max(1, f.stun), p = g.slice(); const j = Math.max(0, 1 - f.t / 8); p[X.lean] += (f.crouch ? 1 : -1) * j * 14; p[X.px] -= j * 10; return D(t < 0.55 ? p : mix(p, idle, ease((t - 0.55) / 0.5))); }
    case S.AIRHIT: { const p = mix(b.hitHi, b.air, out(f.t / 7)); if (f.vy < 0) return D(mix(p, b.down, ease(-f.vy / 1600))); return D(p); }
    case S.THROWN: return D(mix(b.hitHi, b.air, 0.35 + 0.3 * Math.sin(f.t * 0.9)));
    case S.DOWN: { const p = b.down.slice(); if (f.t < 6) p[X.py] += (6 - f.t) * 1.4; return D(p); }
    case S.RISE: return D(f.t < 9 ? mix(b.down, b.rise, out(f.t / 9)) : mix(b.rise, idle, ease((f.t - 9) / 9)));
    default: break;
  }
  const m = moveOf(f);
  if (m && (f.st === S.ATK || f.st === S.AIR)) {
    const t = f.t, key = m.slot, a = b.acts[key], total = totalOf(m), base = f.st === S.AIR ? (f.vy > 0 ? b.up : b.fall) : f.low ? b.crouch : idle;
    if (f.grab) { const q = t - (m.s + m.a); return D(q < 14 ? mix(a.K, b.hold, out(q / 11)) : q < 22 ? mix(b.hold, m.slot === "SP" ? b.acts["2B"].K : b.acts["6B"].K, out((q - 13) / 5)) : mix(b.acts["6B"].F ?? b.acts["6B"].K, idle, ease((q - 24) / 12))); }
    const reach = Math.max(2, Math.floor(m.s * 0.5));
    const brk = m.s >= 10 ? 2 : 1;
    if (t < m.s - brk) return D(t <= reach ? mix(base, a.W, out(snap(t, 2) / reach)) : swing(a.W, a.K, -0.05 * ease((t - reach) / 4), -0.08 * ease((t - reach) / 4)));
    if (t < m.s) return D(t < m.s - 1 ? swing(a.W, a.K, 0.42, 0.02) : swing(a.W, a.K, 0.76, 0.2), 1);
    const last = m.s + m.a;
    if (t < last) {
      if ((m.hits ?? 1) > 1 && a.K2) { const g = m.gap ?? 4, q = Math.floor((t - m.s) / g), s = ((t - m.s) % g) / g; const A = q % 2 ? a.K2 : a.K, B = q % 2 ? a.K : a.K2; return D(mix(B, A, out(s * 2.2)), s < 0.35 ? 1 : 0); }
      const s = (t - m.s) / Math.max(1, m.a); return D(mix(a.K, a.K2 ?? mix(a.W, a.K, 1.07), out(s * 1.4)), t - m.s < 2 ? 0.7 : 0);
    }
    const fo = a.F ?? mix(a.K, base, 0.4), q = (snap(t, 2) - last) / Math.max(1, total - last);
    return D(q < 0.42 ? mix(a.K2 ?? a.K, fo, out(q / 0.42)) : mix(fo, f.y > 0 ? b.fall : idle, ease((q - 0.42) / 0.58)));
  }
  if (f.st === S.AIR) { const v = f.vy / castOf(f).jumpV; return D(v > 0.2 ? mix(b.up, b.pre, Math.max(0, v - 0.85) * 3) : mix(b.up, b.fall, ease((0.2 - v) / 0.7))); }
  if (f.guard && threat(w, i)) return D(f.crouch ? b.guardLow : mix(idle, b.guard, 0.85));
  if (f.crouch) return D(mix(idle, b.crouch, out(Math.min(6, f.t) / 4)));
  if (Math.abs(f.vx) > 20) { const c = castOf(f), dir = Math.sign(f.vx) * f.face, stride = c.height * 0.52; const t = (f.x / U / stride) * 4 * f.face; return D(mix(idle, cycle(b.walk, ((t % 4) + 4) % 4), dir > 0 ? 0.95 : 0.85)); }
  return D(idle);
};
export const sweep = (w: World, i: number): Pose[] => { const f = w.p[i], m = moveOf(f)!, a = BOOKS[f.ch].acts[m.slot]; return Array.from({ length: 9 }, (_, n) => swing(a.W, a.K, 0.6 + n * 0.05, 0.12 + n * 0.11)); };
const threat = (w: World, i: number) => { const o = w.p[1 - i], m = moveOf(o); return !!m && o.t < m.s + m.a + 4 && Math.abs(o.x - w.p[i].x) < 420 * U; };
