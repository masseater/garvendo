import { MOVES, W, height, init, planted, step, type Act, type Mode } from "./core.ts";
import { makeAI } from "./ai.ts";
const q = new URLSearchParams(location.search), mode = (q.get("mode") ?? "rope") as Mode, seed = Number(q.get("seed") ?? 7);
let w = init(mode); const ai = [makeAI(0, seed + 50, mode), makeAI(1, seed, mode)];
const keys = new Set<string>(); addEventListener("keydown", (e) => keys.add(e.key.toLowerCase())); addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
const read = (): Act => { const r = w.p[1].x > w.p[0].x, f = keys.has(r ? "d" : "a"), b = keys.has(r ? "a" : "d");
  if (keys.has("o")) return "sys"; if (keys.has("i")) return "air"; if (keys.has("u")) return "throw"; if (keys.has("k")) return "heavy"; if (keys.has("l")) return "low"; if (keys.has("j")) return "light";
  if (keys.has("w")) return b ? "jumpB" : "jumpF"; if (keys.has("s")) return "crouch"; return f ? "fwd" : b ? "back" : "idle"; };
const g = (document.getElementById("c") as HTMLCanvasElement).getContext("2d")!, FY = 350, Y = (y: number) => FY - y;
const line = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const draw = () => {
  g.fillStyle = "#e9e4d8"; g.fillRect(0, 0, W, 420); g.strokeStyle = "#333"; g.lineWidth = 2; line(0, FY, W, FY);
  if (mode === "rope") { const [a, b] = w.p, d = Math.abs(a.x - b.x), sag = Math.sqrt(Math.max(0, w.rope.len ** 2 - d ** 2)) * 0.5, ya = Y(a.y + 48), yb = Y(b.y + 48), hot = w.rope.taut > 40; g.strokeStyle = hot ? "#d1321f" : "#8a6a3a"; g.lineWidth = 7; g.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24; g.lineTo(a.x + (b.x - a.x) * t, Math.min(FY + 3, ya + (yb - ya) * t + 4 * sag * t * (1 - t) + (sag < 20 ? Math.sin(i * 2 + w.f) * 2 : 0))); } g.stroke(); }
  w.p.forEach((f, i) => { const c = ["#b3261e", "#1f4e8c"][i], o = w.p[1 - i], d = o.x >= f.x ? 1 : -1, h = height(w, f), k = mode === "size" ? f.size / 100 : 1;
    g.strokeStyle = c; g.lineWidth = (f.st === "hit" ? 8 : 5) * k; const x = f.x, y = f.y;
    g.beginPath(); g.arc(x, Y(y + h - 10 * k), 10 * k, 0, 7); g.stroke(); line(x, Y(y + h - 20 * k), x, Y(y + 40 * h / 104)); line(x - 14 * k, Y(y), x, Y(y + 40 * h / 104), x + 14 * k, Y(y));
    if (f.guard) line(x + d * 16 * k, Y(y + h - 10), x + d * 16 * k, Y(y + 30));
    if (f.mv) { const m = MOVES[f.mv], on = f.t > m.s && f.t <= m.s + m.a, ex = (on ? m.reach : m.reach * 0.35) * k; line(x, Y(y + h * 0.65), x + d * (f.mv === "sys" ? 24 : ex), Y(y + m.y * k)); if (on && m.dmg) { g.fillStyle = "#000"; g.fillRect(x + d * ex - 5, Y(y + m.y * k) - 5, 10, 10); } }
    if (mode === "bomb" && w.bomb.on === i) ball(x, y + h + 14);
    g.fillStyle = "#bbb"; g.fillRect(i ? 480 : 20, 14, 400, 12); g.fillStyle = c; g.fillRect(i ? 480 : 20, 14, 0.4 * Math.max(0, f.hp), 12); });
  if (mode === "bomb" && w.bomb.on === 2) ball(w.bomb.x, w.bomb.y);
};
const ball = (x: number, y: number) => { const z = w.bomb.fuse; g.fillStyle = z < 90 && z % 10 < 5 ? "#e0431f" : "#111"; g.beginPath(); g.arc(x, Y(y), 13, 0, 7); g.fill(); g.strokeStyle = "#e08a00"; g.lineWidth = 4; line(x, Y(y + 13), x, Y(y + 13 + z / 16)); };
const both = (n = 1) => { for (let i = 0; i < n; i++) step(w, ai[0](w), ai[1](w)); draw(); return w; };
const tick = (n = 1, a?: Act) => { for (let i = 0; i < n; i++) step(w, a ?? read(), ai[1](w)); draw(); return w; };
Object.assign(globalThis, { tick, both, planted, reset: () => { w = init(mode); }, world: () => w });
if (!q.has("manual")) { let last = 0, acc = 0; const loop = (t: number) => { acc = Math.min(100, acc + t - last); last = t; while (acc >= 16.67) { tick(); acc -= 16.67; } requestAnimationFrame(loop); }; requestAnimationFrame(loop); } else draw();
