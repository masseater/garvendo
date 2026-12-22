export type Mode = "none" | "shadow" | "pass" | "echo";
export type Act = "idle" | "fwd" | "back" | "crouch" | "light" | "heavy" | "low" | "jumpF" | "jumpB" | "air" | "throw";
export const ACTS: Act[] = ["idle", "fwd", "back", "crouch", "light", "heavy", "low", "jumpF", "jumpB", "air", "throw"];
export const W = 900, LAMP_H = 300, HP = 1000, TIME = 60 * 60;
export type MoveDef = { s: number; a: number; r: number; reach: number; y: number; dmg: number; hit: number; blk: number; low?: boolean; over?: boolean; thr?: boolean; push: number };
export const MOVES: Record<"light" | "heavy" | "low" | "air" | "throw", MoveDef> = {
  light: { s: 5, a: 3, r: 9, reach: 62, y: 72, dmg: 40, hit: 16, blk: 10, push: 4 },
  heavy: { s: 13, a: 4, r: 21, reach: 100, y: 78, dmg: 95, hit: 26, blk: 15, push: 8 },
  low: { s: 8, a: 3, r: 16, reach: 78, y: 14, dmg: 55, hit: 20, blk: 11, low: true, push: 5 },
  air: { s: 6, a: 10, r: 4, reach: 60, y: 30, dmg: 70, hit: 22, blk: 14, over: true, push: 5 },
  throw: { s: 5, a: 2, r: 26, reach: 42, y: 60, dmg: 90, hit: 40, blk: 0, thr: true, push: 9 },
};
export type Fighter = { x: number; y: number; vx: number; vy: number; hp: number; st: "free" | "atk" | "hit" | "block" | "air"; t: number; mv: keyof typeof MOVES | null; done: boolean; act: Act; crouch: boolean; guard: boolean; tok: number[]; inv: number };
export type Echo = { a: number; b: number; y: number; mv: keyof typeof MOVES; at: number; by: number; dir: number; hit: boolean[] };
export type World = { mode: Mode; f: number; p: [Fighter, Fighter]; lamp: { x: number; v: number }; echoes: Echo[]; win: number; ev: { shadow: number; echo: number; blank: number; hits: number } };
const mk = (x: number): Fighter => ({ x, y: 0, vx: 0, vy: 0, hp: HP, st: "free", t: 0, mv: null, done: false, act: "idle", crouch: false, guard: false, tok: [1, 1, 1], inv: 0 });
export const init = (mode: Mode): World => ({ mode, f: 0, p: [mk(300), mk(600)], lamp: { x: 450, v: 0 }, echoes: [], win: -1, ev: { shadow: 0, echo: 0, blank: 0, hits: 0 } });
export const clone = (w: World): World => ({ ...w, p: [{ ...w.p[0], tok: [...w.p[0].tok] }, { ...w.p[1], tok: [...w.p[1].tok] }], lamp: { ...w.lamp }, echoes: w.echoes.map((e) => ({ ...e, hit: [...e.hit] })), ev: { ...w.ev } });
export const height = (f: Fighter) => (f.crouch ? 62 : 104);
export const proj = (w: World, x: number, y: number) => w.lamp.x + ((x - w.lamp.x) * LAMP_H) / Math.max(40, LAMP_H - y);
export const shadowOf = (w: World, f: Fighter): [number, number] => {
  const a = proj(w, f.x, f.y), b = proj(w, f.x, f.y + height(f));
  return [Math.min(a, b) - 8, Math.max(a, b) + 8];
};
const TOK = { heavy: 0, low: 1, air: 2 } as Record<string, number>;
const can = (f: Fighter) => f.st === "free";
export const actionable = can;
const start = (w: World, i: number, m: keyof typeof MOVES) => {
  const f = w.p[i];
  let mv = m;
  if (w.mode === "pass" && m in TOK && m !== "air") { if (f.tok[TOK[m]] <= 0) mv = "light"; }
  f.st = "atk"; f.mv = mv; f.t = 0; f.done = false; f.vx = 0; f.crouch = mv === "low";
};
const land = (w: World, i: number, m: MoveDef, dir: number, via: "body" | "shadow" | "echo"): boolean => {
  const d = w.p[i];
  if (d.inv > 0) return false;
  const standing = !d.crouch, blocked = d.guard && !m.thr && d.st !== "air" && !(m.low && standing) && !(m.over && !standing);
  if (m.thr && (d.y > 0 || d.st === "hit" || d.st === "block")) return false;
  w.ev.hits++;
  if (via !== "body") w.ev[via]++;
  d.st = blocked ? "block" : "hit"; d.t = blocked ? m.blk + 8 : m.hit; d.mv = null;
  d.vx = dir * m.push; if (!blocked) { d.hp -= m.dmg; if (d.y > 0) { d.vy = 4; } if (m.thr || m.dmg >= 90) d.inv = m.hit + 14; }
  if (w.mode === "shadow") w.lamp.v += dir * m.dmg * (blocked ? 0.55 : 1) * Number(globalThis.process?.env.PUSH ?? 0.09);
  return true;
};
export const step = (w: World, a0: Act, a1: Act): void => {
  if (w.win >= 0) return;
  w.f++;
  const acts = [a0, a1];
  for (let i = 0; i < 2; i++) {
    const f = w.p[i], o = w.p[1 - i], dir = o.x >= f.x ? 1 : -1, a = acts[i];
    f.act = a; if (f.inv > 0) f.inv--;
    if (f.st === "hit" || f.st === "block") { if (--f.t <= 0) { f.st = f.y > 0 ? "air" : "free"; f.guard = false; } f.vx *= 0.82; }
    if (f.st === "free") {
      f.guard = a === "back" || a === "crouch"; f.crouch = a === "crouch"; f.vx = 0;
      if (a === "fwd") f.vx = dir * 3.6; else if (a === "back") f.vx = -dir * 2.8;
      else if (a === "jumpF" || a === "jumpB" || a === "air") { f.st = "air"; f.vy = 11; f.vx = dir * (a === "jumpB" ? -3.6 : 4.2); f.y = 1; f.guard = false; f.mv = null; f.done = false; f.crouch = false; }
      else if (a === "light" || a === "heavy" || a === "low" || a === "throw") { f.guard = false; start(w, i, a); }
    }
    if (f.st === "air") {
      if (a === "air" && f.mv === null && f.vy < 4 && (w.mode !== "pass" || f.tok[2] > 0)) { f.mv = "air"; f.t = 0; f.done = false; }
      if (f.mv) f.t++;
    } else if (f.st === "atk") f.t++;
    if (f.y > 0) { f.vy -= 0.62; f.y += f.vy; if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.st === "air") { f.st = "free"; f.mv = null; } } }
    f.x += f.vx; f.x = Math.max(30, Math.min(W - 30, f.x));
  }
  const [p, q] = w.p;
  if (p.y < 60 && q.y < 60 && Math.abs(p.x - q.x) < 34) { const s = (34 - Math.abs(p.x - q.x)) / 2, g = p.x <= q.x ? 1 : -1; p.x = Math.max(30, Math.min(W - 30, p.x - g * s)); q.x = Math.max(30, Math.min(W - 30, q.x + g * s)); }
  const pend: [number, MoveDef, number, "body" | "shadow"][] = [];
  for (let i = 0; i < 2; i++) {
    const f = w.p[i], o = w.p[1 - i];
    if (!f.mv || (f.st !== "atk" && f.st !== "air")) continue;
    const m = MOVES[f.mv], dir = o.x >= f.x ? 1 : -1;
    const active = f.t > m.s && f.t <= m.s + m.a;
    if (w.mode === "pass" && f.t === m.s + 1 && f.mv in TOK) { f.tok[TOK[f.mv]]--; o.tok[TOK[f.mv]]++; }
    if (active && !f.done) {
      const x1 = f.x + dir * m.reach, ay = f.y + m.y, lo = Math.min(f.x, x1), hi = Math.max(f.x, x1);
      const body = hi > o.x - 17 && lo < o.x + 17 && ay >= o.y - 4 && ay - (f.y > 0 ? 30 : 0) <= o.y + height(o);
      let sh = false;
      if (!body && w.mode === "shadow" && !m.thr) {
        const s1 = proj(w, x1, ay), s0 = proj(w, f.x + dir * m.reach * 0.55, ay), [a, b] = shadowOf(w, o);
        sh = Math.max(s0, s1) > a && Math.min(s0, s1) < b;
      }
      if (body || sh) { f.done = true; pend.push([1 - i, m, dir, body ? "body" : "shadow"]); }
    }
    if (w.mode === "echo" && !m.thr && f.t === m.s + m.a && (!f.done || o.st === "block")) {
      w.echoes.push({ a: Math.min(f.x, f.x + dir * m.reach), b: Math.max(f.x, f.x + dir * m.reach), y: f.y + m.y, mv: f.mv, at: w.f + 110, by: i, dir, hit: [false, false] });
    }
    if (w.mode === "shadow" && active && Math.abs(f.x + dir * 30 - w.lamp.x) < 50 && f.y > 90) w.lamp.v = dir * 5;
    if (f.st === "atk" && f.t >= m.s + m.a + m.r) { f.st = "free"; f.mv = null; f.crouch = false; }
    else if (f.st === "air" && f.t >= m.s + m.a + m.r) { f.done = true; }
  }
  for (const [i, m, d, v] of pend) land(w, i, m, d, v);
  if (w.mode === "echo") {
    for (const e of w.echoes) {
      const m = MOVES[e.mv];
      if (w.f < e.at || w.f >= e.at + 5) continue;
      for (let i = 0; i < 2; i++) { const d = w.p[i]; if (!e.hit[i] && e.b > d.x - 17 && e.a < d.x + 17 && e.y >= d.y - 4 && e.y <= d.y + height(d)) { e.hit[i] = true; land(w, i, m, e.dir, "echo"); } }
    }
    if (w.echoes.length && w.f > w.echoes[0].at + 6) w.echoes.shift();
  }
  if (w.mode === "shadow") { w.lamp.x += w.lamp.v; w.lamp.v *= 0.93; if (w.lamp.x < -60) { w.lamp.x = -60; w.lamp.v = 0; } if (w.lamp.x > W + 60) { w.lamp.x = W + 60; w.lamp.v = 0; } }
  if (p.hp <= 0 || q.hp <= 0 || w.f >= TIME) w.win = p.hp === q.hp ? 2 : p.hp > q.hp ? 0 : 1;
};
