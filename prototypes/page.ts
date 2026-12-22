import { LAMP_H, MOVES, W, height, init, proj, shadowOf, step, type Act, type Mode } from "./core.ts";
import { makeAI } from "./ai.ts";
const q = new URLSearchParams(location.search), mode = (q.get("mode") ?? "shadow") as Mode;
let w = init(mode), ai = makeAI(1, Number(q.get("seed") ?? 7), mode);
const keys = new Set<string>(); addEventListener("keydown", (e) => keys.add(e.key.toLowerCase())); addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
const read = (): Act => { const r = w.p[1].x > w.p[0].x, f = keys.has(r ? "d" : "a"), b = keys.has(r ? "a" : "d");
  if (keys.has("i")) return "air"; if (keys.has("u")) return "throw"; if (keys.has("k")) return "heavy"; if (keys.has("l")) return "low"; if (keys.has("j")) return "light";
  if (keys.has("w")) return b ? "jumpB" : "jumpF"; if (keys.has("s")) return "crouch"; return f ? "fwd" : b ? "back" : "idle"; };
const g = (document.getElementById("c") as HTMLCanvasElement).getContext("2d")!, FY = 350, Y = (y: number) => FY - y;
const line = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const draw = () => {
  g.fillStyle = "#e9e4d8"; g.fillRect(0, 0, W, 420); g.strokeStyle = "#333"; g.lineWidth = 2; line(0, FY, W, FY);
  if (mode === "shadow") { g.fillStyle = "#d98a00"; g.beginPath(); g.arc(w.lamp.x, Y(LAMP_H), 12, 0, 7); g.fill(); }
  w.p.forEach((f, i) => { const c = ["#b3261e", "#1f4e8c"][i], o = w.p[1 - i], d = o.x >= f.x ? 1 : -1, h = height(f);
    if (mode === "shadow") { const [a, b] = shadowOf(w, f); g.globalAlpha = 0.45; g.fillStyle = c; g.fillRect(a, FY + 4 + i * 14, b - a, 12); g.globalAlpha = 1; }
    g.strokeStyle = c; g.lineWidth = f.st === "hit" ? 8 : 5; const x = f.x, y = f.y;
    g.beginPath(); g.arc(x, Y(y + h - 10), 10, 0, 7); g.stroke(); line(x, Y(y + h - 20), x, Y(y + 40 * h / 104)); line(x - 14, Y(y), x, Y(y + 40 * h / 104), x + 14, Y(y));
    if (f.guard) line(x + d * 16, Y(y + h - 10), x + d * 16, Y(y + 30));
    if (f.mv) { const m = MOVES[f.mv], on = f.t > m.s && f.t <= m.s + m.a, ex = on ? m.reach : m.reach * 0.35; line(x, Y(y + h * 0.65), x + d * ex, Y(y + m.y)); if (on) { g.fillStyle = "#000"; g.fillRect(x + d * ex - 5, Y(y + m.y) - 5, 10, 10); if (mode === "shadow") g.fillRect(proj(w, x + d * ex, y + m.y) - 6, FY + 4, 12, 28); } }
    g.fillStyle = "#bbb"; g.fillRect(i ? 480 : 20, 14, 400, 12); g.fillStyle = c; g.fillRect(i ? 480 : 20, 14, 0.4 * Math.max(0, f.hp), 12);
    if (mode === "pass") { g.fillStyle = c; g.fillText("強" + f.tok[0] + " 下" + f.tok[1] + " 空" + f.tok[2], i ? 480 : 20, 44); } });
  for (const e of w.echoes) { const k = Math.max(0, (e.at - w.f) / 110); g.globalAlpha = w.f >= e.at ? 1 : 0.7 - k * 0.5; g.fillStyle = ["#b3261e", "#1f4e8c"][e.by]; g.fillRect(e.a, Y(e.y) - 4, e.b - e.a, 8); g.globalAlpha = 1; }
  g.fillStyle = "#222"; g.fillText(`${mode} f${w.f} ${w.win < 0 ? "" : "WIN P" + (w.win + 1)}`, 420, 60);
};
const tick = (n = 1, a?: Act) => { for (let i = 0; i < n; i++) step(w, a ?? read(), ai(w)); draw(); return w; };
Object.assign(globalThis, { tick, reset: () => { w = init(mode); }, world: () => w });
if (!q.has("manual")) { let last = 0, acc = 0; const loop = (t: number) => { acc = Math.min(100, acc + t - last); last = t; while (acc >= 16.67) { tick(); acc -= 16.67; } requestAnimationFrame(loop); }; requestAnimationFrame(loop); } else draw();
