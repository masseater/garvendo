import { PHASE, S, type Fighter, type Move, type World } from "../sim/types.ts";
import { castOf, flung, moveOf, ropeSpan, slamOf, tied } from "../sim/world.ts";
import { braced } from "./brace.ts";
import { RULE, SPINS, U } from "../tuning.ts";
import { limbOf, type Limb } from "./limb.ts";
import { FALLS, flopOf, jackOf, lieOf, RISES, stirred } from "./fall.ts";
import { crowded, gloat, gloats } from "./loom.ts";
import { behind, BOOKS, ENTER, GRAND, k, LEAPS, mix, ON, plus, recoil, RITES, SQUATS, SWAYS, X, type Pose, type Sway, type Zone } from "./pose.ts";
import { settling, type Midair } from "./midair.ts";
import { FRAMES, solve } from "./rig.ts";
import { flying, pulling, type Sling } from "./sling.ts";
import { AFTER, beat, footing, heaving, hoisted, letGo, PEAK, SLAM, strut, throwOf, writhing } from "./toss.ts";
import { beatOf, clamp, flow, paceOf, soft, strike, sweepOf, type Key, type Step } from "./track.ts";
import { slung, unwound, whirling } from "./whirl.ts";
export type Blow = { z: Zone; w: number; n: number; back: boolean; low: boolean; steps: 0 | 1 | 2; fore: boolean; prone: boolean; push: boolean; tilt: -1 | 0 | 1; rite: number; by: number; air: Midair | null };
export type Aim = { pose: Pose; n: Step; f: Step; key: string; half: number; walk: boolean; run: boolean; skid: number; limp: number; loose: number; hot: number; bite: number; limb: Limb | null; sweep?: Limb; rem: number; yaw: number; snap: number; lift: number; whip: number };
export type Self = { clock: number; blow: Blow; beat: number; wake: number; creep: number; calm: number; tow: number; taut: boolean; since: number; ward: number; hoist: number; deed: string; after: { slot: string; t: number } | null; sling: Sling | null };
const STYLE = [{ lead: 1.05, coil: 0.1 }, { lead: 1.35, coil: 0.16 }, { lead: 0.75, coil: 0.08 }, { lead: 1.1, coil: 0.12 }], LIMBS = new Map<string, Limb>();
const limb = (ch: number, slot: string): Limb => { const k = ch + slot; let l = LIMBS.get(k); if (!l) LIMBS.set(k, (l = limbOf(ch, slot, solve(FRAMES[ch], BOOKS[ch].acts[slot].K)))); return l; };
export const actOf = (f: Fighter, m: Move): string => (m.slot === "jA" && f.airUsed > 1 ? `jA${Math.min(3, f.airUsed)}` : m.slot);
export const tread = (p: Pose, ix: number, iy: number): Step => ({ x: p[ix], y: p[iy], free: p[iy] > 4, due: 0 });
export const aim = (pose: Pose, key: string, half = 3, more: Partial<Aim> = {}): Aim => ({ pose: pose.slice(), n: tread(pose, X.nfx, X.nfy), f: tread(pose, X.ffx, X.ffy), key, half, walk: false, run: false, skid: 0, limp: 0, loose: 1, hot: 0, bite: 0, limb: null, rem: 0, yaw: 34, snap: 0.5, lift: 0, whip: 0, ...more });
const swayed = (rest: Pose, { T, gain, step, w, tic }: Sway, clock: number, k = 1): Pose => { const p = rest.slice(), a = (clock / T) * Math.PI * 2, foot = step[1][Math.floor(clock / step[0]) % step[1].length]; p[X.nfx] += foot[0]; p[X.ffx] += foot[1]; for (const [c, amp, f, ph] of w) { const x = a * f - ph; p[c] += amp * gain * k * (Math.sin(x) + 0.16 * Math.sin(2 * x)); } if (tic) { const [every, len, cs] = tic, q = (clock % every) / len; if (q < 1) for (const [c, amp] of cs) p[c] += amp * k * Math.sin(Math.PI * q ** 0.5); } return p; };
export const stand = (ch: number, clock: number, k = 1): Pose => swayed(BOOKS[ch].idle[0], SWAYS[ch], clock, k);
const alive = (p: Pose, ch: number, clock: number, k: number): Pose => { const q = p.slice(), { T, gain, w } = SWAYS[ch], a = (clock / T) * Math.PI * 2; for (const [c, amp, f, ph] of w) q[c] += amp * gain * k * Math.sin(a * f - ph); return q; };
const LEAN = [17, 20, 4, 15], lift = (f: Fighter): Pose => { const ch = f.ch, v = f.vy / castOf(f).jumpV, L = LEAPS[ch], p = flow([[0.5, L[0]], [4.5, L[1]], [10, L[2]], [15.5, L[3]], [19.5, L[4]]], (1 - v) * 10, 0.5), go = Math.abs(f.vx) > 60 ? Math.sign(f.vx * f.face) : 0, k = soft(1 - Math.abs(v) * 0.7); p[X.lean] += go * LEAN[ch] * k; p[X.hd] -= go * LEAN[ch] * 0.6 * k; p[X.nfx] -= go * [22, 24, 10, 20][ch] * k; p[X.ffx] += [8, 6, 8, 10][ch] * k + (go < 0 ? 16 * k : 0); p[X.nfy] += Math.max(0, go) * 16 * k; p[X.ffy] += Math.min(0, go) * -8 * k; p[X.nhx] -= go * 16 * k; p[X.fhx] -= go * 12 * k; if (ch === 3 && f.airUsed) for (const [c, v] of [[X.nhx, -38], [X.nhy, -44], [X.fhx, 46], [X.fhy, -40]]) p[c] = v; return p; };
export const tumble = (f: Fighter): number => { const v = f.vy / castOf(f).jumpV; return Math.PI * 2 * soft((0.8 - v) / 1.45); };
const JOLTS: Record<Zone, readonly (readonly [number, number])[]> = {
  leg: [[X.ffx, 22], [X.ffy, 10], [X.py, -5], [X.lean, 6], [X.bend, 6], [X.hd, -4], [X.nhy, 12], [X.fhy, 16]], head: [[X.py, 5], [X.lean, -9], [X.bend, -14], [X.hd, 22], [X.nhy, -14], [X.fhy, -10]], gut: [[X.px, -10], [X.lean, 12], [X.bend, 20], [X.hd, -8], [X.nhx, 14], [X.fhx, 12], [X.py, -4]],
  yank: [[X.nhx, 18], [X.nhy, 8], [X.lean, 10], [X.px, 4], [X.hd, 10]], neck: [[X.hd, 16], [X.lean, 12], [X.px, 4]], slam: [],
};
const SHOVED = [[X.px, -22], [X.py, -8], [X.lean, 24], [X.bend, 42], [X.hd, -6], [X.nhx, 34], [X.nhy, 8], [X.fhx, 34], [X.fhy, 4]] as const;
const WOE = [[6, 16, 22, 0], [10, 20, 30, 24], [8, 12, 14, 26], [2, 24, 34, 38]] as const, CLASP: readonly (readonly [number, number, number, number] | null)[] = [null, null, [60, 20, -52, -56], null];
const swept = (idle: Pose, ch: number): Pose => { const p = mix(idle, FALLS[ch].leg.ks[0][1], 0.8); p[X.ffy] = Math.max(40, p[X.ffy] + 14); p[X.ffx] = Math.max(48, p[X.ffx]); return p; };
const jolt = (idle: Pose, ch: number, b: Blow): Pose => { if (b.z === "leg") return swept(idle, ch); const p = b.push ? idle.slice() : mix(idle, recoil(ch, b.z, Math.max(1, b.w)), [0.36, 0.4, 0.58, 0.82][b.w]), k = [0.5, 0.8, 1, 1][b.w]; for (const [c, v] of b.push ? SHOVED : JOLTS[b.z]) p[c] += v * k; p[X.tw] += (b.n % 2 ? 6 : -6) * k; return p; };
const SUPINE = -58, TRAILS = [X.nhx, X.nhy, X.fhx, X.fhy, X.w, X.hd, X.hy];
export const TOWED = 18;
const LATE = new Map<number, number>([[X.nhx, 0], [X.nhy, 0], [X.w, 0], [X.lean, 2], [X.tw, 2], [X.hd, 3], [X.fhx, 3], [X.fhy, 3], [X.nfx, 8], [X.nfy, 8], [X.ffx, 8], [X.ffy, 8]]);
const tame = (p: Pose, max: number): Pose => { const q = Math.abs(p[X.lean] + p[X.bend] * 0.5); if (q > max) { p[X.lean] *= max / q; p[X.bend] *= max / q; } return p; };
const SWINGS: readonly Pose[] = [
  k(4, 0, 58, 6, 10, 2, 66, -34, -24, -58, -34, 26, -72, 58, 60, 3), k(-8, -8, 40, 26, 8, -14, 58, -52, 46, -62, -8, 10, -38, 28, 0, 3),
  k(6, 4, 78, -4, 12, 6, 58, -46, -66, -6, -44, 62, -78, 92, 0, 3), k(2, 0, 48, -2, 6, 16, 54, -62, -22, -88, -54, 14, -66, 24, 0, 3),
];
const haul = (p: Pose, q: Pose, swing: Pose, t: number, taut: boolean): Pose => mix(mix(taut ? q : p.map((v, c) => v + (q[c] - v) * soft((t - (LATE.get(c) ?? 4)) / (c === X.nhx || c === X.nhy ? 2 : 5))), swing, soft((t - (taut ? 1 : 4)) / 6)), p, soft((t - 10) / (TOWED - 10)));
export const fallTime = (f: Fighter) => { const g = RULE.gravity + f.launched * RULE.sink, v = f.vy, y = f.y; return Math.max(0, (v + Math.sqrt(Math.max(0, v * v + 2 * g * y))) / g); };
export const tossed = (f: Fighter, b: Blow): boolean => b.back && b.tilt === 0 && (b.z === "head" ? f.t + fallTime(f) >= 26 : b.z === "gut" && f.t + fallTime(f) >= 19);
export const somersault = (f: Fighter): number => Math.PI * 2 * soft((f.t / (f.t + fallTime(f)) - 0.1) / 0.78);
const BRACED = [X.px, X.py, X.lean, X.bend, X.tw, X.hd, X.nhx, X.nhy, X.fhx, X.fhy] as const;
export const tension = (w: World): number => (w.phase === PHASE.FIGHT && tied(w) ? soft(1.12 - (w.rope - ropeSpan(w)) / (26 * U)) : 0);
const strained = (w: World, i: number, p: Pose, clock: number, most: number): Pose => {
  const k = tension(w) * most; if (k < 0.01) return p; const f = w.p[i], q = p.slice(), to = braced(f.ch, { kind: "held", t: 17, side: (w.p[1 - i].x - f.x) * f.face < 0 ? -1 : 1, k: 1, rise: 0 }, p), jerk = Math.sin(clock * 0.83) * 1.7 + Math.sin(clock * 0.31) * 2.4;
  for (const c of BRACED) q[c] += (to[c] - p[c]) * k * (c === X.fhx || c === X.fhy ? 0.5 : 1); q[X.lean] += jerk * k; q[X.nhx] -= jerk * k * 1.4; q[X.py] -= Math.abs(jerk) * k; if (k > 0.3) q[X.e] = to[X.e]; return q;
};
const BRAKES: readonly Pose[] = [k(-8, -14, 6, -4, 6, 4, 44, -30, ON, 0, -44, 0, 48, 0, 30, 1), k(-12, -17, 10, 0, 8, -6, 54, -34, 40, -48, -48, 0, 52, 0, 0, 1), k(-10, -23, 4, 6, -8, 0, 40, -36, 62, -6, -46, 0, 50, 0, 0, 1), k(-10, -11, -8, -4, 0, 14, -16, -62, -30, -70, -38, 0, 46, 0, 0, 4)];
type Rush = { keys: readonly Key[]; n: Stride; f: Stride; high: number };
type Stride = readonly [number, number, number];
const RUSHES: readonly Rush[] = [
  { f: [1, 11, 36], n: [4, 17, -38], high: 12, keys: [[3, k(12, -20, 28, -6, 8, -18, -8, -44, ON, 0, 0, 0, 0, 0, 22, 1)], [8, k(14, -8, 32, -16, -4, -22, 30, -36, ON, 0, 0, 0, 0, 0, 14, 1)], [12, k(14, -22, 18, 4, -8, -10, 52, -24, ON, 0, 0, 0, 0, 0, 10, 1)]] },
  { n: [0, 7, -44], f: [8, 15, 46], high: 20, keys: [[4, k(14, -14, 36, -12, 6, -26, 56, -30, 60, -20, 0, 0, 0, 0, 0, 1)], [8, k(14, -27, 40, -4, -12, -28, 14, -44, 88, -8, 0, 0, 0, 0, 0, 1)], [12, k(14, -15, 36, -12, 4, -24, 50, -30, 62, -20, 0, 0, 0, 0, 0, 1)], [16, k(8, -23, 28, 4, 20, -16, 84, -14, 24, -50, 0, 0, 0, 0, 0, 1)]] },
  { n: [0, 5, -42], f: [4, 11, 42], high: 16, keys: [[3, k(16, -22, 50, -12, -8, -40, -58, -14, -52, 8, 0, 0, 0, 0, 0, 1)], [6, k(16, -32, 58, -6, -14, -46, -76, 4, -40, -20, 0, 0, 0, 0, 0, 1)], [9, k(14, -24, 48, -14, 10, -38, -50, -10, -72, 14, 0, 0, 0, 0, 0, 1)], [12, k(4, -31, 22, 12, 12, -14, 30, -50, 20, -40, 0, 0, 0, 0, 0, 1)]] },
  { f: [1, 13, 32], n: [5, 17, -28], high: 7, keys: [[3, k(10, -14, 20, -10, 6, -2, -30, -50, -58, -20, 0, 0, 0, 0, 0, 4)], [8, k(12, -6, 26, -24, -4, -12, -52, -30, -76, 8, 0, 0, 0, 0, 0, 4)], [12, k(12, -24, 12, -8, 4, -2, -46, -40, -66, -20, 0, 0, 0, 0, 0, 4)]] },
];
const footfall = (f: Fighter, from: number, [lift, land, to]: Stride): Step => { const c = castOf(f), T = c.dashT, V = (c.dash * 100) / U / (FRAMES[f.ch].thigh + FRAMES[f.ch].shin), gone = (t: number) => (Math.min(t, T - 5) + Math.max(0, t - T + 5) / 2) * V; return f.t < lift ? { x: from - gone(f.t), y: 0, free: false, due: 0, stay: true } : { x: to + gone(T) - gone(f.t), y: 0, free: false, due: Math.max(1, land - f.t), fix: true }; };
const RETREATS: readonly (readonly Key[])[] = [
  [[3, k(-4, -36, 24, -10, -10, -10, 52, -20, ON, 0, -34, 0, 24, 0, 122, 1, 64)], [7, k(-26, 4, -20, 10, -6, 12, 62, -26, ON, 0, -8, 30, 44, 26, 136, 1, 64)], [12, k(-22, -8, -16, 8, -4, 10, 40, -10, ON, 0, -26, 14, 58, 16, 100, 1, 68)]],
  [[3, k(-10, -22, 4, -8, 10, -6, 48, 10, 40, 26, -44, 0, 38, 0, 0, 1)], [10, k(-8, -16, -4, -4, -12, 2, 40, 22, 52, 6, -44, 0, 38, 0, 0, 1)], [17, k(-12, -26, 2, -6, 8, -2, 50, 6, 38, 24, -44, 0, 38, 0, 0, 1)]],
  [],
  [[3, k(-12, -16, -4, -6, 0, 8, -14, -60, -26, -62, -34, 0, 22, 0, 0, 4)], [6, k(-8, 8, -12, -4, 0, 18, -30, -70, -44, -60, -24, 13, 10, 19, 0, 4)], [13, k(-8, 5, -16, -2, 0, 22, -38, -64, -50, -54, -16, 11, 18, 15, 0, 4)], [17, k(-12, -8, -6, -6, 0, 10, -18, -60, -34, -56, -30, 2, 26, 3, 0, 4)]],
];
const parting = (key: string, foe: number, idle: Pose, t: number): Aim => { const th = throwOf(key, foe)!; return aim(letGo(th, idle, t), "hold", 0.7, { ...strut(th, idle, t), bite: 1 - soft((t - 1) / 6), loose: 0.6, yaw: th.yaw ? 34 + (th.yaw - 34) * soft((t - 5) / 9) * (1 - soft((t - 27) / 8)) : 34 }); };
export const draw = (w: World, i: number, me: Self): Aim => {
  const f = w.p[i], o = w.p[1 - i], ch = f.ch, b = BOOKS[ch], idle = crowded(w, i, stand(ch, me.clock, me.calm)), blow = me.blow;
  if ((w.phase === PHASE.KO && w.phaseT > 75) || w.phase === PHASE.END) { const won = f.hp > 0 && (o.hp <= 0 || f.hp / castOf(f).hp >= o.hp / castOf(o).hp); if (won && f.st === S.FREE) return aim(alive(flow([[0, idle], [26, b.win[0]], [44, b.win[0]], [58, b.win[1]]], w.phaseT - 75, 2), ch, me.clock, 0.8), "win", 4); if (!won && f.hp > 0 && f.st === S.FREE) return aim(alive(flow([[0, idle], [26, b.lose]], w.phaseT - 75, 2), ch, me.clock, 1), "lose", 4); }
  if (w.phase === PHASE.INTRO && w.round === 1 && w.phaseT < RULE.entrance + 24) { const half = RULE.entrance / 2, t = w.phaseT - i * half, [p, q, r] = ENTER[ch]; return aim(alive(flow([[20, p], [34, q], [44, q], [49, r], [half, r], [half + 24, idle]], t, 1.5), ch, me.clock, 0.7 * (1 - soft((t - half) / 24))), "enter", 3); }
  if (me.deed && w.stop > 0) { const l = limb(ch, me.deed); return aim(b.acts[me.deed].K, me.deed, 2, { limb: l }); }
  if (me.sling?.role === "pull") return aim(pulling(ch, me.sling, idle), "sling", 1.6, { loose: 0.6, bite: 0.4 * (1 - soft((me.sling.t - me.sling.cross) / 6)) });
  switch (f.st) {
    case S.DASH: { const n = castOf(f).dashT, r = RUSHES[ch]; return aim(flow([[0, idle], ...r.keys, [n - 1, BRAKES[ch]]], f.t, 0.7), "dash", 1.6, { lift: r.high, loose: 0.7, n: footfall(f, idle[X.nfx], r.n), f: footfall(f, idle[X.ffx], r.f) }); }
    case S.REEL: { const p = b.dash.slice(), h = b.acts["5E"].W; p[X.nhx] = h[X.nhx] + 14; p[X.nhy] = h[X.nhy] - 14; p[X.fhx] = h[X.fhx]; p[X.fhy] = h[X.fhy] - 20; p[X.on] = 0; if (f.y > 0) { p[X.nfx] -= 16; p[X.nfy] += 30; p[X.ffx] = -30; p[X.ffy] = 40; } return aim(p, "reel", 2.2, { run: f.y === 0 }); }
    case S.BACKDASH: { const n = castOf(f).backT, own = RETREATS[ch], late = 0.6 * soft((f.t - n + 13) / 9); if (own.length) return aim(strained(w, i, flow([[0, idle], ...own, [n + 3, idle]], f.t, 0.6), me.clock, late), "back", 1.6, ch === 1 ? { walk: true } : {}); const go = b.back.slice(), end = b.pre.slice(); go[X.py] += 6; go[X.nfy] = 14; go[X.ffy] = 24; end[X.lean] -= 6; return aim(strained(w, i, flow([[0, idle], [3, mix(idle, b.pre, 0.6)], [7, go], [n - 11, b.back], [n - 7, end], [n + 4, idle]], f.t, 0.6), me.clock, late), "back", 1.6); }
    case S.PREJUMP: return aim(b.pre, "pre", 1.3);
    case S.LAND: return aim(b.pre, "land", 1.4, { loose: 1.4 });
    case S.BLOCK: {
      const g = f.crouch ? b.guardLow : b.guard, hard = [0.7, 1, 1.6, 2.1][me.ward], k = 1 - soft(f.t / (6 + hard * 4)), p = alive(g, ch, me.clock, 0.4), slide = ((f.vx / U) * 6.1 * f.face * 100) / (FRAMES[ch].thigh + FRAMES[ch].shin); p[X.px] -= k * 11 * hard; p[X.lean] -= k * 10 * hard; p[X.py] -= k * 7 * hard; p[X.bend] += k * 9 * hard; p[X.nhx] -= k * 9 * hard; p[X.fhx] -= k * 9 * hard; p[X.hd] -= k * 5 * hard;
      const foot = (c: number, from: number, drag: number): Step => ({ x: p[c] + (f.t < from ? 0 : slide), y: 0, free: false, due: f.t < from ? 0 : Math.max(1, 5 - (f.t - from)), stay: f.t < from || f.t > from + 5, fix: true, skid: f.t < from ? drag : 0 }); return aim(p, "block" + blow.n, 1.3, me.ward > 0 && Math.abs(slide) > 8 ? { skid: 1, snap: 0.92, lift: 8, n: foot(X.nfx, 5, 1), f: foot(X.ffx, me.ward > 1 ? 11 : 99, 0.78) } : { skid: 1, snap: 0.92 });
    }
    case S.HIT: {
      const shape = RITES[blow.by]?.[blow.rite]; if (shape && blow.z !== "yank") { const to = plus(idle, shape), n = Math.max(8, f.stun); return aim(flow([[0, mix(idle, to, 0.9)], [3, to], [n * 0.5, mix(to, idle, 0.4)], [n + 5, idle]], f.t, 0.8), "hit" + blow.n, 0.9, { loose: 1, snap: 0.95, skid: 0.6, lift: 10 }); }
      const low = f.crouch === 1 && blow.z !== "yank" && blow.z !== "leg", peak = low ? b.hitLo.slice() : recoil(ch, blow.z, blow.w), s = blow.n % 2 ? 1 : -1, k = [0.6, 0.85, 1.1, 1.25][blow.w], steps = blow.z === "yank" ? 0 : blow.steps, n = Math.max(8, f.stun); peak[X.tw] += s * 12 * k; peak[X.hip] += s * 5 * k; peak[X.side] += s * (blow.z === "head" ? -9 : 5) * k; peak[X.hy] += s * (blow.z === "head" ? 34 : 10) * k;
      if (blow.z === "neck") { const step = (x: number, from: number): Step => ({ x, y: 0, free: false, due: f.t < from ? 0 : Math.max(1, 5 - (f.t - from)), stay: f.t < from, skid: f.t < from ? 0.4 : 0 }), noose = recoil(ch, "neck", 1), snag = mix(idle, noose, 0.3); snag[X.hd] = idle[X.hd] + 26; for (const c of [X.nhx, X.nhy, X.fhx, X.fhy]) snag[c] += (noose[c] - snag[c]) * 0.6; const late = mix(noose, idle, 0.3); late[X.hd] = idle[X.hd] - 6; return aim(flow([[0, snag], [5, noose], [n * 0.62, late], [n + 5, idle]], f.t, 1.3), "hit" + blow.n, 1.1, { f: step(idle[X.ffx], 1), n: step(idle[X.nfx], 7), loose: 1.1, lift: 15 }); }
      if (!low && blow.z !== "yank") tame(peak, peak[X.lean] < 0 ? 38 : 48); const nape = blow.z === "head", slide = ((f.vx / U) * 6.1 * f.face * 100) / (FRAMES[ch].thigh + FRAMES[ch].shin), first = tame(mix(idle, peak, [0.72, 0.92, 0.95][steps]), low ? 90 : [27, 38, 42][steps]), wide = mix(idle, peak, steps ? 1 : 0.62), half = mix(wide, idle, 0.6); half[X.py] -= 5; half[X.hd] = idle[X.hd] - 8;
      if (!steps) { const back = mix(wide, idle, 0.72); back[X.px] = idle[X.px] - 6; back[X.py] = idle[X.py] - 7; back[X.hd] = idle[X.hd] - 13; back[X.hy] = -s * 20; back[X.nhy] -= 10; back[X.fhy] -= 6; return aim(flow([[0, first], [3, wide], [3 + n * 0.15, mix(wide, idle, 0.24)], [n * 0.8, back], [n + 9, idle]], f.t, 1.1), "hit" + blow.n, 1.1, { skid: blow.z === "yank" ? 0.85 : 0.6, loose: 1.2, snap: 0.9 }); }
      const sag = mix(wide, idle, 0.34), rear = mix(wide, idle, 0.5); sag[X.px] -= 18; sag[X.py] -= 15; sag[X.hd] = idle[X.hd] + (nape ? -24 : -18); sag[X.lean] += nape ? 14 : 0; sag[X.side] -= s * 7; sag[X.tw] -= s * 9; rear[X.px] -= 6; rear[X.py] -= 12; rear[X.lean] += WOE[ch][0]; rear[X.hd] = idle[X.hd] - WOE[ch][1]; rear[X.hy] = -s * 24; rear[X.nhx] -= 6; rear[X.nhy] -= WOE[ch][2]; rear[X.fhy] -= WOE[ch][3]; if (ch === 0) rear[X.w] = -26; const clasp = nape ? CLASP[ch] : null; if (clasp) { [sag[X.nhx], sag[X.nhy], sag[X.fhx], sag[X.fhy]] = clasp; [rear[X.nhx], rear[X.nhy], rear[X.fhx], rear[X.fhy]] = [clasp[0] - 8, clasp[1] - 16, clasp[2] + 34, clasp[3] - 6]; } const reel = steps > 1 ? first.slice() : tame(mix(idle, peak, 0.9), 26), deep = wide.slice(), ease = mix(wide, idle, 0.12), top = steps > 1 ? 6 : 8, rest = Math.max(top + 1, n * 0.28), p = f.t < top + 1 ? flow([[0, first], [4.5, reel], [top, deep], [rest, ease]], f.t, 0.8) : flow([[top, deep], [rest, ease], [Math.max(rest + 3, n * 0.46), sag], [Math.max(rest + 7, n * 0.9), rear], [n + 14, idle]], f.t, -1.5), over = steps > 1 ? 13 : 8; reel[X.px] = idle[X.px] + 4; p[X.px] -= over * soft((f.t - 4) / 5) * (1 - soft((f.t - n * 0.6) / (n * 0.4)));
      const foot = (x: number, from: number): Step => ({ x: x + slide, y: 0, free: false, due: f.t < from ? 0 : Math.max(1, 5 - (f.t - from)), stay: f.t < from || f.t > from + 5, fix: true, skid: f.t < from ? 0.3 : 0 }), back = foot(idle[X.nfx], blow.fore ? 7 : 1), front = foot(idle[X.ffx], blow.fore ? 1 : steps > 1 ? 7 : Math.max(12, n - 4)); return aim(p, "hit" + blow.n, 1.1, { n: back, f: front, loose: 1, lift: 15, snap: 0.92 });
    }
    case S.AIRHIT: {
      const own = holding(w, 1 - i); if (own) return aim(hoisted(own, idle, SLAM, ch), "held", 0.8, { limp: 0.3, loose: 0.15 });
      const rem = fallTime(f); if (me.sling?.role === "fly") { const { pose, limp, yaw } = flying(ch, me.sling, f.t + rem); return aim(pose, "sling" + blow.n, 2.2, { limp, loose: 0.3, rem, yaw, snap: 0.4 }); } const T = Math.max(17, f.t + rem), q = FALLS[ch], low = blow.low && blow.z !== "slam", first = low ? jolt(idle, ch, blow) : null, lie = lieOf(ch, blow.z, blow.air ? !blow.air.belly : blow.back); if (first && f.t === 0) { const up = blow.z === "leg"; return aim(first, "jolt" + blow.n, 24, { skid: up ? 0 : 1, snap: up ? 0.95 : 0.85, f: { ...tread(first, X.ffx, X.ffy), now: up } }); }
      const reeled = blow.air && (blow.z === "head" || blow.z === "gut" || blow.z === "leg") ? blow.air : null, { ks, limp } = reeled ? (reeled.belly ? q.dive : q[blow.z as "head"]) : blow.tilt > 0 && blow.prone ? jackOf(ch) : blow.prone ? flopOf(ch) : blow.back ? q[blow.z === "yank" || blow.z === "neck" ? "gut" : blow.z] : q.dive, beats = ks.map(([u, p], i): Key => [i || !first ? u * T : Math.min(4, u * T), blow.tilt < 0 && blow.back ? plus(p, { lean: Math.min(p[X.lean], SUPINE) }) : p]), open: Key[] = first ? [[0, first], ...beats] : [[0, blow.z === "slam" ? beats[0][1] : mix(beats[1][1], beats[0][1], 0.4)], ...beats.slice(first ? 0 : 1)], end = ks.at(-1)![0] < 1 ? [[T, lie.pose] as const] : [];
      const p = flow([...open, ...end], f.t, 0.5), tow = flung(f) || f.drag > 0 ? 99 : me.tow, away = (f.drag > 0 && f.dragV ? f.dragV : f.vx) * f.face < 0; if (tow > 0) { const turn = (v: Pose) => (away ? behind(v) : v); return aim(tow > 90 ? turn(q.yank) : haul(p, turn(q.yank), turn(SWINGS[ch]), TOWED - tow, me.taut), "tow" + blow.n, 2.6, { limp: 0.06, loose: 0.4, rem }); }
      if (reeled) { const k = soft((f.t - 6) / clamp(T - 11, 8, 26)); return aim(settling(ch, reeled, p, k), "buckle" + blow.n, 3, { limp: 0.4 + (limp[1] - 0.4) * k, loose: 0.2, rem, snap: 0.9, whip: 0.35, yaw: 34 + (lie.yaw - 34) * soft((f.t / T - 0.5) / 0.5) }); }
      return aim(p, (blow.back ? "air" : "dive") + blow.n, 3, { limp: f.t < 7 ? limp[0] : limp[1], loose: 0.2, rem, yaw: 34 + (lie.yaw - 34) * soft((f.t / T - 0.4) / 0.6) });
    }
    case S.THROWN: { const th = holding(w, 1 - i); if (th) { const t = heaveAt(o, ch), p = writhing(th, hoisted(th, idle, t, ch), ch, t, o.t - throwAt(o)); if (ch === 0) p[X.w] = mix([20], [82 - p[X.lean]], th.grip === "hands" ? soft((t - 7) / 4) : 1)[0]; return aim(p, "held", t >= PEAK ? 0.8 : 1.6, { limp: t < 7 ? 0 : t >= PEAK ? 0.3 : th.grip === "noose" ? 0.7 : 0.18, loose: t < 7 ? 0.6 : 0.15 }); } const m = moveOf(o); if (m?.slot === "4T") { const t = o.t - throwAt(o) - RULE.techWindow, { t: T, over } = SPINS[o.ch], flat = over ? 0 : soft((t - T + 7) / 7), { pose: face, yaw } = FALLS[ch].face, p = mix(slung(t, over), face, flat); if (ch === 0) p[X.w] = 82 - p[X.lean]; return aim(p, "slung", 1.8, { limp: t < 2 ? 0 : 0.16, loose: 0.3, yaw: 34 * (1 - soft(t / 8)) + yaw * flat }); } return aim(mix(recoil(ch, "gut", 1), b.air, 0.4), "caught", 1.6, { limp: 0.25 }); }
    case S.DOWN: {
      const live = f.hp > 0 && w.phase === PHASE.FIGHT, { pose: lie, yaw } = stirred(ch, blow.z, blow.back, f.t, live), heave = Math.sin(me.clock * 0.115) * soft((f.t - 14) / 20); lie[X.bend] += heave * 4; lie[X.py] += heave * 1.6; lie[X.hd] += heave * 2;
      const jerk = o.ch === 0 && o.st === S.FREE && !o.crouch && Math.abs(o.vx) < 20 && gloats(w, 1 - i) ? 0.55 * Math.sin(Math.PI * clamp((f.t - 10) / 12)) : 0, pull = Math.max(me.hoist * soft((f.t - 6) / 8), jerk), ahead = (o.x - f.x) * f.face < 0 ? -1 : 1; if (pull > 0) { const beat = Math.sin(me.clock * 0.42) * pull; lie[X.nhx] += (ahead * 92 - lie[X.nhx]) * pull; lie[X.nhy] += (26 - lie[X.nhy]) * pull; lie[X.px] += ahead * (9 + beat * 3) * pull; lie[X.py] += 5 * pull; lie[X.bend] -= Math.sign(lie[X.lean]) * (13 + beat * 4) * pull; lie[X.tw] += 18 * pull; lie[X.hd] -= Math.sign(lie[X.lean]) * 12 * pull; }
      return aim(lie, "down", 2.4, { limp: 0.05 + 0.2 * Math.max(live ? soft((f.t - 11) / 10) : 0, pull), yaw });
    }
    case S.RISE: { const { pose, yaw } = stirred(ch, blow.z, blow.back, RULE.down, f.hp > 0); return aim(flow([[0, pose], ...RISES[ch][blow.back ? 0 : 1], [RULE.rise + 6, idle]], f.t, 0.8), "rise", 2.6, { loose: 0.5, yaw: yaw + (34 - yaw) * soft(f.t / 9) }); }
    default: break;
  }
  if (f.drag > 0 && (f.st === S.FREE || f.st === S.BLOCK)) { const p = mix(idle, recoil(ch, "yank", 1), 0.75); p[X.lean] = -16; p[X.py] -= 14; return aim(p, "drag", 1.8, { skid: 0.9 }); }
  const m = moveOf(f);
  if (m && (f.st === S.ATK || f.st === S.AIR)) {
    const key = actOf(f, m), a = b.acts[key], base = f.st === S.AIR ? lift(f) : f.low ? b.crouch : idle, th = holding(w, i), l = a.limbs?.[beatOf(m, f.t)] ?? limb(ch, key), end = m.s + m.a + slamOf(m, o.ch);
    if (key === "4T" && f.contact && f.t >= throwAt(f)) { const t = f.t - throwAt(f) - RULE.techWindow, T = SPINS[ch].t; if (t < T) { const { pose, n, f: far, yaw } = whirling(ch, t); return aim(pose, "whirl", 1.2, { n, f: far, yaw, loose: 0.35 }); } const p = unwound(ch, idle, t - T); return aim(p, "whirl", 1.2, { loose: 0.6 }); }
    if (th) { const t = heaveAt(f, o.ch); return aim(heaving(th, a.K, t, o.ch), "hold", t >= PEAK ? 0.7 : 1.4, { loose: 0.7, bite: soft((t - PEAK) / 3.5), ...footing(th, idle, t) }); }
    if (throwOf(ch + key, o.ch) && f.t >= end && f.contact) return parting(ch + key, o.ch, idle, f.t - end);
    const { A, B } = paceOf(m, a.how), t0 = A + (B - A) * 0.7, all = m.freeze ?? 0, t = key === "SP" && f.t < m.s ? (w.freeze > 0 && f.t < 3 ? t0 : t0 + ((m.s - t0) * f.t) / m.s) : f.t, st = STYLE[ch];
    const q = strike(m, a, base, t, l, { ...st, hit: f.contact > 0, creep: me.creep, since: me.since }); if (f.st === S.AIR || f.y > 0) { q.n.free = q.f.free = true; }
    if (key === "SP" && w.freeze > 0 && f.t < m.s) return aim(flow([[0, base], ...GRAND[ch], [all - 3, q.pose]], all - w.freeze, 1.5), key, 2, { loose: 0.9 });
    return { pose: q.pose, n: q.n, f: q.f, key, half: clamp(m.s * 0.15, 0.8, 2.4), walk: false, run: false, skid: 0, limp: 0, loose: 0.55, hot: q.hot, bite: q.bite, limb: l, sweep: sweepOf(m, a, t), rem: 0, yaw: a.how?.yaw === undefined ? 34 : 34 + (a.how.yaw - 34) * (t < m.s ? soft((t - A) / (m.s - A - 1)) : 1 - soft((t - m.s - m.a - 1) / (m.r * 0.55))), snap: 0.5, lift: 0, whip: 0 };
  }
  if (f.st === S.AIR) { const p = lift(f); return aim(p, "air", 2, { n: { ...tread(p, X.nfx, X.nfy), free: true }, f: { ...tread(p, X.ffx, X.ffy), free: true } }); }
  if (f.guard && threat(w, i)) return aim(f.crouch ? b.guardLow : mix(idle, b.guard, 0.85), "ward" + f.crouch, 2);
  if (f.crouch) { const p = swayed(b.crouch, SQUATS[ch], me.clock); p[X.nfx] = b.idle[0][X.nfx]; p[X.ffx] = b.idle[0][X.ffx]; return aim(strained(w, i, p, me.clock, 0.45), "low", 2.6); }
  if (Math.abs(f.vx) > 20) { const go = f.vx * f.face > 0, [A, B] = go ? b.walk : b.walk.slice(2), up = mix(A, B, 0.5 + me.beat * 0.5), late = mix(A, B, 0.5 + me.wake * 0.5); for (const c of TRAILS) up[c] = late[c]; up[X.py] = b.idle[0][X.py] + 3; for (const c of [X.nfx, X.nfy, X.ffx, X.ffy]) up[c] = b.idle[0][c]; up[X.hy] += me.wake * [2, 3, 4, 0][ch]; up[X.side] += me.beat * [3, 6, 3, 4][ch]; up[X.hd] += Math.abs(me.beat) * [2, 5, 2, 2][ch]; up[X.lean] += (Math.abs(me.beat) - 0.5) * [10, 10, 8, 6][ch]; if (ch === 0) up[X.w] += (Math.abs(me.wake) - 0.4) * 16; return aim(strained(w, i, up, me.clock, go ? 0.35 : 0.66), go ? "walk" : "retreat", 3.4, { walk: true }); }
  if (me.after) return parting(ch + me.after.slot, o.ch, idle, me.after.t);
  return aim(strained(w, i, gloat(w, i, idle, me.clock), me.clock, 0.6), "idle", 4.2);
};
export const aftermath = (f: Fighter, foe: number, was: Self["after"], hold: boolean): Self["after"] => {
  const m = moveOf(f); if (f.st === S.ATK) { if (!m || !f.contact || !throwOf(f.ch + m.slot, foe)) return null; const t = f.t - throwAt(f) - slamOf(m, foe); return t >= 0 ? { slot: m.slot, t } : null; }
  return was && f.st === S.FREE && !f.crouch && !f.guard && Math.abs(f.vx) <= 20 && was.t < AFTER ? { slot: was.slot, t: was.t + (hold ? 0 : 1) } : null;
};
export const throwAt = (f: Fighter) => { const m = moveOf(f)!; return m.s + m.a; };
export const heaveAt = (f: Fighter, foe: number) => beat(f.t - throwAt(f), foe, moveOf(f)!.show);
export const holding = (w: World, i: number) => { const f = w.p[i], o = w.p[1 - i], m = moveOf(f), st = o.st; return m && f.st === S.ATK && ((f.grab && st === S.THROWN) || (w.stop > 0 && f.contact && st === S.AIRHIT && f.t === throwAt(f) + slamOf(m, o.ch))) ? throwOf(f.ch + m.slot, o.ch) ?? null : null; };
const threat = (w: World, i: number) => { const o = w.p[1 - i], m = moveOf(o); return !!m && o.t < m.s + m.a + 4 && Math.abs(o.x - w.p[i].x) < Math.max(420, m.box[1] + 60) * U; };
