export type Mode = "none" | "rope" | "bomb" | "size";
export type Act = "idle" | "fwd" | "back" | "crouch" | "light" | "heavy" | "low" | "jumpF" | "jumpB" | "air" | "throw" | "sys";
export const ACTS: Act[] = ["idle", "fwd", "back", "crouch", "light", "heavy", "low", "jumpF", "jumpB", "air", "throw", "sys"];
export const W = 900, HP = 1000, TIME = 60 * 60;
export type MoveDef = { s: number; a: number; r: number; reach: number; y: number; dmg: number; hit: number; blk: number; low?: boolean; over?: boolean; thr?: boolean; push: number };
export const MOVES: Record<"light" | "heavy" | "low" | "air" | "throw" | "sys", MoveDef> = {
  light: { s: 5, a: 3, r: 9, reach: 62, y: 72, dmg: 40, hit: 16, blk: 10, push: 4 },
  heavy: { s: 13, a: 4, r: 21, reach: 100, y: 78, dmg: 95, hit: 26, blk: 15, push: 8 },
  low: { s: 8, a: 3, r: 16, reach: 78, y: 14, dmg: 55, hit: 20, blk: 11, low: true, push: 5 },
  air: { s: 6, a: 10, r: 4, reach: 60, y: 30, dmg: 70, hit: 22, blk: 14, over: true, push: 5 },
  sys: { s: 7, a: 2, r: 17, reach: 0, y: 60, dmg: 0, hit: 0, blk: 0, push: 0 },
  throw: { s: 5, a: 2, r: 26, reach: 42, y: 60, dmg: 90, hit: 40, blk: 0, thr: true, push: 9 },
};
export type Fighter = { x: number; y: number; vx: number; vy: number; hp: number; st: "free" | "atk" | "hit" | "block" | "air"; t: number; mv: keyof typeof MOVES | null; done: boolean; act: Act; crouch: boolean; guard: boolean; size: number; inv: number; drag: number; bounce: number };
export type World = { mode: Mode; f: number; p: [Fighter, Fighter]; rope: { len: number; taut: number }; bomb: { on: number; fuse: number; x: number; y: number; vx: number; vy: number }; win: number; ev: { sys: number; hits: number } };
const mk = (x: number): Fighter => ({ x, y: 0, vx: 0, vy: 0, hp: HP, st: "free", t: 0, mv: null, done: false, act: "idle", crouch: false, guard: false, size: 100, inv: 0, drag: 0, bounce: 0 });
export const init = (mode: Mode): World => ({ mode, f: 0, p: [mk(300), mk(600)], rope: { len: 440, taut: 0 }, bomb: { on: 0, fuse: 480, x: 0, y: 0, vx: 0, vy: 0 }, win: -1, ev: { sys: 0, hits: 0 } });
export const clone = (w: World): World => ({ ...w, p: [{ ...w.p[0] }, { ...w.p[1] }], rope: { ...w.rope }, bomb: { ...w.bomb }, ev: { ...w.ev } });
const sz = (w: World, f: Fighter) => (w.mode === "size" ? f.size / 100 : 1);
export const height = (w: World, f: Fighter) => (f.crouch ? 62 : 104) * sz(w, f);
export const planted = (f: Fighter) => f.y <= 0 && (f.st === "free" || f.st === "block" || (f.st === "atk" && (f.mv === "light" || f.mv === "low" || f.mv === "sys")));
const can = (f: Fighter) => f.st === "free";
export const actionable = can;
const start = (w: World, i: number, m: keyof typeof MOVES) => {
  const f = w.p[i];
  f.st = "atk"; f.mv = m; f.t = 0; f.done = false; f.vx = 0; f.crouch = m === "low";
};
const land = (w: World, i: number, m: MoveDef, dir: number): boolean => {
  const d = w.p[i], a = w.p[1 - i];
  if (d.inv > 0) return false;
  const standing = !d.crouch, blocked = d.guard && !m.thr && d.st !== "air" && !(m.low && standing) && !(m.over && !standing);
  if (m.thr && (d.y > 0 || d.st === "hit" || d.st === "block")) return false;
  w.ev.hits++; const dmg = m.dmg * (w.mode === "size" ? 0.4 + 0.6 * sz(w, a) : 1);
  if (d.drag > 0) w.ev.sys++;
  d.st = blocked ? "block" : "hit"; d.t = blocked ? m.blk + 8 : m.hit; d.mv = null; d.drag = 0;
  d.vx = dir * m.push; if (!blocked) { d.hp -= dmg; if (d.y > 0) d.vy = 4; if (m.thr || (m.dmg >= 90 && w.mode !== "rope")) d.inv = m.hit + 14; if (m.dmg >= 90 && w.mode === "rope") { d.vy = 6; d.y = 1; d.vx = dir * 11; } }
  if (w.mode === "size" && !blocked) { const k = Math.min(9, d.size - 60); d.size -= k; a.size += k; w.ev.sys++; }
  if (w.mode === "bomb" && w.bomb.on === 1 - i) { w.bomb.on = i; w.ev.sys++; }
  return true;
};
const blast = (w: World, i: number) => { const d = w.p[i], o = w.p[1 - i]; for (const [f, n] of [[d, 200], [o, Math.abs(d.x - o.x) < 80 ? 100 : 0]] as [Fighter, number][]) if (n) { f.hp -= n; f.st = "hit"; f.t = 40; f.inv = 60; f.mv = null; } w.bomb.on = 1 - i; w.bomb.fuse = 480; };
const system = (w: World, i: number) => {
  const f = w.p[i], o = w.p[1 - i], dir = o.x >= f.x ? 1 : -1, d = Math.abs(o.x - f.x);
  if (w.mode === "rope") { w.ev.sys++; if (w.rope.taut > 40 && f.y <= 0 && o.inv <= 0) { const g = o.guard; o.hp -= g ? 30 : 170; o.st = "hit"; o.t = 34; o.mv = null; o.vx = -dir * d / 26; o.drag = 24; o.inv = g ? 0 : 10; w.rope.taut = -120; } else if (planted(o)) { f.drag = 14; f.vx = dir * Math.max(3, (d - 50) / 14); f.st = "hit"; f.t = 14; f.mv = null; } else { if (o.y > 0) o.vy = Math.max(o.vy, 3); o.drag = 18; o.vx = -dir * Math.max(3, (d - 60) / 15); o.st = "hit"; o.t = 42; o.mv = null; o.guard = false; } w.rope.len = Math.max(170, w.rope.len - 90); }
  if (w.mode === "bomb" && w.bomb.on === i) { w.bomb.on = 2; w.bomb.x = f.x; w.bomb.y = 90; w.bomb.vx = dir * 6; w.bomb.vy = 6; }
  if (w.mode === "size" && f.size > 70) { f.size -= 10; o.size += 10; o.vx = dir * 9; if (d < 170) { o.st = "hit"; o.t = 14; } }
};
export const step = (w: World, a0: Act, a1: Act): void => {
  if (w.win >= 0) return;
  w.f++;
  const acts = [a0, a1];
  for (let i = 0; i < 2; i++) {
    const f = w.p[i], o = w.p[1 - i], dir = o.x >= f.x ? 1 : -1, a = acts[i];
    f.act = a; if (f.inv > 0) f.inv--;
    if (w.mode === "rope" && f.st === "block" && a === "sys" && o.st === "atk" && !planted(o)) { system(w, i); f.st = "free"; f.t = 0; }
    if (f.st === "hit" || f.st === "block") { if (--f.t <= 0) { f.st = f.y > 0 ? "air" : "free"; f.guard = false; } if (f.drag > 0) f.drag--; else f.vx *= f.y > 0 ? 0.99 : 0.82; }
    if (f.st === "free") {
      f.guard = a === "back" || a === "crouch"; f.crouch = a === "crouch"; f.vx = 0;
      const q = 1.6 - 0.6 * sz(w, f); if (a === "fwd") f.vx = dir * 3.6 * q; else if (a === "back") f.vx = -dir * 2.8 * q;
      else if (a === "jumpF" || a === "jumpB" || a === "air") { f.st = "air"; f.vy = 11; f.vx = dir * (a === "jumpB" ? -3.6 : 4.2); f.y = 1; f.guard = false; f.mv = null; f.done = false; f.crouch = false; }
      else if (a === "light" || a === "heavy" || a === "low" || a === "throw" || (a === "sys" && w.mode !== "none")) { f.guard = false; start(w, i, a); }
    }
    if (f.st === "air") {
      if (a === "air" && f.mv === null && f.vy < 4) { f.mv = "air"; f.t = 0; f.done = false; }
      if (f.mv) f.t++;
    } else if (f.st === "atk") f.t++;
    if (f.y > 0) { f.vy -= 0.62; f.y += f.vy; if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.st === "air") { f.st = "free"; f.mv = null; } } }
    if (f.mv === "sys" && f.st === "atk" && f.t === MOVES.sys.s) system(w, i);
    f.x += f.vx; f.x = Math.max(30, Math.min(W - 30, f.x));
  }
  const [p, q] = w.p;
  if (w.mode === "rope") { const d = Math.abs(p.x - q.x), g = p.x <= q.x ? 1 : -1; w.rope.taut = d >= w.rope.len - 4 ? w.rope.taut + 1 : 0; w.rope.len = Math.min(560, w.rope.len + 0.25);
    if (d > w.rope.len) for (const [f, s] of [[p, -g], [q, g]] as [Fighter, number][]) if (f.vx * s > 0) { if (f.st === "hit" && f.y > 0 && f.bounce < 1) { f.vx = -s * 9; f.vy = 5; f.t = Math.max(f.t, 26); f.bounce++; w.ev.sys++; } else f.x = (s > 0 ? Math.min(p.x, q.x) + w.rope.len : Math.max(p.x, q.x) - w.rope.len); }
    for (const f of w.p) if (f.st === "free") f.bounce = 0; }
  if (w.mode === "bomb") { const b = w.bomb; b.fuse--; if (b.on === 2) { b.x += b.vx; b.y += b.vy; b.vy -= 0.5; for (const i of [0, 1]) { const f = w.p[i]; if (Math.abs(f.x - b.x) < 20 && Math.sign(b.vx) === (i ? 1 : -1) * (w.p[1].x > w.p[0].x ? 1 : -1) && b.y < f.y + 104) { if (f.guard) { b.vx = -b.vx * 1.1; b.vy = 5; } else { b.on = i; w.ev.sys++; } } } if (b.y <= 0) { b.y = 0; b.vx *= 0.5; for (const i of [0, 1]) if (b.on === 2 && Math.abs(w.p[i].x - b.x) < 22) b.on = i; } }
    if (b.fuse <= 0) { if (b.on === 2) { const near = w.p.findIndex((f) => Math.abs(f.x - b.x) < 80); b.on = near < 0 ? 0 : near; if (near >= 0) blast(w, near); else { b.on = w.p[0].hp > w.p[1].hp ? 0 : 1; b.fuse = 480; } } else blast(w, b.on); } }
  if (p.y < 60 && q.y < 60 && Math.abs(p.x - q.x) < 34) { const s = (34 - Math.abs(p.x - q.x)) / 2, g = p.x <= q.x ? 1 : -1; p.x = Math.max(30, Math.min(W - 30, p.x - g * s)); q.x = Math.max(30, Math.min(W - 30, q.x + g * s)); }
  const pend: [number, MoveDef, number][] = [];
  for (let i = 0; i < 2; i++) {
    const f = w.p[i], o = w.p[1 - i];
    if (!f.mv || (f.st !== "atk" && f.st !== "air")) continue;
    const m = MOVES[f.mv], dir = o.x >= f.x ? 1 : -1, k = sz(w, f), ow = 17 * sz(w, o);
    if (m.dmg && f.t > m.s && f.t <= m.s + m.a && !f.done) {
      const x1 = f.x + dir * m.reach * k, ay = f.y + m.y * k, lo = Math.min(f.x, x1), hi = Math.max(f.x, x1);
      if (hi > o.x - ow && lo < o.x + ow && ay >= o.y - 4 && ay - (f.y > 0 ? 30 : 0) <= o.y + height(w, o)) { f.done = true; pend.push([1 - i, m, dir]); }
    }
    if (f.st === "atk" && f.t >= m.s + m.a + m.r) { f.st = "free"; f.mv = null; f.crouch = false; }
    else if (f.st === "air" && f.t >= m.s + m.a + m.r) f.done = true;
  }
  for (const [i, m, d] of pend) land(w, i, m, d);
  if (p.hp <= 0 || q.hp <= 0 || w.f >= TIME) w.win = p.hp === q.hp ? 2 : p.hp > q.hp ? 0 : 1;
};
