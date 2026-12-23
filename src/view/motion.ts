import { PHASE, S, type Fighter, type World } from "../sim/types.ts";
import { castOf, flung, moveOf } from "../sim/world.ts";
import { HOISTS, RULE, SPINS, U } from "../tuning.ts";
import { limbOf, type Limb } from "./limb.ts";
import { FALLS, flopOf, jackOf, lieOf, RISES } from "./fall.ts";
import { BOOKS, ENTER, GRAND, LEAPS, mix, plus, recoil, SWAYS, X, type Pose, type Zone } from "./pose.ts";
import { FRAMES, solve } from "./rig.ts";
import { beat, footing, heaving, hoisted, letGo, PEAK, SLAM, THROWS } from "./toss.ts";
import { beatOf, clamp, flow, paceOf, soft, strike, type Key, type Step } from "./track.ts";
import { slung, unwound, whirling } from "./whirl.ts";
export type Blow = { z: Zone; w: number; n: number; back: boolean; low: boolean; steps: 0 | 1 | 2; fore: boolean; prone: boolean; push: boolean; tilt: -1 | 0 | 1 };
export type Aim = { pose: Pose; n: Step; f: Step; key: string; half: number; walk: boolean; run: boolean; skid: number; limp: number; loose: number; hot: number; bite: number; limb: Limb | null; rem: number; yaw: number; snap: number; lift: number };
export type Self = { clock: number; blow: Blow; stride: number; beat: number; wake: number; creep: number; calm: number; tow: number; taut: boolean; since: number; deed: string };
const STYLE = [{ lead: 1.05, coil: 0.1 }, { lead: 1.35, coil: 0.16 }, { lead: 0.75, coil: 0.08 }, { lead: 1.1, coil: 0.12 }], LIMBS = new Map<string, Limb>(), PUMP = [0, 40, 10, 0];
const limb = (ch: number, slot: string): Limb => { const k = ch + slot; let l = LIMBS.get(k); if (!l) LIMBS.set(k, (l = limbOf(ch, slot, solve(FRAMES[ch], BOOKS[ch].acts[slot].K)))); return l; };
const tread = (p: Pose, ix: number, iy: number): Step => ({ x: p[ix], y: p[iy], free: p[iy] > 4, due: 0 });
export const aim = (pose: Pose, key: string, half = 3, more: Partial<Aim> = {}): Aim => ({ pose: pose.slice(), n: tread(pose, X.nfx, X.nfy), f: tread(pose, X.ffx, X.ffy), key, half, walk: false, run: false, skid: 0, limp: 0, loose: 1, hot: 0, bite: 0, limb: null, rem: 0, yaw: 34, snap: 0.5, lift: 0, ...more });
export const stand = (ch: number, clock: number, k = 1): Pose => { const p = BOOKS[ch].idle[0].slice(), { T, gain, step, w, tic } = SWAYS[ch], a = (clock / T) * Math.PI * 2, foot = step[1][Math.floor(clock / step[0]) % step[1].length]; p[X.nfx] += foot[0]; p[X.ffx] += foot[1]; for (const [c, amp, f, ph] of w) { const x = a * f - ph; p[c] += amp * gain * k * (Math.sin(x) + 0.16 * Math.sin(2 * x)); } if (tic) { const [every, len, cs] = tic, q = (clock % every) / len; if (q < 1) for (const [c, amp] of cs) p[c] += amp * k * Math.sin(Math.PI * q ** 0.5); } return p; };
const alive = (p: Pose, ch: number, clock: number, k: number): Pose => { const q = p.slice(), { T, gain, w } = SWAYS[ch], a = (clock / T) * Math.PI * 2; for (const [c, amp, f, ph] of w) q[c] += amp * gain * k * Math.sin(a * f - ph); return q; };
const LEAN = [17, 20, 4, 15], lift = (f: Fighter): Pose => { const ch = f.ch, v = f.vy / castOf(f).jumpV, L = LEAPS[ch], p = flow([[0.5, L[0]], [4.5, L[1]], [10, L[2]], [15.5, L[3]], [19.5, L[4]]], (1 - v) * 10, 0.5), go = Math.abs(f.vx) > 60 ? Math.sign(f.vx * f.face) : 0, k = soft(1 - Math.abs(v) * 0.7); p[X.lean] += go * LEAN[ch] * k; p[X.hd] -= go * LEAN[ch] * 0.6 * k; p[X.nfx] -= go * [22, 24, 10, 20][ch] * k; p[X.ffx] += [8, 6, 8, 10][ch] * k + (go < 0 ? 16 * k : 0); p[X.nfy] += Math.max(0, go) * 16 * k; p[X.ffy] += Math.min(0, go) * -8 * k; p[X.nhx] -= go * 16 * k; p[X.fhx] -= go * 12 * k; return p; };
export const tumble = (f: Fighter): number => { const v = f.vy / castOf(f).jumpV; return Math.PI * 2 * soft((0.8 - v) / 1.45); };
const JOLTS: Record<Zone, readonly (readonly [number, number])[]> = {
  leg: [[X.ffx, 22], [X.ffy, 10], [X.py, -5], [X.lean, 6], [X.bend, 6], [X.hd, -4], [X.nhy, 12], [X.fhy, 16]], head: [[X.py, 5], [X.lean, -9], [X.bend, -14], [X.hd, 22], [X.nhy, -14], [X.fhy, -10]], gut: [[X.px, -10], [X.lean, 12], [X.bend, 20], [X.hd, -8], [X.nhx, 14], [X.fhx, 12], [X.py, -4]],
  yank: [[X.nhx, 18], [X.nhy, 8], [X.lean, 10], [X.px, 4], [X.hd, 10]], neck: [[X.hd, 16], [X.lean, 12], [X.px, 4]], slam: [],
};
const SHOVED = [[X.px, -8], [X.py, -4], [X.lean, -20], [X.bend, 24], [X.hd, -14], [X.nhx, 26], [X.nhy, 14], [X.fhx, 26], [X.fhy, 10]] as const;
const jolt = (idle: Pose, ch: number, b: Blow): Pose => { const p = b.push ? idle.slice() : mix(idle, recoil(ch, b.z, Math.max(1, b.w)), [0.36, 0.4, 0.58, 0.82][b.w]), k = [0.5, 0.8, 1, 1][b.w]; for (const [c, v] of b.push ? SHOVED : JOLTS[b.z]) p[c] += v * k; p[X.tw] += (b.n % 2 ? 6 : -6) * k; return p; };
const SUPINE = -58, TRAILS = [X.nhx, X.nhy, X.fhx, X.fhy, X.w, X.hd, X.hy];
export const TOWED = 18;
const LATE = new Map<number, number>([[X.nhx, 0], [X.nhy, 0], [X.w, 0], [X.lean, 2], [X.tw, 2], [X.hd, 3], [X.fhx, 3], [X.fhy, 3], [X.nfx, 8], [X.nfy, 8], [X.ffx, 8], [X.ffy, 8]]);
const tame = (p: Pose, max: number): Pose => { const q = Math.abs(p[X.lean] + p[X.bend] * 0.5); if (q > max) { p[X.lean] *= max / q; p[X.bend] *= max / q; } return p; };
const haul = (p: Pose, q: Pose, t: number): Pose => p.map((v, c) => v + (q[c] - v) * soft((t - (LATE.get(c) ?? 4)) / (c === X.nhx || c === X.nhy ? 2 : 5)));
export const fallTime = (f: Fighter) => { const g = RULE.gravity + f.launched * RULE.sink, v = f.vy, y = f.y; return Math.max(0, (v + Math.sqrt(Math.max(0, v * v + 2 * g * y))) / g); };
export const tossed = (f: Fighter, b: Blow): boolean => b.z === "head" && b.back && b.tilt === 0 && f.t + fallTime(f) >= 26;
export const somersault = (f: Fighter): number => Math.PI * 2 * soft((f.t / (f.t + fallTime(f)) - 0.1) / 0.78);
export const draw = (w: World, i: number, me: Self): Aim => {
  const f = w.p[i], o = w.p[1 - i], ch = f.ch, b = BOOKS[ch], idle = stand(ch, me.clock, me.calm), blow = me.blow;
  if ((w.phase === PHASE.KO && w.phaseT > 75) || w.phase === PHASE.END) { const won = f.hp > 0 && (o.hp <= 0 || f.hp / castOf(f).hp >= o.hp / castOf(o).hp); if (won && f.st === S.FREE) return aim(alive(flow([[0, idle], [26, b.win[0]], [44, b.win[0]], [58, b.win[1]]], w.phaseT - 75, 2), ch, me.clock, 0.8), "win", 4); if (!won && f.hp > 0 && f.st === S.FREE) return aim(alive(flow([[0, idle], [26, b.lose]], w.phaseT - 75, 2), ch, me.clock, 1), "lose", 4); }
  if (w.phase === PHASE.INTRO && w.round === 1 && w.phaseT < RULE.entrance + 24) { const half = RULE.entrance / 2, t = w.phaseT - i * half, [p, q, r] = ENTER[ch]; return aim(alive(flow([[20, p], [34, q], [44, q], [49, r], [half, r], [half + 24, idle]], t, 1.5), ch, me.clock, 0.7 * (1 - soft((t - half) / 24))), "enter", 3); }
  if (me.deed && w.stop > 0) { const l = limb(ch, me.deed); return aim(b.acts[me.deed].K, me.deed, 2, { limb: l }); }
  switch (f.st) {
    case S.DASH: { const n = castOf(f).dashT, p = (f.t < n - 4 ? b.dash : mix(b.dash, b.pre, 0.5)).slice(), A = PUMP[ch] * me.stride, sole = (x: number): Step => ({ x: x * 0.5, y: 0, free: false, due: 0 }); p[X.nhx] -= A; p[X.fhx] += A; p[X.nhy] += Math.abs(A) * 0.3; p[X.tw] -= A * 0.35; return aim(p, "dash", 2.2, { run: true, loose: 0.6, n: sole(p[X.nfx]), f: sole(p[X.ffx]) }); }
    case S.REEL: { const p = b.dash.slice(), h = b.acts["5E"].W; p[X.nhx] = h[X.nhx] + 14; p[X.nhy] = h[X.nhy] - 14; p[X.fhx] = h[X.fhx]; p[X.fhy] = h[X.fhy] - 20; p[X.on] = 0; if (f.y > 0) { p[X.nfx] -= 16; p[X.nfy] += 30; p[X.ffx] = -30; p[X.ffy] = 40; } return aim(p, "reel", 2.2, { run: f.y === 0 }); }
    case S.BACKDASH: { const n = castOf(f).backT, go = b.back.slice(), end = b.pre.slice(); go[X.py] += 6; go[X.nfy] = 14; go[X.ffy] = 24; end[X.lean] -= 6; return aim(flow([[0, idle], [3, mix(idle, b.pre, 0.6)], [7, go], [n - 11, b.back], [n - 7, end], [n + 4, idle]], f.t, 0.6), "back", 1.6); }
    case S.PREJUMP: return aim(b.pre, "pre", 1.3);
    case S.LAND: return aim(b.pre, "land", 1.4, { loose: 1.4 });
    case S.BLOCK: { const g = f.crouch ? b.guardLow : b.guard, k = 1 - soft(f.t / 9), p = alive(g, ch, me.clock, 0.4); p[X.px] -= k * 10; p[X.lean] -= k * 11; p[X.py] -= k * 6; p[X.bend] += k * 9; p[X.nhx] -= k * 9; p[X.fhx] -= k * 9; return aim(p, "block" + blow.n, 1.3, { skid: 1 }); }
    case S.HIT: {
      const low = f.crouch === 1 && blow.z !== "yank" && blow.z !== "leg", peak = low ? b.hitLo.slice() : recoil(ch, blow.z, blow.w), s = blow.n % 2 ? 1 : -1, k = [0.6, 0.85, 1.1, 1.25][blow.w], steps = blow.z === "yank" ? 0 : blow.steps, n = Math.max(8, f.stun); peak[X.tw] += s * 12 * k; peak[X.hip] += s * 5 * k; peak[X.side] += s * (blow.z === "head" ? -9 : 5) * k; peak[X.hy] += s * (blow.z === "head" ? 34 : 10) * k;
      if (blow.z === "neck") { const step = (x: number, from: number): Step => ({ x, y: 0, free: false, due: f.t < from ? 0 : Math.max(1, 5 - (f.t - from)), stay: f.t < from, skid: f.t < from ? 0.4 : 0 }), noose = recoil(ch, "neck", 1), snag = mix(idle, noose, 0.3); snag[X.hd] = idle[X.hd] + 26; for (const c of [X.nhx, X.nhy, X.fhx, X.fhy]) snag[c] += (noose[c] - snag[c]) * 0.6; const late = mix(noose, idle, 0.3); late[X.hd] = idle[X.hd] - 6; return aim(flow([[0, snag], [5, noose], [n * 0.62, late], [n + 5, idle]], f.t, 1.3), "hit" + blow.n, 1.1, { f: step(idle[X.ffx], 1), n: step(idle[X.nfx], 7), loose: 1.1, lift: 15 }); }
      if (!low && blow.z !== "yank") tame(peak, peak[X.lean] < 0 ? 38 : 48); const slide = ((f.vx / U) * 6.1 * f.face * 100) / (FRAMES[ch].thigh + FRAMES[ch].shin), first = tame(mix(idle, peak, [0.74, 0.86, 0.95][steps]), low ? 90 : [24, 30, 40][steps]), wide = mix(idle, peak, steps ? 1 : 1.12), half = mix(wide, idle, 0.6); half[X.py] -= 5; half[X.hd] = idle[X.hd] - 8;
      if (!steps) return aim(flow([[0, first], [3, wide], [3 + n * 0.14, mix(wide, peak, 0.6)], [n * 0.68, half], [n + 5, idle]], f.t, 1.1), "hit" + blow.n, 1.1, { skid: blow.z === "yank" ? 0.85 : 0.6, loose: 1.2 });
      const reel = steps > 1 ? first.slice() : tame(mix(idle, peak, 0.9), 26), deep = wide.slice(), ease = mix(wide, idle, 0.12), top = steps > 1 ? 6 : 8, rest = Math.max(top + 1, n * 0.46), p = f.t < top + 1 ? flow([[0, first], [4.5, reel], [top, deep], [rest, ease]], f.t, 0.8) : flow([[top, deep], [rest, ease], [Math.max(rest + 2, n * 0.76), half], [n + 5, idle]], f.t, -1.5), over = steps > 1 ? 13 : 8; reel[X.px] = idle[X.px] + 4; p[X.px] -= over * soft((f.t - 4) / 5) * (1 - soft((f.t - n * 0.6) / (n * 0.4)));
      const foot = (x: number, from: number): Step => ({ x: x + slide, y: 0, free: false, due: f.t < from ? 0 : Math.max(1, 5 - (f.t - from)), stay: f.t < from || f.t > from + 5, fix: true, skid: f.t < from ? 0.3 : 0 }), back = foot(idle[X.nfx], blow.fore ? 7 : 1), front = foot(idle[X.ffx], blow.fore ? 1 : steps > 1 ? 7 : Math.max(12, n - 4)); return aim(p, "hit" + blow.n, 1.1, { n: back, f: front, loose: 1, lift: 15, snap: steps > 1 ? 0.92 : 0.7 });
    }
    case S.AIRHIT: {
      const own = holding(w, 1 - i); if (own) return aim(hoisted(own, idle, SLAM, ch), "held", 0.8, { limp: 0.3, loose: 0.15 });
      const rem = fallTime(f), T = Math.max(17, f.t + rem), q = FALLS[ch], low = blow.low && blow.z !== "slam", first = low ? jolt(idle, ch, blow) : null, lie = lieOf(ch, blow.z, blow.back); if (first && f.t === 0) return aim(first, "jolt" + blow.n, 24, { skid: 1, snap: 0.75 });
      const { ks, limp } = blow.tilt > 0 && blow.prone ? jackOf(ch) : blow.prone ? flopOf(ch) : blow.back ? q[blow.z === "yank" || blow.z === "neck" ? "gut" : blow.z] : q.dive, beats = ks.map(([u, p], i): Key => [i || !first ? u * T : Math.min(4, u * T), blow.tilt < 0 && blow.back ? plus(p, { lean: Math.min(p[X.lean], SUPINE) }) : p]), open: Key[] = first ? [[0, first], ...beats] : [[0, blow.z === "slam" ? beats[0][1] : mix(beats[1][1], beats[0][1], 0.4)], ...beats.slice(first ? 0 : 1)], end = ks.at(-1)![0] < 1 ? [[T, lie.pose] as const] : [];
      const p = flow([...open, ...end], f.t, 0.5), tow = flung(f) || f.drag > 0 ? 99 : me.tow; if (tow > 0) return aim(tow > 90 ? q.yank : me.taut ? mix(q.yank, p, soft((TOWED - tow) / TOWED)) : haul(p, q.yank, TOWED - tow), "tow" + blow.n, 2.6, { limp: 0.06, loose: 0.4, rem });
      return aim(p, (blow.back ? "air" : "dive") + blow.n, 3, { limp: f.t < 7 ? limp[0] : limp[1], loose: 0.2, rem, yaw: 34 + (lie.yaw - 34) * soft((f.t / T - 0.4) / 0.6) });
    }
    case S.THROWN: { const th = holding(w, 1 - i); if (th) { const t = beat(o.t - throwAt(o), ch), p = hoisted(th, idle, t, ch); if (ch === 0) p[X.w] = 82 - p[X.lean]; return aim(p, "held", t >= PEAK ? 0.8 : 1.6, { limp: t < 7 ? 0 : t >= PEAK ? 0.3 : 0.18, loose: t < 7 ? 0.6 : 0.15 }); } const m = moveOf(o); if (m?.slot === "4T") { const t = o.t - throwAt(o) - RULE.techWindow, { t: T, over } = SPINS[o.ch], flat = over ? 0 : soft((t - T + 7) / 7), { pose: face, yaw } = FALLS[ch].face, p = mix(slung(t, over), face, flat); if (ch === 0) p[X.w] = 82 - p[X.lean]; return aim(p, "slung", 1.8, { limp: t < 2 ? 0 : 0.16, loose: 0.3, yaw: 34 * (1 - soft(t / 8)) + yaw * flat }); } return aim(mix(recoil(ch, "gut", 1), b.air, 0.4), "caught", 1.6, { limp: 0.25 }); }
    case S.DOWN: { const { pose, yaw } = lieOf(ch, blow.z, blow.back), lie = pose.slice(), heave = Math.sin(me.clock * 0.115) * soft((f.t - 14) / 20); lie[X.bend] += heave * 4; lie[X.py] += heave * 1.6; lie[X.hd] += heave * 2; return aim(lie, "down", 2.4, { limp: 0.05, yaw }); }
    case S.RISE: { const { pose, yaw } = lieOf(ch, blow.z, blow.back); return aim(flow([[0, pose], ...RISES[ch][blow.back ? 0 : 1], [RULE.rise + 6, idle]], f.t, 0.8), "rise", 2.6, { loose: 0.5, yaw: yaw + (34 - yaw) * soft(f.t / 9) }); }
    default: break;
  }
  if (f.drag > 0 && (f.st === S.FREE || f.st === S.BLOCK)) { const p = mix(idle, recoil(ch, "yank", 1), 0.75); p[X.lean] = -16; p[X.py] -= 14; return aim(p, "drag", 1.8, { skid: 0.9 }); }
  const m = moveOf(f);
  if (m && (f.st === S.ATK || f.st === S.AIR)) {
    const key = m.slot, a = b.acts[key], base = f.st === S.AIR ? lift(f) : f.low ? b.crouch : idle, th = holding(w, i), l = a.limbs?.[beatOf(m, f.t)] ?? limb(ch, key), end = m.s + m.a + HOISTS[o.ch].slam;
    if (key === "4T" && f.contact && f.t >= throwAt(f)) { const t = f.t - throwAt(f) - RULE.techWindow, T = SPINS[ch].t; if (t < T) { const { pose, n, f: far, yaw } = whirling(ch, t); return aim(pose, "whirl", 1.2, { n, f: far, yaw, loose: 0.35 }); } const p = unwound(ch, idle, t - T); return aim(p, "whirl", 1.2, { loose: 0.6 }); }
    if (th) { const t = beat(f.t - throwAt(f), o.ch); return aim(heaving(th, a.K, t, o.ch), "hold", t >= PEAK ? 0.7 : 1.4, { loose: 0.7, bite: soft((t - PEAK) / 3.5), ...footing(th, idle, t) }); }
    if (THROWS[ch + key] && f.t >= end && f.contact) return aim(letGo(THROWS[ch + key].end, idle, f.t - end), "hold", 0.7, { ...footing(THROWS[ch + key], idle, SLAM + f.t - end), bite: 1 - soft((f.t - end - 1) / 6) });
    const { A, B } = paceOf(m, a.how), t0 = A + (B - A) * 0.7, all = m.freeze ?? 0, t = key === "SP" && f.t < m.s ? (w.freeze > 0 && f.t < 3 ? t0 : t0 + ((m.s - t0) * f.t) / m.s) : f.t, st = STYLE[ch];
    const q = strike(m, a, base, t, l, { ...st, hit: f.contact > 0, creep: me.creep, since: me.since }); if (f.st === S.AIR || f.y > 0) { q.n.free = q.f.free = true; }
    if (key === "SP" && w.freeze > 0 && f.t < m.s) return aim(flow([[0, base], ...GRAND[ch], [all - 3, q.pose]], all - w.freeze, 1.5), key, 2, { loose: 0.9 });
    return { pose: q.pose, n: q.n, f: q.f, key, half: clamp(m.s * 0.15, 0.8, 2.4), walk: false, run: false, skid: 0, limp: 0, loose: 0.55, hot: q.hot, bite: q.bite, limb: l, rem: 0, yaw: a.how?.yaw === undefined ? 34 : 34 + (a.how.yaw - 34) * (t < m.s ? soft((t - A) / (m.s - A - 1)) : 1 - soft((t - m.s - m.a - 1) / (m.r * 0.55))), snap: 0.5, lift: 0 };
  }
  if (f.st === S.AIR) { const p = lift(f); return aim(p, "air", 2, { n: { ...tread(p, X.nfx, X.nfy), free: true }, f: { ...tread(p, X.ffx, X.ffy), free: true } }); }
  if (f.guard && threat(w, i)) return aim(f.crouch ? b.guardLow : mix(idle, b.guard, 0.85), "ward" + f.crouch, 2);
  if (f.crouch) { const p = b.crouch.slice(); for (const c of [X.py, X.nhy, X.fhy, X.bend, X.hd]) p[c] += (idle[c] - b.idle[0][c]) * 0.7; p[X.nfx] = b.idle[0][X.nfx]; p[X.ffx] = b.idle[0][X.ffx]; return aim(p, "low", 2.6); }
  if (Math.abs(f.vx) > 20) { const go = f.vx * f.face > 0, [A, B] = go ? b.walk : b.walk.slice(2), up = mix(A, B, 0.5 + me.beat * 0.5), late = mix(A, B, 0.5 + me.wake * 0.5); for (const c of TRAILS) up[c] = late[c]; up[X.py] = b.idle[0][X.py] + 3; for (const c of [X.nfx, X.nfy, X.ffx, X.ffy]) up[c] = b.idle[0][c]; up[X.hy] += me.wake * [2, 3, 4, 0][ch]; up[X.side] += me.beat * [3, 6, 3, 4][ch]; up[X.hd] += Math.abs(me.beat) * [2, 5, 2, 2][ch]; return aim(up, go ? "walk" : "retreat", 3.4, { walk: true }); }
  return aim(idle, "idle", 4.2);
};
export const throwAt = (f: Fighter) => { const m = moveOf(f)!; return m.s + m.a; };
export const holding = (w: World, i: number) => { const f = w.p[i], o = w.p[1 - i], m = moveOf(f), st = o.st; return m && f.st === S.ATK && ((f.grab && st === S.THROWN) || (w.stop > 0 && f.contact && st === S.AIRHIT && f.t === throwAt(f) + HOISTS[o.ch].slam)) ? THROWS[f.ch + m.slot] ?? null : null; };
const threat = (w: World, i: number) => { const o = w.p[1 - i], m = moveOf(o); return !!m && o.t < m.s + m.a + 4 && Math.abs(o.x - w.p[i].x) < 420 * U; };
